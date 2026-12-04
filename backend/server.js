const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { connectDB } = require("./config/db");
const commercialsRoutes = require("./routes/commercialsRoutes");
const pclRoutes = require("./routes/pclRoutes");
const checkInRoutes = require("./routes/checkInRoutes");
const employeeMasterRoutes = require("./routes/employeeMasterRoutes");
const q1ReportRoutes = require("./routes/q1ReportRoutes");
const q2ReportRoutes = require("./routes/q2ReportRoutes");
const h1ReportRoutes = require("./routes/h1ReportRoutes");
const performanceReportRoutes = require("./routes/performanceReportRoutes");
const templateRoutes = require("./routes/templateRoutes");
const powerpointRoutes = require("./routes/powerpointRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const monthlyReportCardRoutes = require("./routes/monthlyReportCardRoutes");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/commercials", commercialsRoutes);
app.use("/api/pcl", pclRoutes);
app.use("/api/check-in", checkInRoutes);
app.use("/api/employee-master", employeeMasterRoutes);
app.use("/api/q1-report", q1ReportRoutes);
app.use("/api/q2-report", q2ReportRoutes);
app.use("/api/h1-report", h1ReportRoutes);
app.use("/api/performance-report", performanceReportRoutes);
app.use("/api/templates", templateRoutes);
app.use("/api/powerpoint", powerpointRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/monthly-report-card", monthlyReportCardRoutes);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Commercial Management System Backend is running!",
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Unable to start server because database connection failed.");
    process.exit(1);
  }
};

startServer();
