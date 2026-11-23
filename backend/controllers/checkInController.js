const { connectDB, sql } = require("../config/db");
const ExcelJS = require("exceljs");
const fs = require("fs");

const expectedHeaders = [
  "CheckOutTime",
  "TimeSpentOnSite",
  "EMP Name",
  "RegNo",
  "MobileNo",
  "Email",
  "Region",
  "Branch",
];

// Normalize headers by removing spaces and converting to lowercase.
// Example: "Check Out Time" becomes "checkouttime".
const normalizeHeader = (header) =>
  String(header || "")
    .trim()
    .replace(/\s+/g, "")
    .toLowerCase();

const getCellValue = (row, columnNumber) => {
  if (!columnNumber) return "";

  const cell = row.getCell(columnNumber);
  const value = cell.value;

  if (value === null || value === undefined) return "";

  if (value instanceof Date) return value;

  if (typeof value === "object") {
    if (value.result !== undefined) return value.result;
    if (value.text !== undefined) return value.text;

    if (value.richText) {
      return value.richText.map((part) => part.text).join("");
    }
  }

  return value;
};

const parseExcelDate = (value) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value;
  }

  if (typeof value === "number") {
    const date = new Date(Date.UTC(1899, 11, 30) + value * 86400000);

    return isNaN(date.getTime()) ? null : date;
  }

  const date = new Date(String(value).trim());

  return isNaN(date.getTime()) ? null : date;
};

const uploadCheckInExcel = async (req, res) => {
  let transaction;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload an Excel file.",
      });
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(req.file.path);

    const worksheet = workbook.worksheets[0];

    if (!worksheet) {
      return res.status(400).json({
        success: false,
        message: "Excel worksheet is empty.",
      });
    }

    // Read all Excel headers.
    const headerRow = worksheet.getRow(1);
    const columnMap = {};

    headerRow.eachCell((cell, colNumber) => {
      columnMap[normalizeHeader(cell.value)] = colNumber;
    });

    // Validate only the 8 required headers.
    // Extra Excel columns are allowed and ignored.
    const missingHeaders = expectedHeaders.filter(
      (header) => !columnMap[normalizeHeader(header)],
    );

    if (missingHeaders.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Excel file is missing required columns.",
        missingHeaders,
      });
    }

    const records = [];
    const invalidRows = [];

    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
      const row = worksheet.getRow(rowNumber);

      const values = {};

      expectedHeaders.forEach((header) => {
        values[header] = getCellValue(row, columnMap[normalizeHeader(header)]);
      });

      const hasData = Object.values(values).some(
        (value) => value !== "" && value !== null && value !== undefined,
      );

      if (!hasData) continue;

      const checkOutValue = values["CheckOutTime"];
      const checkOutTime = parseExcelDate(checkOutValue);

      if (checkOutValue !== "" && !checkOutTime) {
        invalidRows.push({
          rowNumber,
          reason: "Invalid CheckOutTime.",
        });
        continue;
      }

      records.push({
        checkOutTime,
        timeSpentOnSite: values["TimeSpentOnSite"],
        empName: values["EMP Name"],
        regNo: values["RegNo"],
        mobileNo: values["MobileNo"],
        email: values["Email"],
        region: values["Region"],
        branch: values["Branch"],
      });
    }

    if (records.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid records found to import.",
        totalRows: Math.max(worksheet.rowCount - 1, 0),
        importedCount: 0,
        invalidCount: invalidRows.length,
        invalidRows,
      });
    }

    const pool = await connectDB();

    transaction = new sql.Transaction(pool);
    await transaction.begin();

    for (const record of records) {
      const request = new sql.Request(transaction);

      request.input("CheckOutTime", sql.DateTime2, record.checkOutTime);
      request.input(
        "TimeSpentOnSite",
        sql.NVarChar(100),
        String(record.timeSpentOnSite ?? ""),
      );
      request.input("EMPName", sql.NVarChar(200), String(record.empName ?? ""));
      request.input("RegNo", sql.NVarChar(50), String(record.regNo ?? ""));
      request.input(
        "MobileNo",
        sql.NVarChar(30),
        String(record.mobileNo ?? ""),
      );
      request.input("Email", sql.NVarChar(250), String(record.email ?? ""));
      request.input("Region", sql.NVarChar(150), String(record.region ?? ""));
      request.input("Branch", sql.NVarChar(150), String(record.branch ?? ""));

      await request.query(`
        INSERT INTO dbo.CheckInData
        (
          CheckOutTime,
          TimeSpentOnSite,
          EMPName,
          RegNo,
          MobileNo,
          Email,
          Region,
          Branch
        )
        VALUES
        (
          @CheckOutTime,
          @TimeSpentOnSite,
          @EMPName,
          @RegNo,
          @MobileNo,
          @Email,
          @Region,
          @Branch
        )
      `);
    }

    await transaction.commit();

    return res.status(200).json({
      success: true,
      message: "Check-In Excel uploaded successfully.",
      totalRows: Math.max(worksheet.rowCount - 1, 0),
      importedCount: records.length,
      invalidCount: invalidRows.length,
      invalidRows,
    });
  } catch (error) {
    if (transaction) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error("Transaction rollback failed:", rollbackError.message);
      }
    }

    console.error("Check-In Excel Upload Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to upload Check-In Excel.",
      error: error.message,
    });
  } finally {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
  }
};

module.exports = { uploadCheckInExcel };
