const path = require("path");
const { spawn } = require("child_process");

const { sql, connectDB } = require("../config/db");
const { getPerformanceReport } = require("./performanceReportController");

const MONTHS = [
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
  "January",
  "February",
  "March",
];

function parseFinancialYear(financialYear) {
  const match = /^(\d{4})-(\d{2})$/.exec(financialYear || "");

  if (!match) {
    throw new Error("Invalid financial year. Use format 2026-27.");
  }

  const startYear = Number(match[1]);
  const endYear = Number(`${String(startYear).slice(0, 2)}${match[2]}`);

  if (endYear !== startYear + 1) {
    throw new Error("Invalid financial year range.");
  }

  return { startYear, endYear };
}

function capturePerformanceReport(period, financialYear) {
  return new Promise(async (resolve, reject) => {
    let statusCode = 200;
    let responseBody = null;

    const fakeResponse = {
      status(code) {
        statusCode = code;
        return this;
      },

      json(body) {
        responseBody = body;
        return this;
      },
    };

    try {
      await getPerformanceReport(
        {
          query: {
            period,
            financialYear,
          },
        },
        fakeResponse,
      );

      if (statusCode >= 400 || !responseBody?.success) {
        return reject(
          new Error(
            responseBody?.message ||
              "Unable to fetch the existing performance report.",
          ),
        );
      }

      resolve(responseBody);
    } catch (error) {
      reject(error);
    }
  });
}

// async function getEmployeeDetails(pool, employeeRegNo) {
//   const result = await pool
//     .request()
//     .input("EmployeeRegNo", sql.NVarChar(100), employeeRegNo).query(`
//       SELECT TOP 1
//         EmployeeRegNo,
//         EmployeeName,
//         SalesManager,
//         Designation,
//         Region,
//         Branch,
//         DOJ,
//         WorkingStatus,
//         MonthlyTargetValue,
//         QuarterlyTarget,
//         AnnualTarget
//       FROM dbo.EmployeeMaster
//       WHERE EmployeeRegNo = @EmployeeRegNo
//     `);

//   if (!result.recordset.length) {
//     throw new Error(
//       `Employee ${employeeRegNo} was not found in EmployeeMaster.`,
//     );
//   }

//   return result.recordset[0];
// }

async function getEmployeeDetails(pool, employeeRegNo) {
  const result = await pool
    .request()
    .input("EmployeeRegNo", sql.NVarChar(100), employeeRegNo).query(`
      SELECT TOP 1
        EmployeeRegNo,
        EmployeeName,
        SalesManager,
        Designation,
        Region,
        Branch,
        DOJ,
        WorkingStatus,
        MonthlyTargetValue,
        QuarterlyTarget,
        AnnualTarget,
        HeadcountTarget
      FROM dbo.EmployeeMaster
      WHERE EmployeeRegNo = @EmployeeRegNo
    `);

  if (!result.recordset.length) {
    throw new Error(
      `Employee \${employeeRegNo} was not found in EmployeeMaster.`,
    );
  }

  return result.recordset[0];
}

async function getClinchedCustomers(pool, employeeRegNo, startYear, endYear) {
  const result = await pool
    .request()
    .input("EmployeeRegNo", sql.NVarChar(100), employeeRegNo)
    .input("StartYear", sql.Int, startYear)
    .input("EndYear", sql.Int, endYear).query(`
     
WITH NormalizedCustomers AS
(
  SELECT
    Customer,
    TRY_CONVERT(INT, ClinchedYear) AS CalendarYear,
    CASE UPPER(LTRIM(RTRIM(ClinchedMonth)))
      WHEN 'JANUARY' THEN 1
      WHEN 'FEBRUARY' THEN 2
      WHEN 'MARCH' THEN 3
      WHEN 'APRIL' THEN 4
      WHEN 'MAY' THEN 5
      WHEN 'JUNE' THEN 6
      WHEN 'JULY' THEN 7
      WHEN 'AUGUST' THEN 8
      WHEN 'SEPTEMBER' THEN 9
      WHEN 'OCTOBER' THEN 10
      WHEN 'NOVEMBER' THEN 11
      WHEN 'DECEMBER' THEN 12
      ELSE TRY_CONVERT(INT, ClinchedMonth)
    END AS CalendarMonth,
    TotalMonthlyRevenue
  FROM dbo.CommercialsData
  WHERE EmployeeRegNo = @EmployeeRegNo
    AND ClinchedMonth IS NOT NULL
    AND ClinchedYear IS NOT NULL
)

SELECT
  Customer,
  CalendarMonth AS ClinchedMonth,
  CalendarYear AS ClinchedYear,
  SUM(
    COALESCE(
      TRY_CONVERT(DECIMAL(18,2), TotalMonthlyRevenue),
      0
    )
  ) AS Revenue
FROM NormalizedCustomers
WHERE
  (
    CalendarYear = @StartYear
    AND CalendarMonth BETWEEN 4 AND 12
  )
  OR
  (
    CalendarYear = @EndYear
    AND CalendarMonth BETWEEN 1 AND 3
  )
GROUP BY
  Customer,
  CalendarMonth,
  CalendarYear
ORDER BY
  CalendarYear,
  CalendarMonth,
  Customer

    `);

  return result.recordset;
}

