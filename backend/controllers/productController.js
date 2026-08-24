const Product = require("../models/Product");

const getProducts = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const filter = {};

    if (search) {
      const re = new RegExp(search, "i");
      filter.$or = [{ name: re }, { category: re }];
    }

    const totalRecords = await Product.countDocuments(filter);
    const totalPages = Math.ceil(totalRecords / limitNum);
    const data = await Product.find(filter)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    return res.status(200).json({ data, page: pageNum, limit: limitNum, totalRecords, totalPages });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Failed to fetch products" });
  }
};

const createProduct = async (req, res) => {
  try {
    const { name, category, price, stock } = req.body;
    if (!name || !category || price === undefined || stock === undefined) {
      return res.status(400).json({ message: "name, category, price, stock are all required" });
    }

    const product = await Product.create({ name, category, price, stock });
    return res.status(201).json(product);
  } catch (err) {
    console.error("create product failed:", err.message);
    return res.status(500).json({ message: "Could not create product" });
  }
};

const updateProduct = async (req, res) => {
  try {
    const { name, category, price, stock } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (category !== undefined) updates.category = category;
    if (price !== undefined) updates.price = price;
    if (stock !== undefined) updates.stock = stock;

    const product = await Product.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!product) return res.status(404).json({ message: "Product not found" });

    return res.status(200).json(product);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Update failed" });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    return res.status(200).json({ message: "Deleted" });
  } catch (err) {
    console.error("delete product:", err.message);
    return res.status(500).json({ message: "Delete failed" });
  }
};

module.exports = { getProducts, createProduct, updateProduct, deleteProduct };
