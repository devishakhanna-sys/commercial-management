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

const getDurationMinutes = (value) => {
  if (value === null || value === undefined) return 0;

  const text = String(value).trim();

  const minutesMatch = text.match(/^(-?\d+(?:\.\d+)?)\s*minutes?$/i);

  if (minutesMatch) {
    return Math.max(0, Number(minutesMatch[1]));
  }

  const timeMatch = text.match(/\b(\d{1,2}):(\d{2}):(\d{2})\b/);

  if (timeMatch) {
    const hours = Number(timeMatch[1]);
    const minutes = Number(timeMatch[2]);
    const seconds = Number(timeMatch[3]);

    return hours * 60 + minutes + seconds / 60;
  }

  const numericMatch = text.match(/^(\d+(?:\.\d+)?)$/);

  if (numericMatch) {
    return Math.max(0, Number(numericMatch[1]));
  }

  return 0;
};

const getClinchedDate = (record) => {
  const monthValue = String(record.ClinchedMonth || "").trim();

  const monthNumber = /^\d+$/.test(monthValue)
    ? Number(monthValue)
    : MONTH_NAMES.findIndex(
        (month) => month.toLowerCase() === monthValue.toLowerCase(),
      ) + 1;

  const year = Number(record.ClinchedYear);

  if (!Number.isInteger(year) || monthNumber < 1 || monthNumber > 12) {
    return null;
  }

  return new Date(year, monthNumber - 1, 1);
};

const APPROVAL_STATUSES = [
  "Approved",
  "Pending for approval",
  "Rejected",
  "Clinched",
  "Draft",
  "Active",
  "Rework",
];

const getMonthNumber = (value) => {
  const monthValue = String(value || "")
    .trim()
    .toLowerCase();

  if (/^\d+$/.test(monthValue)) {
    const number = Number(monthValue);
    return number >= 1 && number <= 12 ? number : null;
  }

  const index = MONTH_NAMES.findIndex(
    (month) =>
      month.toLowerCase() === monthValue ||
      month.toLowerCase().slice(0, 3) === monthValue.slice(0, 3),
  );

  return index >= 0 ? index + 1 : null;
};

const getFinancialYear = (value) => {
  const currentDate = new Date();
  const currentStartYear =
    currentDate.getMonth() >= 3
      ? currentDate.getFullYear()
      : currentDate.getFullYear() - 1;

  if (!value || String(value).toUpperCase() === "ALL") {
    return currentStartYear;
  }

  const match = String(value).match(/^(\d{4})\s*[-/]\s*(\d{2}|\d{4})$/);

  if (!match) return currentStartYear;

  return Number(match[1]);
};

const getQuarterMonths = (quarter) => {
  const quarters = {
    Q1: [4, 5, 6],
    Q2: [7, 8, 9],
    Q3: [10, 11, 12],
    Q4: [1, 2, 3],
  };

  return quarters[quarter] || [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3];
};

const getPeriodYear = (month, financialYearStart) =>
  month >= 4 ? financialYearStart : financialYearStart + 1;

// const isWithinSelectedPeriod = (
//   year,
//   month,
//   financialYearStart,
//   selectedMonths,
// ) => {
//   if (!year || !month || !selectedMonths.includes(month)) return false;

//   return year === getPeriodYear(month, financialYearStart);
// };

const isWithinSelectedPeriod = (
  year,
  month,
  financialYearStart,
  selectedMonths,
  dateMonthKeys = null,
) => {
  if (!year || !month || !selectedMonths.includes(month)) return false;

  if (year !== getPeriodYear(month, financialYearStart)) return false;

  return isWithinSelectedDateMonths(year, month, dateMonthKeys);
};

const getVisitMonthYear = (value) => {
  if (!value) return null;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return null;

  return {
    month: date.getMonth() + 1,
    year: date.getFullYear(),
  };
};

const parseDateInput = (value) => {
  if (!value) return null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return undefined;
  }

  return date;
};

const isWithinExactDateRange = (value, fromDate, toDate) => {
  if (!fromDate && !toDate) return true;

  if (!value) return false;

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return false;

  const dateOnly = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  );

  return dateOnly >= fromDate && dateOnly <= toDate;
};

const isWithinSelectedDateMonths = (year, month, dateMonthKeys) => {
  if (!dateMonthKeys) return true;

  return dateMonthKeys.has(`${year}-${String(month).padStart(2, "0")}`);
};

const getCommercialMonthYear = (record, monthField, yearField) => {
  const month = getMonthNumber(record[monthField]);
  const year = Number(record[yearField]);

  if (!month || !Number.isInteger(year)) return null;

  return { month, year };
};

const getDistinctQuotationCount = (records) =>
  new Set(
    records
      .map((record) => String(record.QuotationNo || "").trim())
      .filter(Boolean),
  ).size;

const roundToTwo = (value) => Number(value.toFixed(2));

