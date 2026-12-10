const express = require("express");
const router = express.Router();

const { getDashboardData } = require("../controllers/dashboardController");

const {
  getBDPerformanceTrackerData,
} = require("../controllers/bdPerformanceTrackerController");

// Existing dashboard API - keep unchanged
router.get("/", getDashboardData);

// New BD Performance Tracker API
router.get("/bd-performance-tracker", getBDPerformanceTrackerData);

module.exports = router;
