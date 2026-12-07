const { sql } = require("../config/db");

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const normalizeText = (value) =>
  String(value || "")
    .trim()
    .toLowerCase();

const getMonthNumber = (value) => {
  const text = String(value || "")
    .trim()
    .toLowerCase();

  if (/^\d+$/.test(text)) {
    const number = Number(text);
    return number >= 1 && number <= 12 ? number : null;
  }

  const index = MONTH_NAMES.findIndex(
    (month) =>
      month.toLowerCase() === text ||
      month.toLowerCase().slice(0, 3) === text.slice(0, 3),
  );

  return index >= 0 ? index + 1 : null;
};

const getCommercialMonthYear = (record, monthField, yearField) => {
  const month = getMonthNumber(record[monthField]);
  const year = Number(record[yearField]);

  if (!month || !Number.isInteger(year)) return null;

  return { month, year };
};

const getDateParts = (value) => {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return {
    month: date.getMonth() + 1,
    year: date.getFullYear(),
  };
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${day}-${month}-${year}`;
};

const getDistinctQuotationCount = (records) =>
  new Set(
    records
      .map((record) => String(record.QuotationNo || "").trim())
      .filter(Boolean),
  ).size;

const getDistinctCustomers = (records) =>
  new Set(
    records.map((record) => normalizeText(record.Customer)).filter(Boolean),
  ).size;

const getFiscalMonths = (selectedMonth, selectedYear) => {
  const financialYearStart =
    selectedMonth >= 4 ? selectedYear : selectedYear - 1;

  const months = [];

  for (let month = 4; month <= 12; month += 1) {
    const year = financialYearStart;

    if (
      year < selectedYear ||
      (year === selectedYear && month <= selectedMonth)
    ) {
      months.push({ month, year });
    }
  }

  for (let month = 1; month <= 3; month += 1) {
    const year = financialYearStart + 1;

    if (
      year < selectedYear ||
      (year === selectedYear && month <= selectedMonth)
    ) {
      months.push({ month, year });
    }
  }

  return months;
};

const monthMatches = (record, month, year, monthField, yearField) => {
  const period = getCommercialMonthYear(record, monthField, yearField);

  return period && period.month === month && period.year === year;
};

const getMonthlyReportCard = async (req, res) => {
  try {
    const regNo = String(req.params.regNo || "").trim();
    const month = Number(req.query.month);
    const year = Number(req.query.year);

    if (!regNo) {
      return res.status(400).json({
        success: false,
        message: "BD RegNo is required.",
      });
    }

    if (
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12 ||
      !Number.isInteger(year) ||
      year < 2000 ||
      year > 2100
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid month and year.",
      });
    }

    const pool = await sql.connect();

    const employeeResult = await pool
      .request()
      .input("regNo", sql.NVarChar(50), regNo).query(`
        SELECT
          EmployeeRegNo,
          EmployeeName,
          Designation,
          Region,
          Branch,
          MonthlyTargetValue,
          AnnualTarget,
          QuarterlyTarget
        FROM CommercialManagementDB.dbo.EmployeeMaster
        WHERE LTRIM(RTRIM(EmployeeRegNo)) = LTRIM(RTRIM(@regNo))
      `);

    if (employeeResult.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: "BD employee was not found in EmployeeMaster.",
      });
    }

    const employee = employeeResult.recordset[0];

    const commercialsResult = await pool
      .request()
      .input("regNo", sql.NVarChar(50), regNo).query(`
        SELECT
          CommercialID,
          EntityName,
          QuotationNo,
          Customer,
          EmployeeRegNo,
          Status,
          CreatedMonth,
          CreatedYear,
          TotalMonthlyRevenue,
          ClinchedMonth,
          ClinchedYear
        FROM CommercialManagementDB.dbo.CommercialsData
        WHERE LTRIM(RTRIM(EmployeeRegNo)) = LTRIM(RTRIM(@regNo))
      `);

    const pclResult = await pool
      .request()
      .input("regNo", sql.NVarChar(50), regNo).query(`
        SELECT
          PCLID,
          CustomerName,
          RegNo,
          CreatedDate,
          Location,
          OpportunityStages,
          IndustryName,
          ActiveInactive
        FROM CommercialManagementDB.dbo.PCLData
        WHERE LTRIM(RTRIM(RegNo)) = LTRIM(RTRIM(@regNo))
      `);

    const checkInResult = await pool
      .request()
      .input("regNo", sql.NVarChar(50), regNo).query(`
        SELECT
          CheckInID,
          RegNo,
          CustomerName,
          MeetingNo,
          Mode,
          VisitDate,
          TimeSpentOnSite
        FROM CommercialManagementDB.dbo.CheckInData
        WHERE LTRIM(RTRIM(RegNo)) = LTRIM(RTRIM(@regNo))
      `);

    const commercials = commercialsResult.recordset;
    const pclRecords = pclResult.recordset;
    const checkIns = checkInResult.recordset;

    const monthlyVisits = checkIns.filter((record) => {
      const date = getDateParts(record.VisitDate);

      return date && date.month === month && date.year === year;
    });

    const monthlyPCLs = pclRecords.filter((record) => {
      const date = getDateParts(record.CreatedDate);

      return date && date.month === month && date.year === year;
    });

    const monthlyQuotations = commercials.filter((record) =>
      monthMatches(record, month, year, "CreatedMonth", "CreatedYear"),
    );

    const monthlyClinchedRecords = commercials.filter(
      (record) =>
        normalizeText(record.Status) === "clinched" &&
        monthMatches(record, month, year, "ClinchedMonth", "ClinchedYear"),
    );

    const monthlyRevenue = monthlyClinchedRecords.reduce(
      (total, record) => total + toNumber(record.TotalMonthlyRevenue),
      0,
    );

    // Customer-wise clinched business for the selected month.
    // Aggregate multiple clinched quotations belonging to the same customer.
    const clinchedBusinessByCustomer = new Map();

    monthlyClinchedRecords.forEach((record) => {
      const customerKey = normalizeText(record.Customer);

      if (!customerKey) return;

      const existingValue = clinchedBusinessByCustomer.get(customerKey) || 0;

      clinchedBusinessByCustomer.set(
        customerKey,
        existingValue + toNumber(record.TotalMonthlyRevenue),
      );
    });

    const monthlyTarget = toNumber(employee.MonthlyTargetValue);

    const achievementPercentage =
      monthlyTarget > 0
        ? Number(((monthlyRevenue / monthlyTarget) * 100).toFixed(2))
        : 0;

    const pclByCustomer = new Map();

    [...pclRecords]
      .sort(
        (a, b) => new Date(b.CreatedDate || 0) - new Date(a.CreatedDate || 0),
      )
      .forEach((record) => {
        const key = normalizeText(record.CustomerName);

        if (key && !pclByCustomer.has(key)) {
          pclByCustomer.set(key, record);
        }
      });

    const quotationRows = monthlyQuotations.map((record) => {
      const matchingPCL = pclByCustomer.get(normalizeText(record.Customer));

      const createdMonth = getMonthNumber(record.CreatedMonth);
      const createdYear = Number(record.CreatedYear);

      return {
        date:
          createdMonth && Number.isInteger(createdYear)
            ? `${MONTH_NAMES[createdMonth - 1]} ${createdYear}`
            : "—",
        customer: record.Customer || "—",
        quotationNo: record.QuotationNo || "—",
        location: matchingPCL?.Location || "—",
        industry: matchingPCL?.IndustryName || "—",
        stage: record.Status || "—",
        entity: record.EntityName || "—",
      };
    });

    const fiscalMonths = getFiscalMonths(month, year);

    const fyTrend = fiscalMonths.map((period) => {
      const periodVisits = checkIns.filter((record) => {
        const date = getDateParts(record.VisitDate);

        return date && date.month === period.month && date.year === period.year;
      });

      const periodPCLs = pclRecords.filter((record) => {
        const date = getDateParts(record.CreatedDate);

        return date && date.month === period.month && date.year === period.year;
      });

      const periodQuotations = commercials.filter((record) =>
        monthMatches(
          record,
          period.month,
          period.year,
          "CreatedMonth",
          "CreatedYear",
        ),
      );

      const periodClinched = commercials.filter(
        (record) =>
          normalizeText(record.Status) === "clinched" &&
          monthMatches(
            record,
            period.month,
            period.year,
            "ClinchedMonth",
            "ClinchedYear",
          ),
      );

      const periodRevenue = periodClinched.reduce(
        (total, record) => total + toNumber(record.TotalMonthlyRevenue),
        0,
      );

      return {
        month: MONTH_NAMES[period.month - 1],
        monthNumber: period.month,
        year: period.year,
        label: `${MONTH_NAMES[period.month - 1].slice(0, 3)}-${String(
          period.year,
        ).slice(-2)}`,
        newWins: getDistinctCustomers(periodClinched),
        winBillingLakhs: Number((periodRevenue / 100000).toFixed(2)),
        clientVisits: periodVisits.length,
        newPCLs: periodPCLs.length,
        quotations: getDistinctQuotationCount(periodQuotations),
        clinched: getDistinctQuotationCount(periodClinched),

        clientsLost: 0,
      };
    });

    // const clientVisitRows = monthlyVisits
    //   .sort((a, b) => new Date(a.VisitDate) - new Date(b.VisitDate))
    //   .map((record) => ({
    //     date: formatDate(record.VisitDate),
    //     customer: record.CustomerName || "—",
    //     meeting: record.MeetingNo || "—",
    //     type: record.Mode || "—",
    //   }));

    const assignedClinchedCustomers = new Set();

    const clientVisitRows = monthlyVisits
      .sort((a, b) => new Date(a.VisitDate) - new Date(b.VisitDate))
      .map((record) => {
        const customerKey = normalizeText(record.CustomerName);

        let clinchedBusiness = 0;

        // Assign the customer's clinched business only to their first visit.
        if (customerKey && !assignedClinchedCustomers.has(customerKey)) {
          clinchedBusiness = clinchedBusinessByCustomer.get(customerKey) || 0;

          assignedClinchedCustomers.add(customerKey);
        }

        return {
          checkInID: record.CheckInID,
          date: formatDate(record.VisitDate),
          customer: record.CustomerName || "—",
          meeting: record.MeetingNo || "—",
          type: record.Mode || "—",
          timeSpent: record.TimeSpentOnSite || "—",
          clinchedBusiness: Number(clinchedBusiness.toFixed(2)),
        };
      });

    monthlyClinchedRecords.forEach((record) => {
      const customerKey = normalizeText(record.Customer);

      if (!customerKey || assignedClinchedCustomers.has(customerKey)) {
        return;
      }

      const clinchedBusiness = clinchedBusinessByCustomer.get(customerKey) || 0;

      clientVisitRows.push({
        checkInID: `clinched-${record.CommercialID}`,
        date: "—",
        customer: record.Customer || "—",
        meeting: "—",
        type: "—",
        timeSpent: "—",
        clinchedBusiness: Number(clinchedBusiness.toFixed(2)),
      });

      assignedClinchedCustomers.add(customerKey);
    });

    const pclRows = monthlyPCLs
      .sort((a, b) => new Date(a.CreatedDate) - new Date(b.CreatedDate))
      .map((record) => ({
        date: formatDate(record.CreatedDate),
        customer: record.CustomerName || "—",
        location: record.Location || "—",
        industry: record.IndustryName || "—",
        stage: record.OpportunityStages || "—",
      }));

    return res.status(200).json({
      success: true,
      message: "Monthly BD report card fetched successfully.",

      employee: {
        regNo: employee.EmployeeRegNo,
        name: employee.EmployeeName,
        designation: employee.Designation,
        region: employee.Region,
        branch: employee.Branch,
      },

      period: {
        month,
        monthName: MONTH_NAMES[month - 1],
        year,
        financialYear:
          month >= 4
            ? `${year}-${String(year + 1).slice(-2)}`
            : `${year - 1}-${String(year).slice(-2)}`,
      },

      kpis: {
        newWins: getDistinctCustomers(monthlyClinchedRecords),

        newBusiness: {
          actual: Number(monthlyRevenue.toFixed(2)),
          target: Number(monthlyTarget.toFixed(2)),
          achievementPercentage,
        },

        clientVisits: monthlyVisits.length,
        newPCLs: monthlyPCLs.length,
        quotationsGenerated: getDistinctQuotationCount(monthlyQuotations),
        clinched: getDistinctQuotationCount(monthlyClinchedRecords),
      },

      fyTrend,
      clientVisits: clientVisitRows,
      newPCLs: pclRows,
      quotations: quotationRows,
    });
  } catch (error) {
    console.error("Monthly Report Card Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch the monthly BD report card.",
      error: error.message,
    });
  }
};

module.exports = { getMonthlyReportCard };
