const express = require("express");
const { getTopCustomers, getInactiveCustomers, getAgentPerformance } = require("../controllers/reportController");
const { verifyToken } = require("../middleware/auth");
const { requireAdmin } = require("../middleware/role");

const router = express.Router();

router.get("/top-customers", verifyToken, requireAdmin, getTopCustomers);
router.get("/inactive-customers", verifyToken, requireAdmin, getInactiveCustomers);
router.get("/agent-performance", verifyToken, requireAdmin, getAgentPerformance);

module.exports = router;
