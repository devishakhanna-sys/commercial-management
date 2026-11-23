const { sql } = require("../config/db");

const getQ1PerformanceReport = async (req, res) => {
  try {
    const pool = await sql.connect();

    const result = await pool.request().query(`
      WITH MonthlyRevenue AS (
        SELECT
          EmployeeRegNo,

          SUM(CASE WHEN ClinchedMonth = 4
              THEN ISNULL(TotalMonthlyRevenue, 0) ELSE 0 END) AS AprilRevenue,

          SUM(CASE WHEN ClinchedMonth = 5
              THEN ISNULL(TotalMonthlyRevenue, 0) ELSE 0 END) AS MayRevenue,

          SUM(CASE WHEN ClinchedMonth = 6
              THEN ISNULL(TotalMonthlyRevenue, 0) ELSE 0 END) AS JuneRevenue,

          SUM(CASE WHEN ClinchedMonth = 7
              THEN ISNULL(TotalMonthlyRevenue, 0) ELSE 0 END) AS JulyRevenue

        FROM CommercialManagementDB.dbo.CommercialsData
        WHERE ClinchedYear = 2026
          AND ClinchedMonth IN (4, 5, 6, 7)
        GROUP BY EmployeeRegNo
      ),

      BaseData AS (
        SELECT
          E.EmployeeRegNo,
          E.EmployeeName,
          E.SalesManager,
          E.Region,

          ISNULL(E.MonthlyTargetValue, 0) AS MonthlyTarget,

          ISNULL(
            NULLIF(E.QuarterlyTarget, 0),
            ISNULL(E.AnnualTarget, 0) / 4.0
          ) AS QuarterlyTarget,

          ISNULL(E.AnnualTarget, 0) AS AnnualTarget,

          ISNULL(E.FormatTarget, 0) AS FormatTarget,

          ISNULL(R.AprilRevenue, 0) AS AprilRevenue,
          ISNULL(R.MayRevenue, 0) AS MayRevenue,
          ISNULL(R.JuneRevenue, 0) AS JuneRevenue,
          ISNULL(R.JulyRevenue, 0) AS JulyRevenue

        FROM CommercialManagementDB.dbo.EmployeeMaster E

        LEFT JOIN MonthlyRevenue R
          ON E.EmployeeRegNo = R.EmployeeRegNo
      ),

      AprilCalc AS (
        SELECT *,
          MonthlyTarget AS AprilTarget,

          CASE
            WHEN MonthlyTarget > AprilRevenue
            THEN MonthlyTarget - AprilRevenue
            ELSE 0
          END AS AprilShortfall,

          CASE
            WHEN AprilRevenue > MonthlyTarget
            THEN AprilRevenue - MonthlyTarget
            ELSE 0
          END AS AprilExcess,

          AprilRevenue + MayRevenue + JuneRevenue AS Q1Achievement

        FROM BaseData
      ),

      MayCalc AS (
        SELECT *,
          MonthlyTarget + AprilShortfall AS TargetForMay,

          CASE
            WHEN MonthlyTarget + AprilShortfall > MayRevenue
            THEN MonthlyTarget + AprilShortfall - MayRevenue
            ELSE 0
          END AS MayShortfall,

          CASE
            WHEN MayRevenue > MonthlyTarget + AprilShortfall
            THEN MayRevenue - (MonthlyTarget + AprilShortfall)
            ELSE 0
          END AS MayExcess

        FROM AprilCalc
      ),

      JuneCalc AS (
        SELECT *,
          MonthlyTarget + MayShortfall AS TargetForJune,

          CASE
            WHEN MonthlyTarget + MayShortfall > JuneRevenue
            THEN MonthlyTarget + MayShortfall - JuneRevenue
            ELSE 0
          END AS JuneShortfall,

          CASE
            WHEN JuneRevenue > MonthlyTarget + MayShortfall
            THEN JuneRevenue - (MonthlyTarget + MayShortfall)
            ELSE 0
          END AS JuneExcess

        FROM MayCalc
      ),

      JulyCalc AS (
        SELECT *,
          MonthlyTarget + JuneShortfall AS TargetForJuly
        FROM JuneCalc
      )

      SELECT
        EmployeeRegNo,
        EmployeeName,
        SalesManager,
        Region,

        MonthlyTarget AS MonthlyTargetValue,
        AnnualTarget,
        QuarterlyTarget,

        AprilTarget,
        AprilRevenue,
        AprilShortfall,
        AprilExcess,

        CASE
          WHEN AprilTarget > 0
          THEN AprilRevenue * 100.0 / AprilTarget
          ELSE 0
        END AS AprilAchievementPercent,

        TargetForMay,
        MayRevenue,
        MayShortfall,
        MayExcess,

        CASE
          WHEN TargetForMay > 0
          THEN MayRevenue * 100.0 / TargetForMay
          ELSE 0
        END AS MayAchievementPercent,

        TargetForJune,
        JuneRevenue,
        JuneShortfall,
        JuneExcess,

        CASE
          WHEN TargetForJune > 0
          THEN JuneRevenue * 100.0 / TargetForJune
          ELSE 0
        END AS JuneAchievementPercent,

        QuarterlyTarget AS Q1Target,
        Q1Achievement,

        CASE
          WHEN QuarterlyTarget > 0
          THEN Q1Achievement * 100.0 / QuarterlyTarget
          ELSE 0
        END AS Q1AchievementPercent,

        TargetForJuly,
        JulyRevenue,

        CASE
          WHEN TargetForJuly > 0
          THEN JulyRevenue * 100.0 / TargetForJuly
          ELSE 0
        END AS JulyAchievementPercent,

        CASE
          WHEN TargetForJuly > 0
          THEN (Q1Achievement + JulyRevenue) * 100.0 / TargetForJuly
          ELSE 0
        END AS AchievementPercentTillDate,

        FormatTarget,

        CAST(NULL AS DECIMAL(18,2)) AS FormatAchievement

      FROM JulyCalc
      ORDER BY EmployeeName;
    `);

    res.status(200).json({
      success: true,
      count: result.recordset.length,
      data: result.recordset,
    });
  } catch (error) {
    console.error("Q1 Performance Report Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch Q1 Performance Report",
      error: error.message,
    });
  }
};

module.exports = {
  getQ1PerformanceReport,
};
