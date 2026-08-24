const Order = require("../models/Order");
const Customer = require("../models/Customer");
const User = require("../models/User");

const getTopCustomers = async (req, res) => {
  try {
    const results = await Order.aggregate([
      { $group: { _id: "$customer", totalSpent: { $sum: "$totalAmount" } } },
      { $sort: { totalSpent: -1 } },
      { $limit: 10 },
      { $lookup: { from: "customers", localField: "_id", foreignField: "_id", as: "customer" } },
      { $unwind: "$customer" },
      { $project: { _id: 0, name: "$customer.name", email: "$customer.email", totalSpent: 1 } },
    ]);

    return res.status(200).json(results);
  } catch (err) {
    console.error("top customers report failed:", err);
    return res.status(500).json({ message: "Report failed" });
  }
};

const getInactiveCustomers = async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const results = await Customer.aggregate([
      { $lookup: { from: "orders", localField: "_id", foreignField: "customer", as: "orders" } },
      {
        $addFields: {
          lastOrderDate: {
            $cond: {
              if: { $gt: [{ $size: "$orders" }, 0] },
              then: { $max: "$orders.createdAt" },
              else: null,
            },
          },
        },
      },
      {
        $match: {
          $or: [{ lastOrderDate: null }, { lastOrderDate: { $lt: thirtyDaysAgo } }],
        },
      },
      { $project: { _id: 0, name: 1, email: 1, lastOrderDate: 1 } },
    ]);

    return res.status(200).json(results);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Could not fetch inactive customers" });
  }
};

const getAgentPerformance = async (req, res) => {
  try {
    const results = await User.aggregate([
      { $match: { role: "sales_agent" } },
      { $lookup: { from: "customers", localField: "_id", foreignField: "assignedAgent", as: "customers" } },
      { $lookup: { from: "orders", localField: "_id", foreignField: "createdBy", as: "orders" } },
      {
        $project: {
          _id: 0, name: 1,
          totalCustomers: { $size: "$customers" },
          totalOrders: { $size: "$orders" },
          totalRevenue: { $sum: "$orders.totalAmount" },
        },
      },
      { $sort: { totalRevenue: -1 } },
    ]);

    return res.status(200).json(results);
  } catch (err) {
    console.error("agent performance:", err.message);
    return res.status(500).json({ message: "Report failed" });
  }
};

module.exports = { getTopCustomers, getInactiveCustomers, getAgentPerformance };
