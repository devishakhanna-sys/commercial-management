const express = require("express");
const router = express.Router();

const upload = require("../middleware/upload");

const { uploadPCLExcel } = require("../controllers/pclController");

router.post("/upload", upload.single("file"), uploadPCLExcel);

module.exports = router;
