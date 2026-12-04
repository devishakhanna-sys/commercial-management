const express = require("express");
const router = express.Router();

const {
  getMonthlyReportCard,
} = require("../controllers/monthlyReportCardController");

router.get("/:regNo", getMonthlyReportCard);

module.exports = router;
