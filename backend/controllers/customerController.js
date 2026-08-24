const Customer = require("../models/Customer");

const getCustomers = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const filter = {};

    if (req.user.role === "sales_agent") filter.assignedAgent = req.user.id;

    if (search) {
      const re = new RegExp(search, "i");
      filter.$or = [{ name: re }, { email: re }, { phone: re }];
    }

    const totalRecords = await Customer.countDocuments(filter);
    const totalPages = Math.ceil(totalRecords / limitNum);
    const data = await Customer.find(filter)
      .populate("assignedAgent", "name email")
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    return res.status(200).json({ data, page: pageNum, limit: limitNum, totalRecords, totalPages });
  } catch (err) {
    console.error("customers fetch error:", err);
    return res.status(500).json({ message: "Could not load customers" });
  }
};

module.exports = { getCustomers };
