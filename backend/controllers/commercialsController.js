const ExcelJS = require("exceljs");
const fs = require("fs");
const { connectDB, sql } = require("../config/db");

const uploadCommercialsExcel = async (req, res) => {
  let filePath;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload an Excel file.",
      });
    }

    filePath = req.file.path;

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(filePath);

    const worksheet = workbook.worksheets[0];

    if (!worksheet) {
      return res.status(400).json({
        success: false,
        message: "Excel file does not contain a worksheet.",
      });
    }

    const expectedHeaders = [
      "Entity Name",
      "Quotation No",
      "Customer",
      "EmployeeRegNo",
      "EmpName",
      "Designation",
      "Region",
      "Branch",
      "Status",
      "CreatedMonth",
      "CreatedYear",
      "TotalMonthlyRevenue",
      "ClinchedMonth",
      "ClinchedYear",
    ];

    const headers = worksheet
      .getRow(1)
      .values.slice(1)
      .map((header) => String(header ?? "").trim());

    const missingHeaders = expectedHeaders.filter(
      (header) => !headers.includes(header),
    );

    if (missingHeaders.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Excel file is missing required columns.",
        missingHeaders,
      });
    }

    const columnMap = {};

    headers.forEach((header, index) => {
      columnMap[header] = index + 1;
    });

    const pool = await connectDB();

    const importedRows = [];
    const invalidRows = [];

    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
      const row = worksheet.getRow(rowNumber);

      const getValue = (header) => {
        const value = row.getCell(columnMap[header]).value;

        if (value && typeof value === "object" && value.text) {
          return String(value.text).trim();
        }

        return value === null || value === undefined
          ? ""
          : String(value).trim();
      };

      const employeeRegNo = getValue("EmployeeRegNo");

      if (!employeeRegNo) {
        invalidRows.push({
          rowNumber,
          reason: "EmployeeRegNo is missing.",
        });
        continue;
      }

      //   const employeeResult = await pool
      //     .request()
      //     .input("EmployeeRegNo", sql.NVarChar(50), employeeRegNo)
      //     .query(`
      //       SELECT EmployeeRegNo
      //       FROM dbo.EmployeeMaster
      //       WHERE EmployeeRegNo = @EmployeeRegNo
      //     `);

      //   if (employeeResult.recordset.length === 0) {
      //     invalidRows.push({
      //       rowNumber,
      //       employeeRegNo,
      //       reason: "Employee not found in EmployeeMaster.",
      //     });
      //     continue;
      //   }

      const createdYear = getValue("CreatedYear");
      const clinchedYear = getValue("ClinchedYear");
      const revenue = getValue("TotalMonthlyRevenue");

      const parsedCreatedYear = Number(createdYear);
      const parsedClinchedYear = Number(clinchedYear);
      const parsedRevenue = Number(revenue);

      if (
        (createdYear && !Number.isInteger(parsedCreatedYear)) ||
        (clinchedYear && !Number.isInteger(parsedClinchedYear)) ||
        (revenue && !Number.isFinite(parsedRevenue))
      ) {
        invalidRows.push({
          rowNumber,
          employeeRegNo,
          reason: "Invalid year or revenue value.",
        });
        continue;
      }

      importedRows.push({
        EntityName: getValue("Entity Name"),
        QuotationNo: getValue("Quotation No"),
        Customer: getValue("Customer"),
        EmployeeRegNo: employeeRegNo,
        EmpName: getValue("EmpName"),
        Designation: getValue("Designation"),
        Region: getValue("Region"),
        Branch: getValue("Branch"),
        Status: getValue("Status"),
        CreatedMonth: getValue("CreatedMonth"),
        CreatedYear: createdYear ? parsedCreatedYear : null,
        TotalMonthlyRevenue: revenue ? parsedRevenue : null,
        ClinchedMonth: getValue("ClinchedMonth"),
        ClinchedYear: clinchedYear ? parsedClinchedYear : null,
      });
    }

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

    const transaction = new sql.Transaction(pool);
    await transaction.begin();

    try {
      for (const item of importedRows) {
        const request = new sql.Request(transaction);

        await request
          .input("EntityName", sql.NVarChar(200), item.EntityName)
          .input("QuotationNo", sql.NVarChar(100), item.QuotationNo)
          .input("Customer", sql.NVarChar(250), item.Customer)
          .input("EmployeeRegNo", sql.NVarChar(50), item.EmployeeRegNo)
          .input("EmpName", sql.NVarChar(200), item.EmpName)
          .input("Designation", sql.NVarChar(150), item.Designation)
          .input("Region", sql.NVarChar(150), item.Region)
          .input("Branch", sql.NVarChar(150), item.Branch)
          .input("Status", sql.NVarChar(100), item.Status)
          .input("CreatedMonth", sql.NVarChar(30), item.CreatedMonth)
          .input("CreatedYear", sql.Int, item.CreatedYear)
          .input(
            "TotalMonthlyRevenue",
            sql.Decimal(18, 2),
            item.TotalMonthlyRevenue,
          )
          .input("ClinchedMonth", sql.NVarChar(30), item.ClinchedMonth)
          .input("ClinchedYear", sql.Int, item.ClinchedYear).query(`
            INSERT INTO dbo.CommercialsData
            (
              EntityName, QuotationNo, Customer, EmployeeRegNo,
              EmpName, Designation, Region, Branch, Status,
              CreatedMonth, CreatedYear, TotalMonthlyRevenue,
              ClinchedMonth, ClinchedYear
            )
            VALUES
            (
              @EntityName, @QuotationNo, @Customer, @EmployeeRegNo,
              @EmpName, @Designation, @Region, @Branch, @Status,
              @CreatedMonth, @CreatedYear, @TotalMonthlyRevenue,
              @ClinchedMonth, @ClinchedYear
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
      message: "Commercials Excel uploaded successfully.",
      totalRows: Math.max(worksheet.rowCount - 1, 0),
      importedCount: importedRows.length,
      invalidCount: invalidRows.length,
      invalidRows,
    });
  } catch (error) {
    console.error("Commercials Excel Upload Error:", error);

    return res.status(500).json({
      success: false,
      message: "Error while uploading Commercials Excel file.",
      error: error.message,
    });
  } finally {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
};

module.exports = { uploadCommercialsExcel };
