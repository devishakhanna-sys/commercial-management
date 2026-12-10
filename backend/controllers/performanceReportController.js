// const { sql } = require("../config/db");

// const MONTHS = [
//   "April",
//   "May",
//   "June",
//   "July",
//   "August",
//   "September",
//   "October",
//   "November",
//   "December",
//   "January",
//   "February",
//   "March",
// ];

// const PERIODS = {
//   Q1: { months: [0, 1, 2], targetType: "quarterly" },
//   Q2: { months: [3, 4, 5], targetType: "quarterly" },
//   Q3: { months: [6, 7, 8], targetType: "quarterly" },
//   Q4: { months: [9, 10, 11], targetType: "quarterly" },

//   H1: { months: [0, 1, 2, 3, 4, 5], targetType: "halfYear" },
//   H2: { months: [6, 7, 8, 9, 10, 11], targetType: "halfYear" },

//   FY: {
//     months: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
//     targetType: "annual",
//   },
// };

// const toNumber = (value) => {
//   const number = Number(value);
//   return Number.isFinite(number) ? number : 0;
// };

// const percentage = (achievement, target) => {
//   if (!target) return 0;

//   return Number(((achievement / target) * 100).toFixed(6));
// };

// const getPerformanceReport = async (req, res) => {
//   try {
//     const period = String(req.query.period || "Q1").toUpperCase();

//     const financialYear = String(req.query.financialYear || "2026-27").trim();

//     if (!PERIODS[period]) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid period. Use Q1, Q2, Q3, Q4, H1, H2 or FY.",
//       });
//     }

//     const fyMatch = financialYear.match(/^(\d{4})-(\d{2})$/);

//     if (!fyMatch) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid financial year. Use format 2026-27.",
//       });
//     }

//     const startYear = Number(fyMatch[1]);
//     const endYear = startYear + 1;

//     if (String(endYear).slice(-2) !== fyMatch[2]) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid financial year range.",
//       });
//     }

//     const pool = await sql.connect();

//     const employeeResult = await pool.request().query(`
//       SELECT
//         EmployeeRegNo,
//         EmployeeName,
//         SalesManager,
//         Region,
//         MonthlyTargetValue,
//         QuarterlyTarget,
//         AnnualTarget,
//         FormatTarget
//       FROM CommercialManagementDB.dbo.EmployeeMaster
//     `);

//       .request()
//       .input("startYear", sql.Int, startYear)
//       .input("endYear", sql.Int, endYear).query(`
//         SELECT
//           EmployeeRegNo,
//           ClinchedYear,
//           ClinchedMonth,
//           SUM(ISNULL(TotalMonthlyRevenue, 0)) AS MonthlyRevenue
//         FROM CommercialManagementDB.dbo.CommercialsData
//         WHERE
//           (
//             ClinchedYear = @startYear
//             AND ClinchedMonth BETWEEN 4 AND 12
//           )
//           OR
//           (
//             ClinchedYear = @endYear
//             AND ClinchedMonth BETWEEN 1 AND 3
//           )
//         GROUP BY
//           EmployeeRegNo,
//           ClinchedYear,
//           ClinchedMonth
//       `);

//     const revenueMap = new Map();

//     revenueResult.recordset.forEach((record) => {
//       const calendarMonth = Number(record.ClinchedMonth);
//       const calendarYear = Number(record.ClinchedYear);

//       let monthIndex;

//       if (calendarYear === startYear && calendarMonth >= 4) {
//         monthIndex = calendarMonth - 4;
//       } else if (calendarYear === endYear && calendarMonth <= 3) {
//         monthIndex = calendarMonth + 8;
//       } else {const revenueResult = await pool
//         return;
//       }

//       const employeeKey = String(record.EmployeeRegNo);

//       if (!revenueMap.has(employeeKey)) {
//         revenueMap.set(employeeKey, Array(12).fill(0));
//       }

//       revenueMap.get(employeeKey)[monthIndex] = toNumber(record.MonthlyRevenue);
//     });

//     const reportData = employeeResult.recordset.map((employee) => {
//       const employeeKey = String(employee.EmployeeRegNo);

//       const monthlyRevenue = revenueMap.get(employeeKey) || Array(12).fill(0);

