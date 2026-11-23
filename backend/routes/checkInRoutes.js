const express = require("express");
const router = express.Router();

const upload = require("../middleware/upload");
const { uploadCheckInExcel } = require("../controllers/checkInController");

router.post("/upload", upload.single("file"), uploadCheckInExcel);

module.exports = router;
