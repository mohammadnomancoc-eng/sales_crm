const express = require("express");
const { getCustomers } = require("../controllers/customerController");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();

router.get("/", verifyToken, getCustomers);

module.exports = router;
