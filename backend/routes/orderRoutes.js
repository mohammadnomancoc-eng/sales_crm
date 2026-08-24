const express = require("express");
const { getOrders, getOrderById, createOrder, updateOrderStatus } = require("../controllers/orderController");
const { verifyToken } = require("../middleware/auth");
const { requireAdmin } = require("../middleware/role");

const router = express.Router();

router.get("/", verifyToken, getOrders);
router.get("/:id", verifyToken, getOrderById);
router.post("/", verifyToken, createOrder);
router.put("/:id/status", verifyToken, requireAdmin, updateOrderStatus);

module.exports = router;
