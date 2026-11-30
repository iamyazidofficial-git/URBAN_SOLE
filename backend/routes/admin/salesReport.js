const express = require("express");
const router = express.Router();
const {
  getSalesReport,
  downloadSalesReport
} = require("../../controllers/admin/salesReport");

router.get("/getSalesReport/:type", getSalesReport);
router.get("/download/:type", downloadSalesReport);

module.exports = router;