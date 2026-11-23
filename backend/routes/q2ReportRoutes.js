const express = require("express");
const router = express.Router();

const { getQ2PerformanceReport } = require("../controllers/q2ReportController");

router.get("/", getQ2PerformanceReport);

module.exports = router;