function buildCustomerData(records) {
  const monthlyCustomers = {};

  MONTHS.forEach((month) => {
    monthlyCustomers[month] = [];
  });

  const monthNumberMap = {
    April: 4,
    May: 5,
    June: 6,
    July: 7,
    August: 8,
    September: 9,
    October: 10,
    November: 11,
    December: 12,
    January: 1,
    February: 2,
    March: 3,
  };

  const monthNameMap = Object.fromEntries(
    Object.entries(monthNumberMap).map(([name, number]) => [number, name]),
  );

  records.forEach((record) => {
    // const monthName = monthNameMap[Number(record.ClinchedMonth)];
    const rawMonth = String(record.ClinchedMonth || "")
      .trim()
      .toUpperCase();

    const monthNumberMap = {
      JANUARY: 1,
      FEBRUARY: 2,
      MARCH: 3,
      APRIL: 4,
      MAY: 5,
      JUNE: 6,
      JULY: 7,
      AUGUST: 8,
      SEPTEMBER: 9,
      OCTOBER: 10,
      NOVEMBER: 11,
      DECEMBER: 12,
    };

    const monthNumber = monthNumberMap[rawMonth] || Number(rawMonth);
    const monthName = monthNameMap[monthNumber];

    if (!monthName) return;

    monthlyCustomers[monthName].push({
      customer: record.Customer || "",
      billing: Number(record.Revenue || 0),

      // These fields are intentionally blank because
      // client-specific deployment details are not confirmed.
      deploymentDate: "",
      location: "",
      vertical: "",
      headcount: "",
      ulm: "",
    });
  });

  // Q1 customer records include only April, May and June.
  const q1Customers = [
    ...monthlyCustomers.April,
    ...monthlyCustomers.May,
    ...monthlyCustomers.June,
  ];

  return {
    monthlyCustomers,
    q1Customers,
  };
}

function buildPerformanceData(apiRecord, employee) {
  const months = {};

  MONTHS.forEach((month) => {
    months[month] = {
      target: Number(apiRecord[`${month}Target`] || 0),
      achievement: Number(apiRecord[`${month}Revenue`] || 0),
      shortfall: Number(apiRecord[`${month}Shortfall`] || 0),
      excess: Number(apiRecord[`${month}Excess`] || 0),
    };
  });

  return {
    monthlyTarget: Number(
      apiRecord.MonthlyTarget ?? employee.MonthlyTargetValue ?? 0,
    ),

    quarterlyTarget: Number(
      apiRecord.QuarterlyTarget ?? employee.QuarterlyTarget ?? 0,
    ),

    annualTarget: Number(apiRecord.AnnualTarget ?? employee.AnnualTarget ?? 0),

    quarterTargets: [
      Number(apiRecord.Q1Target || 0),
      Number(apiRecord.Q2Target || 0),
      Number(apiRecord.Q3Target || 0),
      Number(apiRecord.Q4Target || 0),
    ],

    q1: {
      target: Number(apiRecord.Q1Target || 0),
      achievement: Number(apiRecord.Q1Achievement || 0),
      shortfall: Number(apiRecord.Q1Shortfall || 0),
      excess: Number(apiRecord.Q1Excess || 0),
    },

    q2: {
      target: Number(apiRecord.Q2Target || 0),
      achievement: Number(apiRecord.Q2Achievement || 0),
      shortfall: Math.max(
        Number(apiRecord.Q2Target || 0) - Number(apiRecord.Q2Achievement || 0),
        0,
      ),
      excess: Math.max(
        Number(apiRecord.Q2Achievement || 0) - Number(apiRecord.Q2Target || 0),
        0,
      ),
    },

    months,
  };
}

