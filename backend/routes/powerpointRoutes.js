const express = require("express");

const {
  generateBdPerformancePpt,
} = require("../controllers/powerpointController");

const router = express.Router();

router.get("/generate", generateBdPerformancePpt);

module.exports = router;
