const express = require("express");
const router = express.Router();

const upload = require("../middleware/upload");

const {
  uploadEmployeeMasterExcel,
} = require("../controllers/employeeMasterController");

router.post("/upload", upload.single("file"), uploadEmployeeMasterExcel);

module.exports = router;
