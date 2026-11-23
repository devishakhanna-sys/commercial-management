const ExcelJS = require("exceljs");
const fs = require("fs");

const { sql, connectDB } = require("../config/db");

// Normalize Excel headers to handle spaces, hyphens and special characters.
const normalizeHeader = (header) =>
  String(header || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

// Convert blank Excel cells to null.
const cleanValue = (value) => {
  if (value === null || value === undefined) return null;

  if (typeof value === "object" && value.text !== undefined) {
    value = value.text;
  }

  const result = String(value).trim();
  return result === "" ? null : result;
};

// Convert Excel dates or date strings into JavaScript Date objects.
const parseDate = (value) => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (value instanceof Date) {
    return isNaN(value.getTime()) ? null : value;
  }

  // Excel serial date
  if (typeof value === "number") {
    const date = new Date(Date.UTC(1899, 11, 30) + value * 86400000);
    return isNaN(date.getTime()) ? null : date;
  }

  const date = new Date(value);
  return isNaN(date.getTime()) ? null : date;
};

// Convert amounts such as 6,56,550 into numbers.
const parseDecimal = (value) => {
  const cleaned = cleanValue(value);
  if (cleaned === null) return null;

  const number = Number(cleaned.replace(/,/g, ""));

  return Number.isFinite(number) ? number : null;
};

const expectedHeaders = [
  "Employee Registration Number",
  "Employee Name",
  "Sales Manager",
  "Designation",
  "Region",
  "Branch",
  "DOJ",
  "Tenure",
  "Working Status",
  "Left Date",
  "Monthly Target Value",
  "Annual Target",
  "Quarterly Target",
  "Headcount Target",
  "Date of Deployment",
  "Deployment Location",
  "Vertical",
  "ULM %",
];