//       const monthlyTarget = toNumber(employee.MonthlyTargetValue);
//       const annualTarget = toNumber(employee.AnnualTarget);

//       const quarterlyTarget =
//         toNumber(employee.QuarterlyTarget) ||
//         (annualTarget > 0 ? annualTarget / 4 : 0);

//       let previousShortfall = 0;

//       let cumulativeRevenue = 0;
//       let cumulativeTarget = 0;

//       const monthlyDetails = {};

//       MONTHS.forEach((monthName, index) => {
//         const target = monthlyTarget + previousShortfall;
//         const revenue = monthlyRevenue[index];

//         const shortfall = Math.max(target - revenue, 0);
//         const excess = Math.max(revenue - target, 0);

//         cumulativeRevenue += revenue;
//         cumulativeTarget += target;

//         monthlyDetails[`${monthName}Target`] = target;
//         monthlyDetails[`${monthName}Revenue`] = revenue;
//         monthlyDetails[`${monthName}Shortfall`] = shortfall;
//         monthlyDetails[`${monthName}Excess`] = excess;

//         monthlyDetails[`${monthName}AchievementPercent`] = percentage(
//           revenue,
//           target,
//         );

//         previousShortfall = shortfall;
//       });

//       const selectedPeriod = PERIODS[period];

//       const periodRevenue = selectedPeriod.months.reduce(
//         (total, index) => total + monthlyRevenue[index],
//         0,
//       );

//       let periodTarget = 0;

//       if (selectedPeriod.targetType === "quarterly") {
//         periodTarget = period === "Q1" ? quarterlyTarget : monthlyTarget * 3;
//       } else if (selectedPeriod.targetType === "halfYear") {
//         periodTarget = monthlyTarget * 6;
//       } else {
//         periodTarget = annualTarget;
//       }

//       const periodShortfall = Math.max(periodTarget - periodRevenue, 0);

//       const periodExcess = Math.max(periodRevenue - periodTarget, 0);

//       const periodAchievementPercent = percentage(periodRevenue, periodTarget);

//       const lastMonthIndex =
//         selectedPeriod.months[selectedPeriod.months.length - 1];

//       const lastMonthName = MONTHS[lastMonthIndex];

//       const cumulativePeriodRevenue = monthlyRevenue
//         .slice(0, lastMonthIndex + 1)
//         .reduce((total, value) => total + value, 0);

//       const achievementPercentTillDate =
//         period === "Q1"
//           ? percentage(monthlyRevenue[3], monthlyDetails.JulyTarget)
//           : percentage(
//               cumulativePeriodRevenue,
//               monthlyDetails[`${lastMonthName}Target`],
//             );

//       const result = {
//         EmployeeRegNo: employee.EmployeeRegNo,
//         EmployeeName: employee.EmployeeName,
//         SalesManager: employee.SalesManager,
//         Region: employee.Region,

//         MonthlyTarget: monthlyTarget,
//         QuarterlyTarget: quarterlyTarget,
//         AnnualTarget: annualTarget,

//         FormatTarget: toNumber(employee.FormatTarget),

//         ...monthlyDetails,

//         Period: period,
//         FinancialYear: financialYear,

//         PeriodTarget: periodTarget,
//         PeriodAchievement: periodRevenue,
//         PeriodShortfall: periodShortfall,
//         PeriodExcess: periodExcess,
//         PeriodAchievementPercent: periodAchievementPercent,

//         AchievementPercentTillDate: achievementPercentTillDate,

//         CumulativeRevenue: cumulativeRevenue,
//         CumulativeTarget: cumulativeTarget,
//       };

//       result[`${period}Target`] = periodTarget;
//       result[`${period}Achievement`] = periodRevenue;
//       result[`${period}Shortfall`] = periodShortfall;
//       result[`${period}Excess`] = periodExcess;
//       result[`${period}AchievementPercent`] = periodAchievementPercent;

//       const q1Revenue = monthlyRevenue
//         .slice(0, 3)
//         .reduce((total, value) => total + value, 0);

//       const q2Revenue = monthlyRevenue
//         .slice(3, 6)
//         .reduce((total, value) => total + value, 0);

