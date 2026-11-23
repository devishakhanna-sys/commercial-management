const express = require("express");
const router = express.Router();

const {
  getPerformanceReport,
} = require("../controllers/performanceReportController");

router.get("/", getPerformanceReport);

module.exports = router;