const getDashboardData = async (req, res) => {
  try {
    const pool = await sql.connect();

    const employeeResult = await pool.request().query(`
      SELECT
        EmployeeRegNo,
        EmployeeName,
        SalesManager,
        Designation,
        Region,
        Branch,
        DOJ,
        Tenure,
        WorkingStatus,
        MonthlyTargetValue,
        QuarterlyTarget,
        AnnualTarget,
         HeadcountTarget,
    DateOfDeployment,
        ULM_Percentage,
          DeploymentLocation,
    Vertical
      FROM CommercialManagementDB.dbo.EmployeeMaster
      ORDER BY EmployeeName
    `);

    const commercialsResult = await pool.request().query(`
      SELECT
        CommercialID,
        QuotationNo,
        Customer,
        EmployeeRegNo,
        Status,
        TotalMonthlyRevenue,
         CreatedMonth,
    CreatedYear,
        ClinchedMonth,
        ClinchedYear
      FROM CommercialManagementDB.dbo.CommercialsData
    `);

    const pclResult = await pool.request().query(`
      SELECT
        PCLID,
        CustomerName,
        RegNo,
          CreatedDate,
        OpportunityStages,
        QuotationStages,
        TotalQuotationStages,
        IndustryName
      FROM CommercialManagementDB.dbo.PCLData
    `);

    const checkInResult = await pool.request().query(`
      SELECT
        CheckInID,
        RegNo,
        CustomerName,
        Mode,
        VisitDate,
        TimeSpentOnSite
      FROM CommercialManagementDB.dbo.CheckInData
      WHERE RegNo IS NOT NULL
    `);

    const employees = employeeResult.recordset;
    const commercials = commercialsResult.recordset;
    const pclRecords = pclResult.recordset;
    const checkIns = checkInResult.recordset;

    const dashboardData = employees.map((employee) => {
      const regNo = normalizeText(employee.EmployeeRegNo);

      const employeeCommercials = commercials.filter(
        (record) => normalizeText(record.EmployeeRegNo) === regNo,
      );

      const employeePCL = pclRecords.filter(
        (record) => normalizeText(record.RegNo) === regNo,
      );

      const employeeCheckIns = checkIns.filter(
        (record) => normalizeText(record.RegNo) === regNo,
      );

      const clinchedRecords = employeeCommercials.filter(
        (record) => normalizeText(record.Status) === "clinched",
      );

      const monthlyRevenueMap = new Map();

      const clientMap = new Map();

      clinchedRecords.forEach((record) => {
        const clinchedDate = getClinchedDate(record);

        if (!clinchedDate) return;

        const revenue = toNumber(record.TotalMonthlyRevenue);

        const year = clinchedDate.getFullYear();
        const month = clinchedDate.getMonth() + 1;
        const monthKey = `${year}-${String(month).padStart(2, "0")}`;

        monthlyRevenueMap.set(
          monthKey,
          (monthlyRevenueMap.get(monthKey) || 0) + revenue,
        );

        const customer = String(record.Customer || "").trim();

        if (!customer) return;

        const customerKey = normalizeText(customer);

        if (!clientMap.has(customerKey)) {
          clientMap.set(customerKey, {
            client: customer,
            firstDeployed: clinchedDate,
            monthlyRevenueWon: 0,
          });
        }

        const client = clientMap.get(customerKey);

        client.monthlyRevenueWon += revenue;

        if (clinchedDate < client.firstDeployed) {
          client.firstDeployed = clinchedDate;
        }
      });

      const totalBusinessWon = clinchedRecords.reduce(
        (total, record) => total + toNumber(record.TotalMonthlyRevenue),
        0,
      );

      const businessWonByClient = Array.from(clientMap.values())
        .map((client) => {
          const matchingLead = employeePCL.some(
            (lead) =>
              normalizeText(lead.CustomerName) === normalizeText(client.client),
          );

          return {
            client: client.client,
            firstDeployed: client.firstDeployed,
            firstMonth: MONTH_NAMES[client.firstDeployed.getMonth()],
            monthlyRevenueWon: Number(client.monthlyRevenueWon.toFixed(2)),
            shareOfBusinessWon:
              totalBusinessWon > 0
                ? Number(
                    (
                      (client.monthlyRevenueWon / totalBusinessWon) *
                      100
                    ).toFixed(2),
                  )
                : 0,
            leadInCRM: matchingLead ? "Yes" : "No",
          };
        })
        .sort((a, b) => b.monthlyRevenueWon - a.monthlyRevenueWon);

      const visitsByMonth = new Map();

      employeeCheckIns.forEach((visit) => {
        if (!visit.VisitDate) return;

        const visitDate = new Date(visit.VisitDate);

        if (Number.isNaN(visitDate.getTime())) return;

        const year = visitDate.getFullYear();
        const month = visitDate.getMonth();
        const key = `${year}-${String(month + 1).padStart(2, "0")}`;

        if (!visitsByMonth.has(key)) {
          visitsByMonth.set(key, {
            month: MONTH_NAMES[month],
            year,
            inPerson: 0,
            virtual: 0,
          });
        }

        const mode = normalizeText(visit.Mode);
        const monthData = visitsByMonth.get(key);

        if (mode === "personal" || mode === "in-person") {
          monthData.inPerson += 1;
        } else if (mode === "virtual") {
          monthData.virtual += 1;
        }
      });

      const monthlyVisits = Array.from(visitsByMonth.values()).sort(
        (a, b) =>
          a.year - b.year ||
          MONTH_NAMES.indexOf(a.month) - MONTH_NAMES.indexOf(b.month),
      );

      const customerHoursMap = new Map();

      employeeCheckIns.forEach((visit) => {
        const customer = String(visit.CustomerName || "").trim();

        if (!customer) return;

        const customerKey = normalizeText(customer);
        const durationMinutes = getDurationMinutes(visit.TimeSpentOnSite);

        if (!customerHoursMap.has(customerKey)) {
          customerHoursMap.set(customerKey, {
            customerName: customer,
            totalMinutes: 0,
          });
        }

        customerHoursMap.get(customerKey).totalMinutes += durationMinutes;
      });

      const top10CustomersByVisitHours = Array.from(customerHoursMap.values())
        .map((customer) => ({
          customerName: customer.customerName,
          totalHours: Number((customer.totalMinutes / 60).toFixed(2)),
          totalMinutes: Number(customer.totalMinutes.toFixed(2)),
        }))
        .sort((a, b) => b.totalMinutes - a.totalMinutes)
        .slice(0, 10);

      const leadsLogged = employeePCL.filter((record) =>
        /(^|[,;]\s*)lead(\s*[,;]|$)/i.test(
          String(record.OpportunityStages || "").trim(),
        ),
      ).length;

      const visitedCustomers = new Set(
        employeeCheckIns
          .map((visit) => normalizeText(visit.CustomerName))
          .filter(Boolean),
      );

      const accountsVisited = visitedCustomers.size;

      const getDistinctQuotationCount = (records) =>
        new Set(
          records
            .map((record) => String(record.QuotationNo || "").trim())
            .filter(Boolean),
        ).size;

      const quotationsRaised = getDistinctQuotationCount(employeeCommercials);

      const quotationsApproved = getDistinctQuotationCount(
        employeeCommercials.filter(
          (record) => normalizeText(record.Status) === "approved",
        ),
      );

      const quotationsClinched = getDistinctQuotationCount(
        employeeCommercials.filter(
          (record) => normalizeText(record.Status) === "clinched",
        ),
      );

      const getRevenueForMonths = (startMonth, endMonth, year) => {
        let total = 0;

        monthlyRevenueMap.forEach((revenue, key) => {
          const [recordYear, recordMonth] = key.split("-").map(Number);

          if (
            recordYear === year &&
            recordMonth >= startMonth &&
            recordMonth <= endMonth
          ) {
            total += revenue;
          }
        });

        return total;
      };

      const businessWonAprOct = getRevenueForMonths(4, 10, 2026);

      const monthlyTarget = toNumber(employee.MonthlyTargetValue);
      const annualTarget = toNumber(employee.AnnualTarget);

      const monthlyHeadcountTarget = toNumber(employee.HeadcountTarget);
      const quarterlyHeadcountTarget = monthlyHeadcountTarget * 3;
      const annualHeadcountTarget = monthlyHeadcountTarget * 12;

      const aprOctTarget = monthlyTarget * 7;

      const approvedRecords = employeeCommercials.filter(
        (record) => normalizeText(record.Status) === "approved",
      );

      const approvedQuotationValue = approvedRecords.reduce(
        (total, record) => total + toNumber(record.TotalMonthlyRevenue),
        0,
      );

      const approvedQuotationCount = getDistinctQuotationCount(approvedRecords);

      const clinchedQuotationValue = clinchedRecords.reduce(
        (total, record) => total + toNumber(record.TotalMonthlyRevenue),
        0,
      );

      const totalQuotationValue = employeeCommercials.reduce(
        (total, record) => total + toNumber(record.TotalMonthlyRevenue),
        0,
      );

      const visitsJunOct = employeeCheckIns.filter((visit) => {
        if (!visit.VisitDate) return false;

        const date = new Date(visit.VisitDate);

        return (
          !Number.isNaN(date.getTime()) &&
          date.getFullYear() === 2026 &&
          date.getMonth() >= 5 &&
          date.getMonth() <= 9
        );
      });

      const visitAccountsJunOct = new Set(
        visitsJunOct
          .map((visit) => normalizeText(visit.CustomerName))
          .filter(Boolean),
      ).size;

      const monthlyVisitHours = visitsJunOct.reduce(
        (total, visit) =>
          total + getDurationMinutes(visit.TimeSpentOnSite) / 60,
        0,
      );

      const visitsByMonthForTarget = new Map();

      clinchedRecords.forEach((record) => {
        const date = getClinchedDate(record);

        if (!date || date.getFullYear() !== 2026) return;

        const month = date.getMonth() + 1;

        if (month < 4 || month > 10) return;

        const key = `${date.getFullYear()}-${String(month).padStart(2, "0")}`;

        visitsByMonthForTarget.set(
          key,
          (visitsByMonthForTarget.get(key) || 0) +
            toNumber(record.TotalMonthlyRevenue),
        );
      });

      let monthsOnTarget = 0;

      for (let month = 4; month <= 10; month += 1) {
        const key = `2026-${String(month).padStart(2, "0")}`;

        if (
          (visitsByMonthForTarget.get(key) || 0) >= monthlyTarget &&
          monthlyTarget > 0
        ) {
          monthsOnTarget += 1;
        }
      }

      const neededPerMonth = Math.max(annualTarget - businessWonAprOct, 0) / 5;

      return {
        // employee: {
        //   employeeRegNo: employee.EmployeeRegNo,
        //   employeeName: employee.EmployeeName,
        //   salesManager: employee.SalesManager,
        //   designation: employee.Designation,
        //   region: employee.Region,
        //   branch: employee.Branch,
        //   deploymentLocation: employee.Branch,
        //   doj: employee.DOJ,
        //   tenure: employee.Tenure,
        //   workingStatus: employee.WorkingStatus,
        //   monthlyTarget,
        //   quarterlyTarget: toNumber(employee.QuarterlyTarget),
        //   annualTarget,
        //   ulmPercentage: employee.ULM_Percentage,
        //   vertical: employee.Vertical,
        // },
        employee: {
          employeeRegNo: employee.EmployeeRegNo,
          employeeName: employee.EmployeeName,
          salesManager: employee.SalesManager,
          designation: employee.Designation,
          region: employee.Region,
          branch: employee.Branch,
          deploymentLocation: employee.DeploymentLocation,
          doj: employee.DOJ,
          tenure: employee.Tenure,
          workingStatus: employee.WorkingStatus,
          monthlyTarget,
          quarterlyTarget: toNumber(employee.QuarterlyTarget),
          annualTarget,
          monthlyHeadcountTarget,
          quarterlyHeadcountTarget,
          annualHeadcountTarget,
          ulmPercentage:
            employee.ULM_Percentage == null
              ? null
              : toNumber(employee.ULM_Percentage),
          vertical: employee.Vertical,
        },

        kpis: {
          businessWonAprOct,
          targetAchievementAprOct:
            aprOctTarget > 0
              ? Number(((businessWonAprOct / aprOctTarget) * 100).toFixed(2))
              : 0,
          neededPerMonthNovMar: neededPerMonth,
          approvedQuotationValue,
          approvedQuotationCount,
          clinchedQuotationCount: quotationsClinched,
          totalQuotationCount: quotationsRaised,
          clinchedQuotationValue,
          totalQuotationValue,
          visitsJunOct: visitsJunOct.length,
          uniqueAccountsVisitedJunOct: visitAccountsJunOct,
          totalVisitHoursJunOct: Number(monthlyVisitHours.toFixed(2)),
          monthsOnTargetAprOct: monthsOnTarget,
        },

        charts: {
          monthlyVisits,
          top10CustomersByVisitHours,
          businessWonByClient,
          leadToWinFunnel: {
            leadsLogged,
            accountsVisited,
            quotationsRaised,
            quotationsApproved,
            quotationsClinched,
          },
        },
      };
    });

    const fromDate = parseDateInput(req.query.fromDate);
    const toDate = parseDateInput(req.query.toDate);

    if (
      fromDate === undefined ||
      toDate === undefined ||
      ((req.query.fromDate || req.query.toDate) && (!fromDate || !toDate)) ||
      (fromDate && toDate && fromDate > toDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid From Date and To Date.",
      });
    }

    let selectedDateMonthKeys = null;

    if (fromDate && toDate) {
      selectedDateMonthKeys = new Set();

      const currentMonth = new Date(
        fromDate.getFullYear(),
        fromDate.getMonth(),
        1,
      );

      const lastMonth = new Date(toDate.getFullYear(), toDate.getMonth(), 1);

      while (currentMonth <= lastMonth) {
        const year = currentMonth.getFullYear();
        const month = currentMonth.getMonth() + 1;

        selectedDateMonthKeys.add(`${year}-${String(month).padStart(2, "0")}`);

        currentMonth.setMonth(currentMonth.getMonth() + 1);
      }
    }

    const financialYearStart = getFinancialYear(
      req.query.financialYear || req.query.fy,
    );

    let selectedQuarter = String(req.query.quarter || "ALL").toUpperCase();

    if (!["ALL", "Q1", "Q2", "Q3", "Q4"].includes(selectedQuarter)) {
      selectedQuarter = "ALL";
    }

    const selectedMonths = getQuarterMonths(selectedQuarter);

    // const orderedMonths = selectedMonths.sort((a, b) => {
    //   const order = (month) => (month >= 4 ? month - 4 : month + 8);
    //   return order(a) - order(b);
    // });
    const orderedMonths = selectedMonths
      .filter((month) => {
        if (!selectedDateMonthKeys) return true;

        const year = getPeriodYear(month, financialYearStart);
        const key = `${year}-${String(month).padStart(2, "0")}`;

        return selectedDateMonthKeys.has(key);
      })
      .sort((a, b) => {
        const order = (month) => (month >= 4 ? month - 4 : month + 8);
        return order(a) - order(b);
      });

    // const selectedBD = String(
    //   req.query.bd || req.query.bdRegNo || "ALL",
    // ).trim();

    // const selectedEmployees =
    //   !selectedBD || selectedBD.toUpperCase() === "ALL"
    //     ? employees
    //     : employees.filter(
    //         (employee) =>
    //           normalizeText(employee.EmployeeRegNo) ===
    //           normalizeText(selectedBD),
    //       );

    const selectedRegion = String(req.query.region || "ALL").trim();

    const normalizedSelectedRegion =
      !selectedRegion || selectedRegion.toUpperCase() === "ALL"
        ? "ALL"
        : selectedRegion;

    const availableRegions = [
      ...new Map(
        employees
          .filter((employee) => String(employee.Region || "").trim())
          .map((employee) => {
            const regionName = String(employee.Region).trim();

            return [normalizeText(regionName), regionName];
          }),
      ).values(),
    ].sort((a, b) => a.localeCompare(b));

    const regionEmployees =
      normalizedSelectedRegion === "ALL"
        ? employees
        : employees.filter(
            (employee) =>
              normalizeText(employee.Region) ===
              normalizeText(normalizedSelectedRegion),
          );

    const selectedBD = String(
      req.query.bd || req.query.bdRegNo || "ALL",
    ).trim();

    const selectedEmployees =
      !selectedBD || selectedBD.toUpperCase() === "ALL"
        ? regionEmployees
        : regionEmployees.filter(
            (employee) =>
              normalizeText(employee.EmployeeRegNo) ===
              normalizeText(selectedBD),
          );

    const quarterlyRevenueByEmployee = new Map();
    const globalQuarterRevenue = {
      Q1: 0,
      Q2: 0,
      Q3: 0,
      Q4: 0,
    };

    commercials.forEach((record) => {
      if (normalizeText(record.Status) !== "clinched") return;

      const date = getClinchedDate(record);
      if (!date) return;

      const month = date.getMonth() + 1;
      const year = date.getFullYear();

      if (!isWithinSelectedDateMonths(year, month, selectedDateMonthKeys)) {
        return;
      }

      if (year !== getPeriodYear(month, financialYearStart)) return;

      const financialMonth = month >= 4 ? month - 3 : month + 9;
      const quarterNumber = Math.ceil(financialMonth / 3);
      const quarterName = `Q${quarterNumber}`;

      const regNo = normalizeText(record.EmployeeRegNo);
      const revenue = toNumber(record.TotalMonthlyRevenue);

      const key = `${regNo}_${quarterName}`;

      quarterlyRevenueByEmployee.set(
        key,
        (quarterlyRevenueByEmployee.get(key) || 0) + revenue,
      );

      globalQuarterRevenue[quarterName] += revenue;
    });

    const latestAvailableQuarter =
      ["Q4", "Q3", "Q2", "Q1"].find(
        (quarter) => globalQuarterRevenue[quarter] > 0,
      ) || null;

    // const monthlyTeamRevenue = orderedMonths.map((month) => {
    //   const year = getPeriodYear(month, financialYearStart);

    //   return {
    //     month: MONTH_NAMES[month - 1],
    //     monthNumber: month,
    //     year,
    //     revenue: 0,
    //   };
    // });

    const monthlyTeamRevenue = orderedMonths.map((month) => {
      const year = getPeriodYear(month, financialYearStart);

      return {
        month: MONTH_NAMES[month - 1],
        monthNumber: month,
        year,
        revenue: 0,
        target: 0,
      };
    });

    const watchlist = [];
    const effortVsResult = [];
    const scorecardGraph = [];

    const monthlyActivityTrend = orderedMonths.map((month) => ({
      month: MONTH_NAMES[month - 1],
      monthNumber: month,
      year: getPeriodYear(month, financialYearStart),
      visits: 0,
      leads: 0,
      quotations: 0,
    }));

    const approvalStatusTotals = Object.fromEntries(
      APPROVAL_STATUSES.map((status) => [status, 0]),
    );

    const approvalStatusByBD = [];

    let totalVisits = 0;
    let totalVisitMinutes = 0;
    let totalBusiness = 0;
    let totalApprovedQuotations = 0;
    let totalRaisedQuotations = 0;
    let totalClinchedQuotations = 0;

    let goodBDMonths = 0;
    let badBDMonths = 0;
    let unconfiguredTargetBDMonths = 0;

    const leadsByIndustryMap = new Map();
    const hoursByAccountMap = new Map();

    selectedEmployees.forEach((employee) => {
      const regNo = normalizeText(employee.EmployeeRegNo);

      const employeeCommercials = commercials.filter(
        (record) => normalizeText(record.EmployeeRegNo) === regNo,
      );

      const employeeCheckIns = checkIns.filter(
        (record) => normalizeText(record.RegNo) === regNo,
      );

      const employeePCL = pclRecords.filter(
        (record) => normalizeText(record.RegNo) === regNo,
      );

      employeePCL.forEach((record) => {
        if (!record.CreatedDate) return;

        const createdDate = new Date(record.CreatedDate);

        if (Number.isNaN(createdDate.getTime())) return;

        if (!isWithinExactDateRange(record.CreatedDate, fromDate, toDate)) {
          return;
        }

        const year = createdDate.getFullYear();
        const month = createdDate.getMonth() + 1;

        if (
          !isWithinSelectedPeriod(
            year,
            month,
            financialYearStart,
            selectedMonths,
            selectedDateMonthKeys,
          )
        ) {
          return;
        }

        const opportunityStage = String(record.OpportunityStages || "").trim();

        if (!/(^|[,;]\s*)lead(\s*[,;]|$)/i.test(opportunityStage)) {
          return;
        }

        const industry =
          String(record.IndustryName || "").trim() || "Unspecified";

        const industryKey = normalizeText(industry);

        if (!leadsByIndustryMap.has(industryKey)) {
          leadsByIndustryMap.set(industryKey, {
            industry,
            allLeads: 0,
            leadsWithQuoteValues: 0,
          });
        }

        const industryData = leadsByIndustryMap.get(industryKey);

        industryData.allLeads += 1;

        if (toNumber(record.TotalQuotationStages) > 0) {
          industryData.leadsWithQuoteValues += 1;
        }
      });

      const periodCommercials = employeeCommercials.filter((record) => {
        const period = getCommercialMonthYear(
          record,
          "CreatedMonth",
          "CreatedYear",
        );

        return (
          period &&
          isWithinSelectedPeriod(
            period.year,
            period.month,
            financialYearStart,
            selectedMonths,
            selectedDateMonthKeys,
          )
        );
      });

      const clinchedPeriodRecords = employeeCommercials.filter((record) => {
        if (normalizeText(record.Status) !== "clinched") return false;

        const date = getClinchedDate(record);
        if (!date) return false;

        return isWithinSelectedPeriod(
          date.getFullYear(),
          date.getMonth() + 1,
          financialYearStart,
          selectedMonths,
          selectedDateMonthKeys,
        );
      });

      // const periodVisits = employeeCheckIns.filter((visit) => {
      //   const period = getVisitMonthYear(visit.VisitDate);

      //   return (
      //     period &&
      //     isWithinSelectedPeriod(
      //       period.year,
      //       period.month,
      //       financialYearStart,
      //       selectedMonths,
      //       selectedDateMonthKeys,
      //     )
      //   );
      // });
      const periodVisits = employeeCheckIns.filter((visit) => {
        return (
          isWithinExactDateRange(visit.VisitDate, fromDate, toDate) &&
          (() => {
            const period = getVisitMonthYear(visit.VisitDate);

            return (
              period &&
              isWithinSelectedPeriod(
                period.year,
                period.month,
                financialYearStart,
                selectedMonths,
                selectedDateMonthKeys,
              )
            );
          })()
        );
      });

      periodVisits.forEach((visit) => {
        const customerName = String(visit.CustomerName || "").trim();

        if (!customerName) return;

        const customerKey = normalizeText(customerName);
        const durationMinutes = getDurationMinutes(visit.TimeSpentOnSite);

        if (!hoursByAccountMap.has(customerKey)) {
          hoursByAccountMap.set(customerKey, {
            customerName,
            totalMinutes: 0,
            totalVisits: 0,
          });
        }

        const accountData = hoursByAccountMap.get(customerKey);

        accountData.totalMinutes += durationMinutes;
        accountData.totalVisits += 1;
      });

      periodVisits.forEach((visit) => {
        const period = getVisitMonthYear(visit.VisitDate);

        if (!period) return;

        const monthData = monthlyActivityTrend.find(
          (item) =>
            item.monthNumber === period.month && item.year === period.year,
        );

        if (monthData) {
          monthData.visits += 1;
        }
      });

      employeePCL.forEach((record) => {
        if (!record.CreatedDate) return;

        const createdDate = new Date(record.CreatedDate);

        if (Number.isNaN(createdDate.getTime())) return;

        if (!isWithinExactDateRange(record.CreatedDate, fromDate, toDate)) {
          return;
        }

        const year = createdDate.getFullYear();
        const month = createdDate.getMonth() + 1;

        if (
          !isWithinSelectedPeriod(
            year,
            month,
            financialYearStart,
            selectedMonths,
            selectedDateMonthKeys,
          )
        ) {
          return;
        }

        const monthData = monthlyActivityTrend.find(
          (item) => item.monthNumber === month && item.year === year,
        );

        if (!monthData) return;

        const opportunityStage = String(record.OpportunityStages || "").trim();

        if (/(^|[,;]\s*)lead(\s*[,;]|$)/i.test(opportunityStage)) {
          monthData.leads += 1;
        }

        const quotationStage = String(record.QuotationStages || "").trim();

        if (quotationStage !== "") {
          monthData.quotations += 1;
        }
      });

      const visitMinutes = periodVisits.reduce(
        (total, visit) => total + getDurationMinutes(visit.TimeSpentOnSite),
        0,
      );

      const visitHours = visitMinutes / 60;

      const businessWon = clinchedPeriodRecords.reduce(
        (total, record) => total + toNumber(record.TotalMonthlyRevenue),
        0,
      );

      // Revenue target for the selected dashboard period
      // const monthlyTarget = toNumber(employee.MonthlyTargetValue);

      // const periodTarget = monthlyTarget * orderedMonths.length;

      // const revenueAchievementPercentage =
      //   periodTarget > 0 ? roundToTwo((businessWon / periodTarget) * 100) : 0;

      // Revenue target based on selected dashboard filters
      const monthlyTarget = toNumber(employee.MonthlyTargetValue);
      const quarterlyTarget = toNumber(employee.QuarterlyTarget);
      const annualTarget = toNumber(employee.AnnualTarget);

      let periodTarget = 0;

      if (fromDate && toDate) {
        periodTarget = monthlyTarget * orderedMonths.length;
      } else if (selectedQuarter !== "ALL") {
        periodTarget = quarterlyTarget;
      } else {
        periodTarget = annualTarget;
      }

      const revenueAchievementPercentage =
        periodTarget > 0
          ? roundToTwo((businessWon / periodTarget) * 100)
          : null;

      const score = revenueAchievementPercentage;

      const newPCLCount = employeePCL.filter((record) => {
        if (!record.CreatedDate) return false;

        const createdDate = new Date(record.CreatedDate);

        if (Number.isNaN(createdDate.getTime())) return false;

        const year = createdDate.getFullYear();
        const month = createdDate.getMonth() + 1;

        return (
          isWithinExactDateRange(record.CreatedDate, fromDate, toDate) &&
          isWithinSelectedPeriod(
            year,
            month,
            financialYearStart,
            selectedMonths,
            selectedDateMonthKeys,
          )
        );
      }).length;

      const quotationsGenerated = getDistinctQuotationCount(periodCommercials);

      const approvedRecords = periodCommercials.filter(
        (record) => normalizeText(record.Status) === "approved",
      );

      const raisedQuotationCount = getDistinctQuotationCount(periodCommercials);

      const approvedQuotationCount = getDistinctQuotationCount(approvedRecords);

      const clinchedQuotationCount = getDistinctQuotationCount(
        clinchedPeriodRecords,
      );

      const wins = new Set(
        clinchedPeriodRecords
          .map((record) => normalizeText(record.Customer))
          .filter(Boolean),
      ).size;

      const lost = 0;

      const conversionPercentage =
        raisedQuotationCount > 0
          ? roundToTwo((clinchedQuotationCount / raisedQuotationCount) * 100)
          : 0;

      const employeeStatusCounts = Object.fromEntries(
        APPROVAL_STATUSES.map((status) => [status, 0]),
      );

      periodCommercials.forEach((record) => {
        const status = String(record.Status || "").trim();

        const matchingStatus = APPROVAL_STATUSES.find(
          (item) => normalizeText(item) === normalizeText(status),
        );

        if (matchingStatus) {
          employeeStatusCounts[matchingStatus] += 1;
          approvalStatusTotals[matchingStatus] += 1;
        }
      });

      approvalStatusByBD.push({
        employeeRegNo: employee.EmployeeRegNo,
        employeeName: employee.EmployeeName,
        statuses: employeeStatusCounts,
      });

      const employeeMonthlyRevenue = {};

      orderedMonths.forEach((month) => {
        const year = getPeriodYear(month, financialYearStart);
        const key = `${year}-${String(month).padStart(2, "0")}`;

        employeeMonthlyRevenue[key] = 0;
      });

      clinchedPeriodRecords.forEach((record) => {
        const date = getClinchedDate(record);
        if (!date) return;

        const month = date.getMonth() + 1;
        const year = date.getFullYear();
        const key = `${year}-${String(month).padStart(2, "0")}`;

        employeeMonthlyRevenue[key] =
          (employeeMonthlyRevenue[key] || 0) +
          toNumber(record.TotalMonthlyRevenue);
      });

      // ==========================================
      // MONTHLY HEADCOUNT TARGET / ACHIEVEMENT
      // / SHORTFALL CALCULATION
      // ==========================================

      const monthlyHeadcountTarget = toNumber(employee.HeadcountTarget);

      // Build revenue map for the complete financial year.
      // This ensures previous months are considered even
      // when the user selects only Q2, Q3 or Q4.

      const headcountRevenueMap = new Map();

      employeeCommercials.forEach((record) => {
        if (normalizeText(record.Status) !== "clinched") return;

        const date = getClinchedDate(record);

        if (!date) return;

        const month = date.getMonth() + 1;
        const year = date.getFullYear();

        if (year !== getPeriodYear(month, financialYearStart)) return;

        const key = `${year}-${String(month).padStart(2, "0")}`;

        headcountRevenueMap.set(
          key,
          (headcountRevenueMap.get(key) || 0) +
            toNumber(record.TotalMonthlyRevenue),
        );
      });

      const selectedHeadcountMonthKeys = new Set(
        orderedMonths.map((month) => {
          const year = getPeriodYear(month, financialYearStart);

          return `${year}-${String(month).padStart(2, "0")}`;
        }),
      );

      const monthlyHeadcountPerformance = [];

      let previousHCShortfall = 0;

      // Process the complete financial year in order,
      // so carry-forward works across quarter boundaries.

      const financialYearMonths = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3];

      financialYearMonths.forEach((month) => {
        const year = getPeriodYear(month, financialYearStart);
        const key = `${year}-${String(month).padStart(2, "0")}`;

        const monthlyRevenue = headcountRevenueMap.get(key) || 0;

        // HC achievement based on revenue achievement
        const headcountAchievement =
          monthlyTarget > 0
            ? Math.round(
                (monthlyRevenue / monthlyTarget) * monthlyHeadcountTarget,
              )
            : 0;

        // Carry forward the previous month's signed shortfall
        const headcountTarget = Math.max(
          0,
          monthlyHeadcountTarget - previousHCShortfall,
        );

        const headcountShortfall = headcountAchievement - headcountTarget;

        // Return only months selected in the dashboard filters
        if (selectedHeadcountMonthKeys.has(key)) {
          monthlyHeadcountPerformance.push({
            month: MONTH_NAMES[month - 1],
            monthNumber: month,
            year,
            revenue: roundToTwo(monthlyRevenue),
            target: headcountTarget,
            achievement: headcountAchievement,
            shortfall: headcountShortfall,
          });
        }

        // Preserve signed shortfall for the next month.
        previousHCShortfall = headcountShortfall;
      });

      const totalHeadcountTarget = monthlyHeadcountPerformance.reduce(
        (total, item) => total + item.target,
        0,
      );

      const totalHeadcountAchievement = monthlyHeadcountPerformance.reduce(
        (total, item) => total + item.achievement,
        0,
      );

      const totalHeadcountShortfall =
        totalHeadcountAchievement - totalHeadcountTarget;

      const baseHeadcountTarget = monthlyHeadcountTarget * orderedMonths.length;

      orderedMonths.forEach((month) => {
        const year = getPeriodYear(month, financialYearStart);
        const key = `${year}-${String(month).padStart(2, "0")}`;

        const monthData = monthlyTeamRevenue.find(
          (item) => item.monthNumber === month,
        );

        if (monthData) {
          monthData.revenue += employeeMonthlyRevenue[key] || 0;
        }
      });

      orderedMonths.forEach((month) => {
        const monthData = monthlyTeamRevenue.find(
          (item) => item.monthNumber === month,
        );

        if (monthData) {
          monthData.target += monthlyTarget;
        }
      });
      const dealsWon = new Set(
        clinchedPeriodRecords
          .map((record) => String(record.QuotationNo || "").trim())
          .filter(Boolean),
      ).size;

      scorecardGraph.push({
        employeeRegNo: employee.EmployeeRegNo,
        employeeName: employee.EmployeeName,
        target: monthlyTarget * orderedMonths.length,
        visits: periodVisits.length,
        deals: dealsWon,
      });

      orderedMonths.forEach((month) => {
        const year = getPeriodYear(month, financialYearStart);
        const key = `${year}-${String(month).padStart(2, "0")}`;
        const monthlyRevenue = employeeMonthlyRevenue[key] || 0;

        if (monthlyTarget <= 0) {
          unconfiguredTargetBDMonths += 1;
          return;
        }

        if (monthlyRevenue >= monthlyTarget) {
          goodBDMonths += 1;
        } else {
          badBDMonths += 1;
        }
      });

      const businessInLakhs = businessWon / 100000;

      const comparisonQuarter =
        selectedQuarter === "ALL" ? latestAvailableQuarter : selectedQuarter;

      let qoq = null;
      let trendDirection = "na";
      let signal = "N/A";

      if (comparisonQuarter && comparisonQuarter !== "Q1") {
        const currentQuarterNumber = Number(comparisonQuarter.replace("Q", ""));

        const previousQuarter = `Q${currentQuarterNumber - 1}`;

        const employeeKey = normalizeText(employee.EmployeeRegNo);

        const currentRevenue =
          quarterlyRevenueByEmployee.get(
            `${employeeKey}_${comparisonQuarter}`,
          ) || 0;

        const previousRevenue =
          quarterlyRevenueByEmployee.get(`${employeeKey}_${previousQuarter}`) ||
          0;

        if (previousRevenue > 0) {
          qoq = roundToTwo(
            ((currentRevenue - previousRevenue) / previousRevenue) * 100,
          );

          if (qoq > 0) {
            trendDirection = "up";
          } else if (qoq < 0) {
            trendDirection = "down";
          } else {
            trendDirection = "stable";
          }

          signal = qoq >= 10 ? "Strong" : "Weak";
        }
      }

      // watchlist.push({
      //   employeeRegNo: employee.EmployeeRegNo,
      //   employeeName: employee.EmployeeName,
      //   visits: periodVisits.length,
      //   hours: roundToTwo(visitHours),
      //   hoursPerVisit:
      //     periodVisits.length > 0
      //       ? roundToTwo(visitHours / periodVisits.length)
      //       : 0,
      //   business: roundToTwo(businessInLakhs),
      //   approved: approvedQuotationCount,
      //   totalQuotations: raisedQuotationCount,
      //   clinchedQuotations: clinchedQuotationCount,
      //   conversionPercentage,
      //   qoq,
      //   trendDirection,
      //   trend: orderedMonths.map((month) => {
      //     const year = getPeriodYear(month, financialYearStart);
      //     const key = `${year}-${String(month).padStart(2, "0")}`;

      //     return {
      //       month: MONTH_NAMES[month - 1],
      //       revenue: roundToTwo((employeeMonthlyRevenue[key] || 0) / 100000),
      //     };
      //   }),
      //   signal,
      // });

      watchlist.push({
        employeeRegNo: employee.EmployeeRegNo,
        employeeName: employee.EmployeeName,

        visits: periodVisits.length,
        hours: roundToTwo(visitHours),

        ulmPercentage:
          employee.ULM_Percentage === null ||
          employee.ULM_Percentage === undefined
            ? null
            : toNumber(employee.ULM_Percentage),

        revenue: roundToTwo(businessWon),
        target: roundToTwo(periodTarget),
        revenueAchievementPercentage,
        score,

        monthlyHeadcountTarget,
        baseHeadcountTarget,
        headcountTarget: totalHeadcountTarget,
        headcountAchievement: totalHeadcountAchievement,
        headcountShortfall: totalHeadcountShortfall,
        headcountPerformance: monthlyHeadcountPerformance,
        newPCLs: newPCLCount,
        quotations: quotationsGenerated,

        wins,
        clinched: clinchedQuotationCount,
        lost,

        hoursPerVisit:
          periodVisits.length > 0
            ? roundToTwo(visitHours / periodVisits.length)
            : 0,

        business: roundToTwo(businessInLakhs),
        approved: approvedQuotationCount,
        totalQuotations: raisedQuotationCount,
        clinchedQuotations: clinchedQuotationCount,
        conversionPercentage,

        qoq,
        trendDirection,

        trend: orderedMonths.map((month) => {
          const year = getPeriodYear(month, financialYearStart);
          const key = `${year}-${String(month).padStart(2, "0")}`;

          return {
            month: MONTH_NAMES[month - 1],
            revenue: roundToTwo((employeeMonthlyRevenue[key] || 0) / 100000),
          };
        }),

        signal,
      });

      effortVsResult.push({
        employeeRegNo: employee.EmployeeRegNo,
        employeeName: employee.EmployeeName,
        hours: roundToTwo(visitHours),
        business: roundToTwo(businessInLakhs),
      });

      totalVisits += periodVisits.length;
      totalVisitMinutes += visitMinutes;
      totalBusiness += businessWon;
      totalApprovedQuotations += approvedQuotationCount;
      totalRaisedQuotations += raisedQuotationCount;
      totalClinchedQuotations += clinchedQuotationCount;
    });

    watchlist.sort((a, b) => b.business - a.business);

    const selectedRegNos = new Set(
      selectedEmployees.map((employee) =>
        normalizeText(employee.EmployeeRegNo),
      ),
    );

    const funnelLeads = pclRecords.filter((record) => {
      if (!selectedRegNos.has(normalizeText(record.RegNo))) return false;

      if (!record.CreatedDate) return false;

      const date = new Date(record.CreatedDate);

      if (Number.isNaN(date.getTime())) return false;

      const opportunityStage = String(record.OpportunityStages || "").trim();

      return (
        isWithinExactDateRange(record.CreatedDate, fromDate, toDate) &&
        isWithinSelectedPeriod(
          date.getFullYear(),
          date.getMonth() + 1,
          financialYearStart,
          selectedMonths,
          selectedDateMonthKeys,
        ) &&
        /(^|[,;]\s*)lead(\s*[,;]|$)/i.test(opportunityStage)
      );
    });

    // const funnelVisits = checkIns.filter((visit) => {
    //   if (!selectedRegNos.has(normalizeText(visit.RegNo))) return false;

    //   const period = getVisitMonthYear(visit.VisitDate);

    //   return (
    //     period &&
    //     isWithinSelectedPeriod(
    //       period.year,
    //       period.month,
    //       financialYearStart,
    //       selectedMonths,
    //       selectedDateMonthKeys,
    //     )
    //   );
    // });

    const funnelVisits = checkIns.filter((visit) => {
      if (!selectedRegNos.has(normalizeText(visit.RegNo))) return false;

      const period = getVisitMonthYear(visit.VisitDate);

      return (
        period &&
        isWithinExactDateRange(visit.VisitDate, fromDate, toDate) &&
        isWithinSelectedPeriod(
          period.year,
          period.month,
          financialYearStart,
          selectedMonths,
          selectedDateMonthKeys,
        )
      );
    });

    const funnelAccountsVisited = new Set(
      funnelVisits
        .map((visit) => normalizeText(visit.CustomerName))
        .filter(Boolean),
    );

    const funnelCommercials = commercials.filter((record) => {
      if (!selectedRegNos.has(normalizeText(record.EmployeeRegNo))) {
        return false;
      }

      const period = getCommercialMonthYear(
        record,
        "CreatedMonth",
        "CreatedYear",
      );

      return (
        period &&
        isWithinSelectedPeriod(
          period.year,
          period.month,
          financialYearStart,
          selectedMonths,
          selectedDateMonthKeys,
        )
      );
    });

    const funnelClinchedRecords = commercials.filter((record) => {
      if (
        !selectedRegNos.has(normalizeText(record.EmployeeRegNo)) ||
        normalizeText(record.Status) !== "clinched"
      ) {
        return false;
      }

      const date = getClinchedDate(record);

      return (
        date &&
        isWithinSelectedPeriod(
          date.getFullYear(),
          date.getMonth() + 1,
          financialYearStart,
          selectedMonths,
          selectedDateMonthKeys,
        )
      );
    });

    const leadToWinFunnel = {
      leadsLogged: funnelLeads.length,
      accountsVisited: funnelAccountsVisited.size,
      quotationsRaised: getDistinctQuotationCount(funnelCommercials),
      quotationsApproved: getDistinctQuotationCount(
        funnelCommercials.filter(
          (record) => normalizeText(record.Status) === "approved",
        ),
      ),
      quotationsClinched: getDistinctQuotationCount(funnelClinchedRecords),
    };

    // const monthlyBusinessTrend = monthlyTeamRevenue.map(
    //   (item, index, array) => {
    //     const movingAverage =
    //       index >= 2
    //         ? (array[index].revenue +
    //             array[index - 1].revenue +
    //             array[index - 2].revenue) /
    //           3
    //         : null;

    //     return {
    //       ...item,
    //       revenue: roundToTwo(item.revenue / 100000),
    //       movingAverage:
    //         movingAverage === null ? null : roundToTwo(movingAverage / 100000),
    //     };
    //   },
    // );

    const monthlyBusinessTrend = monthlyTeamRevenue.map(
      (item, index, array) => {
        const movingAverage =
          index >= 2
            ? (array[index].revenue +
                array[index - 1].revenue +
                array[index - 2].revenue) /
              3
            : null;

        return {
          ...item,
          revenue: roundToTwo(item.revenue / 100000),
          monthlyTarget: roundToTwo(item.target / 100000),
          movingAverage:
            movingAverage === null ? null : roundToTwo(movingAverage / 100000),
        };
      },
    );

    const leadsByIndustry = Array.from(leadsByIndustryMap.values()).sort(
      (a, b) => b.allLeads - a.allLeads,
    );

    const hoursOnSiteByAccount = Array.from(hoursByAccountMap.values())
      .map((account) => ({
        customerName: account.customerName,

        totalHours: roundToTwo(account.totalMinutes / 60),

        totalVisits: account.totalVisits,

        averageHoursPerVisit:
          account.totalVisits > 0
            ? roundToTwo(account.totalMinutes / 60 / account.totalVisits)
            : 0,

        averageMinutesPerVisit:
          account.totalVisits > 0
            ? roundToTwo(account.totalMinutes / account.totalVisits)
            : 0,
      }))
      .sort((a, b) => b.totalHours - a.totalHours)
      .slice(0, 12);

    const totalHours = totalVisitMinutes / 60;

    // Client Deployment Report - Clinched Business Only

    // Client Deployment Report - Clinched Business Only
    const clientDeploymentReport = [];

    const selectedEmployeeMap = new Map(
      selectedEmployees.map((employee) => [
        normalizeText(employee.EmployeeRegNo),
        employee,
      ]),
    );

    const deploymentReportMap = new Map();

    commercials.forEach((commercial) => {
      const status = normalizeText(commercial.Status);

      if (!["clinched", "active"].includes(status)) {
        return;
      }

      const period = getCommercialMonthYear(
        commercial,
        "ClinchedMonth",
        "ClinchedYear",
      );

      if (!period) return;

      if (
        !isWithinSelectedPeriod(
          period.year,
          period.month,
          financialYearStart,
          selectedMonths,
          selectedDateMonthKeys,
        )
      ) {
        return;
      }

      const employee = selectedEmployeeMap.get(
        normalizeText(commercial.EmployeeRegNo),
      );

      if (!employee) return;

      const clientName = String(commercial.Customer || "").trim();

      if (!clientName) return;

      // Avoid duplicate rows for the same BD and client
      const uniqueKey = `${normalizeText(employee.EmployeeRegNo)}_${normalizeText(clientName)}`;

      if (deploymentReportMap.has(uniqueKey)) return;

      deploymentReportMap.set(uniqueKey, {
        dateOfDeployment: employee.DateOfDeployment || null,
        clientName,
        location: employee.DeploymentLocation || "",
        vertical: employee.Vertical || "",
        headcount: employee.HeadcountTarget ?? null,
        ulm: employee.ULM_Percentage ?? null,
      });
    });

    clientDeploymentReport.push(
      ...Array.from(deploymentReportMap.values()).map((item, index) => ({
        sNo: index + 1,
        ...item,
      })),
    );

    const managementDashboard = {
      // filters: {
      //   financialYear: `${financialYearStart}-${String(
      //     financialYearStart + 1,
      //   ).slice(-2)}`,
      //   financialYearStart,
      //   quarter: selectedQuarter,
      //   bd: selectedBD || "ALL",
      //   availableBDs: employees.map((employee) => ({
      //     employeeRegNo: employee.EmployeeRegNo,
      //     employeeName: employee.EmployeeName,
      //   })),
      // },

      filters: {
        financialYear: `${financialYearStart}-${String(
          financialYearStart + 1,
        ).slice(-2)}`,
        financialYearStart,
        quarter: selectedQuarter,
        region: normalizedSelectedRegion,
        bd: selectedBD || "ALL",

        availableRegions,

        availableBDs: regionEmployees.map((employee) => ({
          employeeRegNo: employee.EmployeeRegNo,
          employeeName: employee.EmployeeName,
        })),

        fromDate: req.query.fromDate || null,
        toDate: req.query.toDate || null,
      },

      kpis: {
        totalBDs: selectedEmployees.length,
        visits: totalVisits,
        hours: roundToTwo(totalHours),
        businessLakhs: roundToTwo(totalBusiness / 100000),
        approved: totalApprovedQuotations,
        conversionPercentage:
          totalRaisedQuotations > 0
            ? roundToTwo(
                (totalClinchedQuotations / totalRaisedQuotations) * 100,
              )
            : 0,
        bdIndex: null,
        idleHours: null,
      },

      watchlist,

      monthlyBusinessTrend,

      monthlyActivityTrend,

      leadToWinFunnel,

      hoursOnSiteByAccount,

      leadsByIndustry,

      effortVsResult,

      approvalStatus: {
        categories: APPROVAL_STATUSES,
        totals: approvalStatusTotals,
        byBD: approvalStatusByBD,
      },

      scorecard: {
        bdTarget: {
          good: goodBDMonths,
          bad: badBDMonths,
          withoutConfiguredTarget: unconfiguredTargetBDMonths,
          unit: "BD-months",
          rule: "Monthly clinched business compared with MonthlyTargetValue",
        },
        visits: {
          good: null,
          bad: null,
          rule: "Pending definition",
        },
        deals: {
          good: null,
          bad: null,
          rule: "Pending definition",
        },
      },
      scorecardGraph,
      clientDeploymentReport,
    };

    return res.status(200).json({
      success: true,
      message: "Dashboard data fetched successfully.",
      totalEmployees: dashboardData.length,
      data: dashboardData,
      dashboard: managementDashboard,
    });
  } catch (error) {
    console.error("Dashboard Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard data.",
      error: error.message,
    });
  }
};

module.exports = { getDashboardData };
