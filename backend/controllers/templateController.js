const ExcelJS = require("exceljs");

const templates = {
  commercials: [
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
  ],

  pcl: [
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
  ],

  checkIn: [
    "CheckOutTime",
    "TimeSpentOnSite",
    "EMP Name",
    "RegNo",
    "MobileNo",
    "Email",
    "Region",
    "Branch",
  ],

  employeeMaster: [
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
  ],
};

const downloadTemplate = async (req, res) => {
  try {
    const { type } = req.params;
    const headers = templates[type];

    if (!headers) {
      return res.status(404).json({
        success: false,
        message: "Template not found.",
      });
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Template");

    worksheet.addRow(headers);

    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF2563EB" },
    };

    headerRow.alignment = {
      vertical: "middle",
      horizontal: "center",
    };

    headers.forEach((header, index) => {
      worksheet.getColumn(index + 1).width = Math.max(header.length + 5, 18);
    });

    worksheet.views = [{ state: "frozen", ySplit: 1 }];

    const buffer = await workbook.xlsx.writeBuffer();

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${type}-template.xlsx"`,
    );

    return res.send(Buffer.from(buffer));
  } catch (error) {
    console.error("Template Download Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate Excel template.",
    });
  }
};

module.exports = { downloadTemplate };
