const express = require("express");

const {
  generateBdPerformancePpt,
  getBdSlide7Summary,
  getBdSlide11Summary,
} = require("../controllers/powerpointController");
const router = express.Router();

router.get("/generate", generateBdPerformancePpt);

router.get("/slide7-summary", getBdSlide7Summary);

router.get("/slide11-summary", getBdSlide11Summary);

module.exports = router;
