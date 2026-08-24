const mongoose = require("mongoose");
const Order = require("../models/Order");
const OrderItem = require("../models/OrderItem");
const Customer = require("../models/Customer");
const Product = require("../models/Product");

const statuses = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];

const sortFields = {
  customerName: "customer.name",
  totalAmount: "totalAmount",
  createdAt: "createdAt",
  status: "status",
};

const getPreMatch = (query, userId, userRole) => {
  const match = {};

  if (userRole === "sales_agent") {
    match.createdBy = new mongoose.Types.ObjectId(userId);
  } else if (query.agentId) {
    match.createdBy = new mongoose.Types.ObjectId(query.agentId);
  }

  if (query.status) match.status = query.status;

  if (query.minAmount || query.maxAmount) {
    match.totalAmount = {};
    if (query.minAmount) match.totalAmount.$gte = parseFloat(query.minAmount);
    if (query.maxAmount) match.totalAmount.$lte = parseFloat(query.maxAmount);
  }

  if (query.dateFrom || query.dateTo) {
    match.createdAt = {};
    if (query.dateFrom) match.createdAt.$gte = new Date(query.dateFrom);
    if (query.dateTo) match.createdAt.$lte = new Date(query.dateTo);
  }

  return match;
};

const getPostMatch = (query) => {
  const match = {};
  if (query.city) match["customer.city"] = query.city;

  if (query.search) {
    const re = new RegExp(query.search, "i");
    const conditions = [
      { "customer.name": re },
      { "customer.email": re },
      { "customer.phone": re },
    ];
    if (mongoose.Types.ObjectId.isValid(query.search)) {
      conditions.push({ _id: new mongoose.Types.ObjectId(query.search) });
    }
    match.$or = conditions;
  }

  return match;
};

const getOrders = async (req, res) => {
  try {
    const { sortBy = "createdAt", sortOrder = "desc", page = 1, limit = 20 } = req.query;

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const pipeline = [];

    const preMatch = getPreMatch(req.query, req.user.id, req.user.role);
    if (Object.keys(preMatch).length) pipeline.push({ $match: preMatch });

    pipeline.push(
      { $lookup: { from: "customers", localField: "customer", foreignField: "_id", as: "customer" } },
      { $unwind: "$customer" },
      { $lookup: { from: "users", localField: "createdBy", foreignField: "_id", as: "createdBy" } },
      { $unwind: "$createdBy" }
    );

    const postMatch = getPostMatch(req.query);
    if (Object.keys(postMatch).length) pipeline.push({ $match: postMatch });

    pipeline.push({
      $project: {
        status: 1, totalAmount: 1, createdAt: 1,
        "customer._id": 1, "customer.name": 1, "customer.email": 1,
        "customer.phone": 1, "customer.city": 1,
        "createdBy._id": 1, "createdBy.name": 1, "createdBy.email": 1,
      },
    });

    const countResult = await Order.aggregate([...pipeline, { $count: "total" }]);
    const totalRecords = countResult[0]?.total || 0;
    const totalPages = Math.ceil(totalRecords / limitNum);

    const field = sortFields[sortBy] || "createdAt";
    pipeline.push(
      { $sort: { [field]: sortOrder === "asc" ? 1 : -1 } },
      { $skip: (pageNum - 1) * limitNum },
      { $limit: limitNum }
    );

    const data = await Order.aggregate(pipeline);
    return res.status(200).json({ data, page: pageNum, limit: limitNum, totalRecords, totalPages });
  } catch (err) {
    console.error("orders fetch failed:", err);
    return res.status(500).json({ message: "Could not fetch orders" });
  }
};

const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("customer")
      .populate("createdBy", "name email");

    if (!order) return res.status(404).json({ message: "Order not found" });

    if (req.user.role === "sales_agent" && order.createdBy._id.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not your order" });
    }

    const items = await OrderItem.find({ order: order._id }).populate("product", "name category");
    return res.status(200).json({ ...order.toObject(), items });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Failed to load order" });
  }
};

const createOrder = async (req, res) => {
  try {
    const { customerId, items } = req.body;

    if (!customerId) return res.status(400).json({ message: "customerId is required" });
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Items must be a non-empty array" });
    }

    for (const item of items) {
      if (!item.productId || !item.quantity || item.quantity < 1) {
        return res.status(400).json({ message: "Each item needs productId and quantity >= 1" });
      }
    }

    const customer = await Customer.findById(customerId);
    if (!customer) return res.status(404).json({ message: "Customer not found" });

    const prepared = [];
    let totalAmount = 0;

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) return res.status(404).json({ message: `Product ${item.productId} not found` });
      if (product.stock < item.quantity) {
        return res.status(400).json({ message: `Not enough stock for ${product.name}` });
      }
      prepared.push({ product: product._id, quantity: item.quantity, purchasePrice: product.price });
      totalAmount += product.price * item.quantity;
    }

    const order = await Order.create({
      customer: customerId,
      createdBy: req.user.id,
      totalAmount,
    });

    const createdItems = await OrderItem.insertMany(
      prepared.map((i) => ({ ...i, order: order._id }))
    );

    for (const item of prepared) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } });
    }

    return res.status(201).json({ ...order.toObject(), items: createdItems });
  } catch (err) {
    console.error("create order error:", err.message);
    return res.status(500).json({ message: "Could not create order" });
  }
};

const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!status || !statuses.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${statuses.join(", ")}` });
    }

    const order = await Order.findByIdAndUpdate(req.params.id, { status }, { new: true })
      .populate("customer", "name email phone city")
      .populate("createdBy", "name email");

    if (!order) return res.status(404).json({ message: "Order not found" });

    return res.status(200).json(order);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Status update failed" });
  }
};

module.exports = { getOrders, getOrderById, createOrder, updateOrderStatus };