//       const q3Revenue = monthlyRevenue
//         .slice(6, 9)
//         .reduce((total, value) => total + value, 0);

//       const q4Revenue = monthlyRevenue
//         .slice(9, 12)
//         .reduce((total, value) => total + value, 0);

//       result.Q1Target = quarterlyTarget;
//       result.Q1Achievement = q1Revenue;
//       result.Q1AchievementPercent = percentage(q1Revenue, quarterlyTarget);

//       result.Q2Target = monthlyTarget * 3;
//       result.Q2Achievement = q2Revenue;
//       result.Q2AchievementPercent = percentage(q2Revenue, result.Q2Target);

//       result.Q3Target = monthlyTarget * 3;
//       result.Q3Achievement = q3Revenue;
//       result.Q3AchievementPercent = percentage(q3Revenue, result.Q3Target);

//       result.Q4Target = monthlyTarget * 3;
//       result.Q4Achievement = q4Revenue;
//       result.Q4AchievementPercent = percentage(q4Revenue, result.Q4Target);

//       result.H1Target = monthlyTarget * 6;
//       result.H1Achievement = q1Revenue + q2Revenue;
//       result.H1AchievementPercent = percentage(
//         result.H1Achievement,
//         result.H1Target,
//       );

//       result.H2Target = monthlyTarget * 6;
//       result.H2Achievement = q3Revenue + q4Revenue;
//       result.H2AchievementPercent = percentage(
//         result.H2Achievement,
//         result.H2Target,
//       );

//       result.FYTarget = annualTarget;
//       result.FYAchievement = cumulativeRevenue;
//       result.FYAchievementPercent = percentage(cumulativeRevenue, annualTarget);

//       return result;
//     });

//     return res.status(200).json({
//       success: true,
//       message: "Performance report fetched successfully.",
//       period,
//       financialYear,
//       totalRecords: reportData.length,
//       data: reportData,
//     });
//   } catch (error) {
//     console.error("Performance Report Error:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Unable to fetch performance report.",
//       error: error.message,
//     });
//   }
// };

// module.exports = { getPerformanceReport };

const { sql } = require("../config/db");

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

const PERIODS = {
  Q1: { months: [0, 1, 2], targetType: "quarterly" },
  Q2: { months: [3, 4, 5], targetType: "quarterly" },
  Q3: { months: [6, 7, 8], targetType: "quarterly" },
  Q4: { months: [9, 10, 11], targetType: "quarterly" },

  H1: { months: [0, 1, 2, 3, 4, 5], targetType: "halfYear" },
  H2: { months: [6, 7, 8, 9, 10, 11], targetType: "halfYear" },

  FY: {
    months: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    targetType: "annual",
  },
};

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const percentage = (achievement, target) => {
  if (!target) return 0;

  return Number(((achievement / target) * 100).toFixed(6));
};

