const { sql } = require("../config/db");

const getQ2PerformanceReport = async (req, res) => {
  try {
    const pool = await sql.connect();

    const result = await pool.request().query(`
      WITH MonthlyRevenue AS (
        SELECT
          EmployeeRegNo,

          SUM(CASE WHEN ClinchedMonth = 4 THEN ISNULL(TotalMonthlyRevenue, 0) ELSE 0 END) AS AprilRevenue,
          SUM(CASE WHEN ClinchedMonth = 5 THEN ISNULL(TotalMonthlyRevenue, 0) ELSE 0 END) AS MayRevenue,
          SUM(CASE WHEN ClinchedMonth = 6 THEN ISNULL(TotalMonthlyRevenue, 0) ELSE 0 END) AS JuneRevenue,
          SUM(CASE WHEN ClinchedMonth = 7 THEN ISNULL(TotalMonthlyRevenue, 0) ELSE 0 END) AS JulyRevenue,
          SUM(CASE WHEN ClinchedMonth = 8 THEN ISNULL(TotalMonthlyRevenue, 0) ELSE 0 END) AS AugustRevenue,
          SUM(CASE WHEN ClinchedMonth = 9 THEN ISNULL(TotalMonthlyRevenue, 0) ELSE 0 END) AS SeptemberRevenue

        FROM CommercialManagementDB.dbo.CommercialsData
        WHERE ClinchedYear = 2026
          AND ClinchedMonth IN (4, 5, 6, 7, 8, 9)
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
          ISNULL(R.JulyRevenue, 0) AS JulyRevenue,
          ISNULL(R.AugustRevenue, 0) AS AugustRevenue,
          ISNULL(R.SeptemberRevenue, 0) AS SeptemberRevenue

        FROM CommercialManagementDB.dbo.EmployeeMaster E

        LEFT JOIN MonthlyRevenue R
          ON E.EmployeeRegNo = R.EmployeeRegNo
      ),

      PreviousMonths AS (
        SELECT *,
          CASE
            WHEN MonthlyTarget > AprilRevenue
            THEN MonthlyTarget - AprilRevenue
            ELSE 0
          END AS AprilShortfall
        FROM BaseData
      ),

      MayCalc AS (
        SELECT *,
          MonthlyTarget + AprilShortfall AS TargetForMay,

          CASE
            WHEN MonthlyTarget + AprilShortfall > MayRevenue
            THEN MonthlyTarget + AprilShortfall - MayRevenue
            ELSE 0
          END AS MayShortfall

        FROM PreviousMonths
      ),

      JuneCalc AS (
        SELECT *,
          MonthlyTarget + MayShortfall AS TargetForJune,

          CASE
            WHEN MonthlyTarget + MayShortfall > JuneRevenue
            THEN MonthlyTarget + MayShortfall - JuneRevenue
            ELSE 0
          END AS JuneShortfall

        FROM MayCalc
      ),

      JulyCalc AS (
        SELECT *,
          MonthlyTarget + JuneShortfall AS TargetForJuly,

          CASE
            WHEN MonthlyTarget + JuneShortfall > JulyRevenue
            THEN MonthlyTarget + JuneShortfall - JulyRevenue
            ELSE 0
          END AS JulyShortfall,

          CASE
            WHEN JulyRevenue > MonthlyTarget + JuneShortfall
            THEN JulyRevenue - (MonthlyTarget + JuneShortfall)
            ELSE 0
          END AS JulyExcess

        FROM JuneCalc
      ),

      AugustCalc AS (
        SELECT *,
          MonthlyTarget + JulyShortfall AS TargetForAugust,

          CASE
            WHEN MonthlyTarget + JulyShortfall > AugustRevenue
            THEN MonthlyTarget + JulyShortfall - AugustRevenue
            ELSE 0
          END AS AugustShortfall,

          CASE
            WHEN AugustRevenue > MonthlyTarget + JulyShortfall
            THEN AugustRevenue - (MonthlyTarget + JulyShortfall)
            ELSE 0
          END AS AugustExcess

        FROM JulyCalc
      ),

      SeptemberCalc AS (
        SELECT *,
          MonthlyTarget + AugustShortfall AS TargetForSeptember,

          CASE
            WHEN MonthlyTarget + AugustShortfall > SeptemberRevenue
            THEN MonthlyTarget + AugustShortfall - SeptemberRevenue
            ELSE 0
          END AS SeptemberShortfall,

          CASE
            WHEN SeptemberRevenue > MonthlyTarget + AugustShortfall
            THEN SeptemberRevenue - (MonthlyTarget + AugustShortfall)
            ELSE 0
          END AS SeptemberExcess

        FROM AugustCalc
      ),

      FinalCalc AS (
        SELECT *,

          AprilRevenue + MayRevenue + JuneRevenue
          + JulyRevenue + AugustRevenue + SeptemberRevenue
          AS FYRevenue,

          JulyRevenue + AugustRevenue + SeptemberRevenue
          AS Q2Achievement,

          MonthlyTarget * 3 AS Q2Target

        FROM SeptemberCalc
      )

      SELECT
        EmployeeRegNo,
        EmployeeName,
        SalesManager,
        Region,

        MonthlyTarget AS MonthlyTargetValue,
        AnnualTarget,
        QuarterlyTarget,

        TargetForJuly,
        JulyRevenue,
        JulyShortfall,
        JulyExcess,

        CASE
          WHEN TargetForJuly > 0
          THEN JulyRevenue * 100.0 / TargetForJuly
          ELSE 0
        END AS JulyAchievementPercent,

        TargetForAugust,
        AugustRevenue,
        AugustShortfall,
        AugustExcess,

        CASE
          WHEN TargetForAugust > 0
          THEN AugustRevenue * 100.0 / TargetForAugust
          ELSE 0
        END AS AugustAchievementPercent,

        TargetForSeptember,
        SeptemberRevenue,
        SeptemberShortfall,
        SeptemberExcess,

        CASE
          WHEN TargetForSeptember > 0
          THEN SeptemberRevenue * 100.0 / TargetForSeptember
          ELSE 0
        END AS SeptemberAchievementPercent,

        Q2Target,
        Q2Achievement,

        CASE
          WHEN Q2Target > Q2Achievement
          THEN Q2Target - Q2Achievement
          ELSE 0
        END AS Q2Shortfall,

        CASE
          WHEN Q2Achievement > Q2Target
          THEN Q2Achievement - Q2Target
          ELSE 0
        END AS Q2Excess,

        CASE
          WHEN Q2Target > 0
          THEN Q2Achievement * 100.0 / Q2Target
          ELSE 0
        END AS Q2AchievementPercent,

        FYRevenue,

        CASE
          WHEN TargetForSeptember > 0
          THEN FYRevenue * 100.0 / TargetForSeptember
          ELSE 0
        END AS AchievementPercentTillDate,

        FormatTarget,

        CAST(NULL AS DECIMAL(18,2)) AS FormatAchievement

      FROM FinalCalc
      ORDER BY EmployeeName;
    `);

    res.status(200).json({
      success: true,
      count: result.recordset.length,
      data: result.recordset,
    });
  } catch (error) {
    console.error("Q2 Performance Report Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch Q2 Performance Report",
      error: error.message,
    });
  }
};

module.exports = {
  getQ2PerformanceReport,
};
