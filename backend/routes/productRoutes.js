const express = require("express");
const { getProducts, createProduct, updateProduct, deleteProduct } = require("../controllers/productController");
const { verifyToken } = require("../middleware/auth");
const { requireAdmin } = require("../middleware/role");

const router = express.Router();

router.get("/", verifyToken, getProducts);
router.post("/", verifyToken, requireAdmin, createProduct);
router.put("/:id", verifyToken, requireAdmin, updateProduct);
router.delete("/:id", verifyToken, requireAdmin, deleteProduct);

module.exports = router;
