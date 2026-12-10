const { sql, connectDB } = require("../config/db");

const getBDPerformanceTrackerData = async (req, res) => {
  try {
    const pool = await connectDB();

    const employeeResult = await pool.request().query(`
      SELECT *
      FROM dbo.EmployeeMaster
    `);

    const commercialResult = await pool.request().query(`
      SELECT *
      FROM dbo.CommercialsData
    `);

    const pclResult = await pool.request().query(`
      SELECT *
      FROM dbo.PCLData
    `);

    const checkInResult = await pool.request().query(`
      SELECT *
      FROM dbo.CheckInData
    `);

    return res.status(200).json({
      success: true,
      message: "BD Performance Tracker data fetched successfully",
      data: {
        employees: employeeResult.recordset,
        commercials: commercialResult.recordset,
        pcls: pclResult.recordset,
        checkIns: checkInResult.recordset,
      },
    });
  } catch (error) {
    console.error("BD Performance Tracker Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch BD Performance Tracker data",
      error: error.message,
    });
  }
};

module.exports = {
  getBDPerformanceTrackerData,
};
