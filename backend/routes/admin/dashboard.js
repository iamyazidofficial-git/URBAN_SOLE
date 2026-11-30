const express = require("express");
const router = express.Router();
const { getDashboard } = require("../../controllers/admin/dashboard");

router.get("/getDashboard/:type", getDashboard);

module.exports = router;