const express = require("express");
const router = express.Router();

const upload = require("../middleware/upload");
const {
  uploadCommercialsExcel,
} = require("../controllers/commercialsController");

router.post("/upload", upload.single("file"), uploadCommercialsExcel);

module.exports = router;