const uploadEmployeeMasterExcel = async (req, res) => {
  let filePath = null;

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

    if (!worksheet || worksheet.rowCount < 2) {
      return res.status(400).json({
        success: false,
        message: "Excel file is empty or has no employee records.",
      });
    }

    // Read Excel headers.
    const headerMap = {};

    worksheet.getRow(1).eachCell((cell, colNumber) => {
      headerMap[normalizeHeader(cell.value)] = colNumber;
    });

    // Validate mandatory headers.
    const missingHeaders = expectedHeaders.filter(
      (header) => !headerMap[normalizeHeader(header)],
    );

    if (missingHeaders.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Some required Excel columns are missing.",
        missingHeaders,
      });
    }

    const pool = await connectDB();

    let insertedCount = 0;
    let updatedCount = 0;
    let invalidCount = 0;
    const invalidRows = [];

    const transaction = new sql.Transaction(pool);
    await transaction.begin();

    try {
      for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
        const row = worksheet.getRow(rowNumber);

        const getValue = (header) => {
          const columnNumber = headerMap[normalizeHeader(header)];
          return row.getCell(columnNumber).value;
        };

        const employeeRegNo = cleanValue(
          getValue("Employee Registration Number"),
        );

        // Ignore completely blank rows.
        const hasData = expectedHeaders.some(
          (header) => cleanValue(getValue(header)) !== null,
        );

        if (!hasData) continue;

        if (!employeeRegNo) {
          invalidCount++;
          invalidRows.push({
            row: rowNumber,
            reason: "Employee Registration Number is missing.",
          });
          continue;
        }

        const employee = {
          EmployeeRegNo: employeeRegNo,
          EmployeeName: cleanValue(getValue("Employee Name")),
          SalesManager: cleanValue(getValue("Sales Manager")),
          Designation: cleanValue(getValue("Designation")),
          Region: cleanValue(getValue("Region")),
          Branch: cleanValue(getValue("Branch")),
          DOJ: parseDate(getValue("DOJ")),
          Tenure: cleanValue(getValue("Tenure")),
          WorkingStatus: cleanValue(getValue("Working Status")),
          LeftDate: parseDate(getValue("Left Date")),
          MonthlyTargetValue: parseDecimal(getValue("Monthly Target Value")),
          AnnualTarget: parseDecimal(getValue("Annual Target")),
          QuarterlyTarget: parseDecimal(getValue("Quarterly Target")),
          HeadcountTarget: parseDecimal(getValue("Headcount Target")),
          DateOfDeployment: parseDate(getValue("Date of Deployment")),
          DeploymentLocation: cleanValue(getValue("Deployment Location")),
          Vertical: cleanValue(getValue("Vertical")),
          ULM_Percentage: parseDecimal(getValue("ULM %")),
        };

        const request = new sql.Request(transaction);

        request.input(
          "EmployeeRegNo",
          sql.NVarChar(50),
          employee.EmployeeRegNo,
        );
        request.input("EmployeeName", sql.NVarChar(200), employee.EmployeeName);
        request.input("SalesManager", sql.NVarChar(200), employee.SalesManager);
        request.input("Designation", sql.NVarChar(150), employee.Designation);
        request.input("Region", sql.NVarChar(150), employee.Region);
        request.input("Branch", sql.NVarChar(150), employee.Branch);
        request.input("DOJ", sql.Date, employee.DOJ);
        request.input("Tenure", sql.NVarChar(100), employee.Tenure);
        request.input(
          "WorkingStatus",
          sql.NVarChar(50),
          employee.WorkingStatus,
        );
        request.input("LeftDate", sql.Date, employee.LeftDate);
        request.input(
          "MonthlyTargetValue",
          sql.Decimal(18, 2),
          employee.MonthlyTargetValue,
        );
        request.input(
          "AnnualTarget",
          sql.Decimal(18, 2),
          employee.AnnualTarget,
        );
        request.input(
          "QuarterlyTarget",
          sql.Decimal(18, 2),
          employee.QuarterlyTarget,
        );
        request.input(
          "HeadcountTarget",
          sql.Decimal(18, 2),
          employee.HeadcountTarget,
        );
        request.input("DateOfDeployment", sql.Date, employee.DateOfDeployment);
        request.input(
          "DeploymentLocation",
          sql.NVarChar(250),
          employee.DeploymentLocation,
        );
        request.input("Vertical", sql.NVarChar(150), employee.Vertical);
        request.input(
          "ULM_Percentage",
          sql.Decimal(10, 2),
          employee.ULM_Percentage,
        );

        const result = await request.query(`
          MERGE dbo.EmployeeMaster AS target
          USING (
            SELECT @EmployeeRegNo AS EmployeeRegNo
          ) AS source
          ON target.EmployeeRegNo = source.EmployeeRegNo

          WHEN MATCHED THEN
            UPDATE SET
              EmployeeName = @EmployeeName,
              SalesManager = @SalesManager,
              Designation = @Designation,
              Region = @Region,
              Branch = @Branch,
              DOJ = @DOJ,
              Tenure = @Tenure,
              WorkingStatus = @WorkingStatus,
              LeftDate = @LeftDate,
              MonthlyTargetValue = @MonthlyTargetValue,
              AnnualTarget = @AnnualTarget,
              QuarterlyTarget = @QuarterlyTarget,
              HeadcountTarget = @HeadcountTarget,
              DateOfDeployment = @DateOfDeployment,
              DeploymentLocation = @DeploymentLocation,
              Vertical = @Vertical,
              ULM_Percentage = @ULM_Percentage,
              UploadedAt = GETDATE()

          WHEN NOT MATCHED THEN
            INSERT (
              EmployeeRegNo,
              EmployeeName,
              SalesManager,
              Designation,
              Region,
              Branch,
              DOJ,
              Tenure,
              WorkingStatus,
              LeftDate,
              MonthlyTargetValue,
              AnnualTarget,
              QuarterlyTarget,
              HeadcountTarget,
              DateOfDeployment,
              DeploymentLocation,
              Vertical,
              ULM_Percentage
            )
            VALUES (
              @EmployeeRegNo,
              @EmployeeName,
              @SalesManager,
              @Designation,
              @Region,
              @Branch,
              @DOJ,
              @Tenure,
              @WorkingStatus,
              @LeftDate,
              @MonthlyTargetValue,
              @AnnualTarget,
              @QuarterlyTarget,
              @HeadcountTarget,
              @DateOfDeployment,
              @DeploymentLocation,
              @Vertical,
              @ULM_Percentage
            )

          OUTPUT $action AS Action;
        `);

        const action = result.recordset[0]?.Action;

        if (action === "INSERT") insertedCount++;
        if (action === "UPDATE") updatedCount++;
      }

      await transaction.commit();

      return res.status(200).json({
        success: true,
        message: "Employee Master Excel uploaded successfully.",
        totalRows: worksheet.rowCount - 1,
        insertedCount,
        updatedCount,
        importedCount: insertedCount + updatedCount,
        invalidCount,
        invalidRows,
      });
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  } catch (error) {
    console.error("Employee Master Upload Error:", error);

    return res.status(500).json({
      success: false,
      message: "Employee Master Excel upload failed.",
      error: error.message,
    });
  } finally {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
};

module.exports = { uploadEmployeeMasterExcel };