const getPerformanceReport = async (req, res) => {
  try {
    const period = String(req.query.period || "Q1").toUpperCase();

    const financialYear = String(req.query.financialYear || "2026-27").trim();

    if (!PERIODS[period]) {
      return res.status(400).json({
        success: false,
        message: "Invalid period. Use Q1, Q2, Q3, Q4, H1, H2 or FY.",
      });
    }

    const fyMatch = financialYear.match(/^(\d{4})-(\d{2})$/);

    if (!fyMatch) {
      return res.status(400).json({
        success: false,
        message: "Invalid financial year. Use format 2026-27.",
      });
    }

    const startYear = Number(fyMatch[1]);
    const endYear = startYear + 1;

    if (String(endYear).slice(-2) !== fyMatch[2]) {
      return res.status(400).json({
        success: false,
        message: "Invalid financial year range.",
      });
    }

    const pool = await sql.connect();

    const employeeResult = await pool.request().query(`
      SELECT
        EmployeeRegNo,
        EmployeeName,
        SalesManager,
        Region,
          DOJ,
    LeftDate,
        MonthlyTargetValue,
        QuarterlyTarget,
        AnnualTarget,
        HeadcountTarget,
        FormatTarget
      FROM CommercialManagementDB.dbo.EmployeeMaster
    `);

    const revenueResult = await pool
      .request()
      .input("startYear", sql.Int, startYear)
      .input("endYear", sql.Int, endYear).query(`
        WITH NormalizedRevenue AS
        (
          SELECT
            EmployeeRegNo,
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

          FROM CommercialManagementDB.dbo.CommercialsData
        )

        SELECT
          EmployeeRegNo,
          CalendarYear AS ClinchedYear,
          CalendarMonth AS ClinchedMonth,
          SUM(
            COALESCE(
              TRY_CONVERT(DECIMAL(18,2), TotalMonthlyRevenue),
              0
            )
          ) AS MonthlyRevenue

        FROM NormalizedRevenue

        WHERE
          (
            CalendarYear = @startYear
            AND CalendarMonth BETWEEN 4 AND 12
          )
          OR
          (
            CalendarYear = @endYear
            AND CalendarMonth BETWEEN 1 AND 3
          )

        GROUP BY
          EmployeeRegNo,
          CalendarYear,
          CalendarMonth
      `);

    const revenueMap = new Map();

    revenueResult.recordset.forEach((record) => {
      const calendarMonth = Number(record.ClinchedMonth);
      const calendarYear = Number(record.ClinchedYear);

      let monthIndex;

      if (calendarYear === startYear && calendarMonth >= 4) {
        monthIndex = calendarMonth - 4;
      } else if (calendarYear === endYear && calendarMonth <= 3) {
        monthIndex = calendarMonth + 8;
      } else {
        return;
      }

      const employeeKey = String(record.EmployeeRegNo);

      if (!revenueMap.has(employeeKey)) {
        revenueMap.set(employeeKey, Array(12).fill(0));
      }

      revenueMap.get(employeeKey)[monthIndex] = toNumber(record.MonthlyRevenue);
    });

    const reportData = employeeResult.recordset.map((employee) => {
      const employeeKey = String(employee.EmployeeRegNo);

      const monthlyRevenue = revenueMap.get(employeeKey) || Array(12).fill(0);

      const monthlyTarget = toNumber(employee.MonthlyTargetValue);
      const annualTarget = toNumber(employee.AnnualTarget);

      const quarterlyTarget =
        toNumber(employee.QuarterlyTarget) ||
        (annualTarget > 0 ? annualTarget / 4 : 0);

      let previousShortfall = 0;

      let cumulativeRevenue = 0;
      let cumulativeTarget = 0;

      const monthlyDetails = {};

      MONTHS.forEach((monthName, index) => {
        const target = monthlyTarget + previousShortfall;
        const revenue = monthlyRevenue[index];

        const shortfall = Math.max(target - revenue, 0);
        const excess = Math.max(revenue - target, 0);

        cumulativeRevenue += revenue;
        cumulativeTarget += target;

        monthlyDetails[`${monthName}Target`] = target;
        monthlyDetails[`${monthName}Revenue`] = revenue;
        monthlyDetails[`${monthName}Shortfall`] = shortfall;
        monthlyDetails[`${monthName}Excess`] = excess;

        // monthlyDetails[`${monthName}AchievementPercent`] = percentage(
        //   revenue,
        //   target,
        // );
        // previousShortfall = shortfall;

        const magicNumber = percentage(revenue, target);

        monthlyDetails[`${monthName}AchievementPercent`] = magicNumber;
        monthlyDetails[`${monthName}MagicNumber`] = magicNumber;

        previousShortfall = shortfall;
      });

      const selectedPeriod = PERIODS[period];

      const periodRevenue = selectedPeriod.months.reduce(
        (total, index) => total + monthlyRevenue[index],
        0,
      );

      let periodTarget = 0;

      if (selectedPeriod.targetType === "quarterly") {
        periodTarget = period === "Q1" ? quarterlyTarget : monthlyTarget * 3;
      } else if (selectedPeriod.targetType === "halfYear") {
        periodTarget = monthlyTarget * 6;
      } else {
        periodTarget = annualTarget;
      }

      const periodShortfall = Math.max(periodTarget - periodRevenue, 0);

      const periodExcess = Math.max(periodRevenue - periodTarget, 0);

      const periodAchievementPercent = percentage(periodRevenue, periodTarget);

      const lastMonthIndex =
        selectedPeriod.months[selectedPeriod.months.length - 1];

      const lastMonthName = MONTHS[lastMonthIndex];

      const cumulativePeriodRevenue = monthlyRevenue
        .slice(0, lastMonthIndex + 1)
        .reduce((total, value) => total + value, 0);

      const achievementPercentTillDate =
        period === "Q1"
          ? percentage(monthlyRevenue[3], monthlyDetails.JulyTarget)
          : percentage(
              cumulativePeriodRevenue,
              monthlyDetails[`${lastMonthName}Target`],
            );

      const result = {
        EmployeeRegNo: employee.EmployeeRegNo,
        EmployeeName: employee.EmployeeName,
        SalesManager: employee.SalesManager,
        Region: employee.Region,
        HeadcountTarget: toNumber(employee.HeadcountTarget),

        MonthlyTarget: monthlyTarget,
        QuarterlyTarget: quarterlyTarget,
        AnnualTarget: annualTarget,

        FormatTarget: toNumber(employee.FormatTarget),

        ...monthlyDetails,

        Period: period,
        FinancialYear: financialYear,

        PeriodTarget: periodTarget,
        PeriodAchievement: periodRevenue,
        PeriodShortfall: periodShortfall,
        PeriodExcess: periodExcess,
        PeriodAchievementPercent: periodAchievementPercent,

        AchievementPercentTillDate: achievementPercentTillDate,

        CumulativeRevenue: cumulativeRevenue,
        CumulativeTarget: cumulativeTarget,
      };

      result[`${period}Target`] = periodTarget;
      result[`${period}Achievement`] = periodRevenue;
      result[`${period}Shortfall`] = periodShortfall;
      result[`${period}Excess`] = periodExcess;
      result[`${period}AchievementPercent`] = periodAchievementPercent;

      const q1Revenue = monthlyRevenue
        .slice(0, 3)
        .reduce((total, value) => total + value, 0);

      const q2Revenue = monthlyRevenue
        .slice(3, 6)
        .reduce((total, value) => total + value, 0);

      const q3Revenue = monthlyRevenue
        .slice(6, 9)
        .reduce((total, value) => total + value, 0);

      const q4Revenue = monthlyRevenue
        .slice(9, 12)
        .reduce((total, value) => total + value, 0);

      result.Q1Target = quarterlyTarget;
      result.Q1Achievement = q1Revenue;
      result.Q1AchievementPercent = percentage(q1Revenue, quarterlyTarget);

      result.Q2Target = monthlyTarget * 3;
      result.Q2Achievement = q2Revenue;
      result.Q2AchievementPercent = percentage(q2Revenue, result.Q2Target);

      result.Q3Target = monthlyTarget * 3;
      result.Q3Achievement = q3Revenue;
      result.Q3AchievementPercent = percentage(q3Revenue, result.Q3Target);

      result.Q4Target = monthlyTarget * 3;
      result.Q4Achievement = q4Revenue;
      result.Q4AchievementPercent = percentage(q4Revenue, result.Q4Target);

      result.H1Target = monthlyTarget * 6;
      result.H1Achievement = q1Revenue + q2Revenue;
      result.H1AchievementPercent = percentage(
        result.H1Achievement,
        result.H1Target,
      );

      result.H2Target = monthlyTarget * 6;
      result.H2Achievement = q3Revenue + q4Revenue;
      result.H2AchievementPercent = percentage(
        result.H2Achievement,
        result.H2Target,
      );

      result.FYTarget = annualTarget;
      result.FYAchievement = cumulativeRevenue;
      result.FYAchievementPercent = percentage(cumulativeRevenue, annualTarget);

      return result;
    });

    // return res.status(200).json({
    //   success: true,
    //   message: "Performance report fetched successfully.",
    //   period,
    //   financialYear,
    //   totalRecords: reportData.length,
    //   data: reportData,
    // });

    return res.status(200).json({
      success: true,
      message: "Performance report fetched successfully.",
      period,
      financialYear,
      totalRecords: reportData.length,
      data: reportData,
    });
  } catch (error) {
    console.error("Performance Report Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch performance report.",
      error: error.message,
    });
  }
};

module.exports = { getPerformanceReport };
