const ExcelJS = require("exceljs");
const fs = require("fs");
const { connectDB, sql } = require("../config/db");

const uploadPCLExcel = async (req, res) => {
  let filePath;

  try {
    // Check uploaded file
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PCL Excel file.",
      });
    }

    filePath = req.file.path;

    // Read Excel workbook
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);

    const worksheet = workbook.worksheets[0];

    if (!worksheet) {
      return res.status(400).json({
        success: false,
        message: "Excel file does not contain a worksheet.",
      });
    }

    // Expected Excel headers
    const expectedHeaders = [
      "CustomerName",
      "CreatedBy",
      "Lead Source Type",
      "CreatedDate",
      "Location",
      "Opportunity Stages",
      "Quotation Stages",
      "Total Quotation Amount",
      "Margin",
      "Active/Inactive",
      "IndustryName",
      "IndustrySegmentName",
      "EMP Name",
      "RegNo",
      "MobileNo",
      "Email",
      "Region",
      "Branch",
    ];

    // Normalize headers to handle extra spaces
    const normalizeHeader = (header) =>
      String(header ?? "")
        .trim()
        .replace(/\s+/g, " ")
        .toLowerCase();

    const actualHeaders = worksheet
      .getRow(1)
      .values.slice(1)
      .map((header) => normalizeHeader(header));

    const missingHeaders = expectedHeaders.filter(
      (header) => !actualHeaders.includes(normalizeHeader(header)),
    );

    if (missingHeaders.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Excel file is missing required columns.",
        missingHeaders,
      });
    }

    // Create column mapping
    const columnMap = {};

    actualHeaders.forEach((header, index) => {
      columnMap[header] = index + 1;
    });

    // Get Excel cell value
    const getCellValue = (row, header) => {
      const columnNumber = columnMap[normalizeHeader(header)];
      const cell = row.getCell(columnNumber);
      const value = cell.value;

      if (value === null || value === undefined) {
        return "";
      }

      if (value instanceof Date) {
        return value;
      }

      if (typeof value === "object") {
        if (value.result !== undefined) {
          return String(value.result).trim();
        }

        if (value.text !== undefined) {
          return String(value.text).trim();
        }

        if (value.richText) {
          return value.richText
            .map((part) => part.text)
            .join("")
            .trim();
        }

        if (value.hyperlink) {
          return String(value.text || value.hyperlink).trim();
        }
      }

      return String(value).trim();
    };

    // Parse Excel date
    const parseExcelDate = (value) => {
      if (!value) return null;

      if (value instanceof Date) {
        return isNaN(value.getTime()) ? null : value;
      }

      // Excel serial date
      if (
        typeof value === "number" ||
        (typeof value === "string" && /^\d+(\.\d+)?$/.test(value))
      ) {
        const serial = Number(value);

        if (serial > 0 && serial < 2958466) {
          const excelEpoch = Date.UTC(1899, 11, 30);
          const milliseconds = excelEpoch + serial * 86400000;
          const date = new Date(milliseconds);

          return isNaN(date.getTime()) ? null : date;
        }
      }

      const parsedDate = new Date(value);

      return isNaN(parsedDate.getTime()) ? null : parsedDate;
    };

    const pool = await connectDB();

    const importedRows = [];
    const invalidRows = [];

    // Read Excel rows
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
      const row = worksheet.getRow(rowNumber);

      const customerName = getCellValue(row, "CustomerName");
      const regNo = getCellValue(row, "RegNo");
      const createdDateValue = getCellValue(row, "CreatedDate");

      // Skip completely empty rows
      const hasData = expectedHeaders.some(
        (header) => getCellValue(row, header) !== "",
      );

      if (!hasData) {
        continue;
      }

      const createdDate = parseExcelDate(createdDateValue);

      if (createdDateValue && !createdDate) {
        invalidRows.push({
          rowNumber,
          reason: "Invalid CreatedDate.",
        });

        continue;
      }

      importedRows.push({
        CustomerName: customerName,
        CreatedBy: getCellValue(row, "CreatedBy"),
        LeadSourceType: getCellValue(row, "Lead Source Type"),
        CreatedDate: createdDate,
        Location: getCellValue(row, "Location"),
        OpportunityStages: getCellValue(row, "Opportunity Stages"),
        QuotationStages: getCellValue(row, "Quotation Stages"),

        // Excel Total Quotation Amount is stored in the
        // existing database column TotalQuotationStages.
        TotalQuotationStages: getCellValue(row, "Total Quotation Amount"),

        Margin: getCellValue(row, "Margin"),
        ActiveInactive: getCellValue(row, "Active/Inactive"),
        IndustryName: getCellValue(row, "IndustryName"),
        IndustrySegmentName: getCellValue(row, "IndustrySegmentName"),
        EMPName: getCellValue(row, "EMP Name"),
        RegNo: regNo,
        MobileNo: getCellValue(row, "MobileNo"),
        Email: getCellValue(row, "Email"),
        Region: getCellValue(row, "Region"),
        Branch: getCellValue(row, "Branch"),
      });
    }

    // Check whether valid records exist
    if (importedRows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid records found to import.",
        totalRows: Math.max(worksheet.rowCount - 1, 0),
        importedCount: 0,
        invalidCount: invalidRows.length,
        invalidRows,
      });
    }

    // Insert records using SQL transaction
    const transaction = new sql.Transaction(pool);

    await transaction.begin();

    try {
      for (const item of importedRows) {
        const request = new sql.Request(transaction);

        await request
          .input("CustomerName", sql.NVarChar(250), item.CustomerName)
          .input("CreatedBy", sql.NVarChar(200), item.CreatedBy)
          .input("LeadSourceType", sql.NVarChar(150), item.LeadSourceType)
          .input("CreatedDate", sql.DateTime2, item.CreatedDate)
          .input("Location", sql.NVarChar(250), item.Location)
          .input("OpportunityStages", sql.NVarChar(200), item.OpportunityStages)
          .input("QuotationStages", sql.NVarChar(200), item.QuotationStages)
          .input(
            "TotalQuotationStages",
            sql.NVarChar(200),
            item.TotalQuotationStages,
          )
          .input("Margin", sql.NVarChar(100), item.Margin)
          .input("ActiveInactive", sql.NVarChar(50), item.ActiveInactive)
          .input("IndustryName", sql.NVarChar(200), item.IndustryName)
          .input(
            "IndustrySegmentName",
            sql.NVarChar(200),
            item.IndustrySegmentName,
          )
          .input("EMPName", sql.NVarChar(200), item.EMPName)
          .input("RegNo", sql.NVarChar(50), item.RegNo)
          .input("MobileNo", sql.NVarChar(30), item.MobileNo)
          .input("Email", sql.NVarChar(250), item.Email)
          .input("Region", sql.NVarChar(150), item.Region)
          .input("Branch", sql.NVarChar(150), item.Branch).query(`
            INSERT INTO dbo.PCLData
            (
              CustomerName,
              CreatedBy,
              LeadSourceType,
              CreatedDate,
              Location,
              OpportunityStages,
              QuotationStages,
              TotalQuotationStages,
              Margin,
              ActiveInactive,
              IndustryName,
              IndustrySegmentName,
              EMPName,
              RegNo,
              MobileNo,
              Email,
              Region,
              Branch
            )
            VALUES
            (
              @CustomerName,
              @CreatedBy,
              @LeadSourceType,
              @CreatedDate,
              @Location,
              @OpportunityStages,
              @QuotationStages,
              @TotalQuotationStages,
              @Margin,
              @ActiveInactive,
              @IndustryName,
              @IndustrySegmentName,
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
    } catch (error) {
      await transaction.rollback();
      throw error;
    }

    return res.status(200).json({
      success: true,
      message: "PCL Excel uploaded successfully.",
      totalRows: Math.max(worksheet.rowCount - 1, 0),
      importedCount: importedRows.length,
      invalidCount: invalidRows.length,
      invalidRows,
    });
  } catch (error) {
    console.error("PCL Excel Upload Error:", error);

    return res.status(500).json({
      success: false,
      message: "Error while uploading PCL Excel file.",
      error: error.message,
    });
  } finally {
    // Delete temporary uploaded file
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
};

module.exports = { uploadPCLExcel };
