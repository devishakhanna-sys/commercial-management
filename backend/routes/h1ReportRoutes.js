const express = require("express");
const router = express.Router();

const { getH1PerformanceReport } = require("../controllers/h1ReportController");

router.get("/", getH1PerformanceReport);

module.exports = router;
