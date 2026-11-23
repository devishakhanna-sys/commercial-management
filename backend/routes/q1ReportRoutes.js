const express = require("express");
const router = express.Router();

const { getQ1PerformanceReport } = require("../controllers/q1ReportController");

router.get("/", getQ1PerformanceReport);

module.exports = router;
