const express = require("express");
const router = express.Router();

const { downloadTemplate } = require("../controllers/templateController");

router.get("/:type", downloadTemplate);

module.exports = router;
