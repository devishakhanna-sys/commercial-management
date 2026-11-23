const { sql } = require("../config/db");

const getH1PerformanceReport = async (req, res) => {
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
          ISNULL(E.AnnualTarget, 0) AS AnnualTarget,

          ISNULL(
            NULLIF(E.QuarterlyTarget, 0),
            ISNULL(E.AnnualTarget, 0) / 4.0
          ) AS QuarterlyTarget,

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
          END AS AprilExcess

        FROM BaseData
      ),

      MayCalc AS (
        SELECT *,
          MonthlyTarget + AprilShortfall AS MayTarget,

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
          MonthlyTarget + MayShortfall AS JuneTarget,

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
          MonthlyTarget + JuneShortfall AS JulyTarget,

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
          MonthlyTarget + JulyShortfall AS AugustTarget,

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
          MonthlyTarget + AugustShortfall AS SeptemberTarget,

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
            AS Q1Achievement,

          JulyRevenue + AugustRevenue + SeptemberRevenue
            AS Q2Achievement,

          AprilRevenue + MayRevenue + JuneRevenue
            + JulyRevenue + AugustRevenue + SeptemberRevenue
            AS H1Achievement,

          MonthlyTarget * 3 AS Q2Target,
          MonthlyTarget * 6 AS H1Target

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

        -- April
        AprilTarget,
        AprilRevenue,
        AprilShortfall,
        AprilExcess,

        CASE
          WHEN AprilTarget > 0
          THEN AprilRevenue * 100.0 / AprilTarget
          ELSE 0
        END AS AprilAchievementPercent,

        -- May
        MayTarget,
        MayRevenue,
        MayShortfall,
        MayExcess,

        CASE
          WHEN MayTarget > 0
          THEN MayRevenue * 100.0 / MayTarget
          ELSE 0
        END AS MayAchievementPercent,

        -- June
        JuneTarget,
        JuneRevenue,
        JuneShortfall,
        JuneExcess,

        CASE
          WHEN JuneTarget > 0
          THEN JuneRevenue * 100.0 / JuneTarget
          ELSE 0
        END AS JuneAchievementPercent,

        -- Q1
        QuarterlyTarget AS Q1Target,
        Q1Achievement,

        CASE
          WHEN QuarterlyTarget > 0
          THEN Q1Achievement * 100.0 / QuarterlyTarget
          ELSE 0
        END AS Q1AchievementPercent,

        -- July
        JulyTarget,
        JulyRevenue,
        JulyShortfall,
        JulyExcess,

        CASE
          WHEN JulyTarget > 0
          THEN JulyRevenue * 100.0 / JulyTarget
          ELSE 0
        END AS JulyAchievementPercent,

        -- August
        AugustTarget,
        AugustRevenue,
        AugustShortfall,
        AugustExcess,

        CASE
          WHEN AugustTarget > 0
          THEN AugustRevenue * 100.0 / AugustTarget
          ELSE 0
        END AS AugustAchievementPercent,

        -- September
        SeptemberTarget,
        SeptemberRevenue,
        SeptemberShortfall,
        SeptemberExcess,

        CASE
          WHEN SeptemberTarget > 0
          THEN SeptemberRevenue * 100.0 / SeptemberTarget
          ELSE 0
        END AS SeptemberAchievementPercent,

        -- Q2
        Q2Target,
        Q2Achievement,

        CASE
          WHEN Q2Target > 0
          THEN Q2Achievement * 100.0 / Q2Target
          ELSE 0
        END AS Q2AchievementPercent,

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

        -- H1
        H1Target,
        H1Achievement,

        CASE
          WHEN H1Target > 0
          THEN H1Achievement * 100.0 / H1Target
          ELSE 0
        END AS H1AchievementPercent,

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
    console.error("H1 Performance Report Error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch H1 Performance Report",
      error: error.message,
    });
  }
};

module.exports = {
  getH1PerformanceReport,
};