function runPythonGenerator(inputData) {
  return new Promise((resolve, reject) => {
    const backendDir = path.resolve(__dirname, "..");

    const scriptPath = path.join(
      backendDir,
      "scripts",
      "generateBdPerformancePpt.py",
    );

    const python = spawn(
      process.env.PYTHON_EXECUTABLE || "python",
      [scriptPath],
      {
        cwd: backendDir,
        windowsHide: true,
      },
    );

    let stdout = "";
    let stderr = "";

    python.stdout.on("data", (data) => {
      stdout += data.toString();
    });

    python.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    python.on("error", (error) => {
      reject(new Error(`Unable to start Python: ${error.message}`));
    });

    python.on("close", (code) => {
      if (code !== 0) {
        return reject(
          new Error(
            stderr || stdout || `Python generator exited with code ${code}.`,
          ),
        );
      }

      try {
        const result = JSON.parse(stdout.trim());

        if (!result.success) {
          return reject(
            new Error(result.message || "PowerPoint generation failed."),
          );
        }

        resolve(result);
      } catch (error) {
        reject(
          new Error(
            `Could not read Python generator response. Output: ${stdout}`,
          ),
        );
      }
    });

    python.stdin.on("error", (error) => {
      reject(error);
    });

    python.stdin.end(JSON.stringify(inputData));
  });
}

const generateBdPerformancePpt = async (req, res) => {
  try {
    const employeeRegNo = String(req.query.employeeRegNo || "").trim();

    const period = String(req.query.period || "Q1").toUpperCase();

    const financialYear = String(req.query.financialYear || "2026-27").trim();

    if (!employeeRegNo) {
      return res.status(400).json({
        success: false,
        message: "Employee registration number is required.",
      });
    }

    const allowedPeriods = ["Q1", "Q2", "Q3", "Q4", "H1", "H2", "FY"];

    if (!allowedPeriods.includes(period)) {
      return res.status(400).json({
        success: false,
        message: "Invalid period.",
      });
    }

    const { startYear, endYear } = parseFinancialYear(financialYear);

    const pool = await connectDB();

    // 1. Fetch employee profile.
    const employee = await getEmployeeDetails(pool, employeeRegNo);

    // 2. Reuse the existing performance calculation.
    // No changes are made to performanceReportController.
    const report = await capturePerformanceReport(period, financialYear);

    const apiRecord = (report.data || []).find(
      (record) =>
        String(record.EmployeeRegNo).trim().toUpperCase() ===
        employeeRegNo.toUpperCase(),
    );

    if (!apiRecord) {
      return res.status(404).json({
        success: false,
        message: "No performance report record found for this employee.",
      });
    }

    // 3. Fetch actual clinched customers from CommercialsData.
    const customerRecords = await getClinchedCustomers(
      pool,
      employeeRegNo,
      startYear,
      endYear,
    );

    const { monthlyCustomers, q1Customers } =
      buildCustomerData(customerRecords);

    // 4. Build the input expected by the Python generator.
    const inputData = {
      reviewPeriod: period,
      employee,
      performance: buildPerformanceData(apiRecord, employee),
      q1Customers,
      monthlyCustomers,

      // These sections remain pending until their source
      // and business rules are confirmed.
      hotCasesByMonth: null,
      confirmedCases: null,
      rfpsSubmitted: null,
      rfpsToParticipate: null,
    };

    // 5. Generate the PowerPoint.
    const generated = await runPythonGenerator(inputData);

    // 6. Download the generated presentation.
    return res.download(
      generated.outputPath,
      path.basename(generated.outputPath),
      (error) => {
        if (error) {
          console.error("PowerPoint download error:", error.message);

          if (!res.headersSent) {
            res.status(500).json({
              success: false,
              message: "PowerPoint was generated but could not be downloaded.",
            });
          }
        }
      },
    );
  } catch (error) {
    console.error("BD PowerPoint generation error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "PowerPoint generation failed.",
    });
  }
};

module.exports = {
  generateBdPerformancePpt,
};
