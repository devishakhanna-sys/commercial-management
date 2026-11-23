
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import * as XLSX from "xlsx";
import "./Dashboard.css";

const API_ENDPOINT = "/api/performance-report";

const REPORT_FIELDS = {
  Q1: { target: "Q1Target", achievement: "Q1Achievement" },
  Q2: { target: "Q2Target", achievement: "Q2Achievement" },
  Q3: { target: "Q3Target", achievement: "Q3Achievement" },
  Q4: { target: "Q4Target", achievement: "Q4Achievement" },
  H1: { target: "H1Target", achievement: "H1Achievement" },
  H2: { target: "H2Target", achievement: "H2Achievement" },
  FY: { target: "FYTarget", achievement: "FYAchievement" },
};

const PERIOD_OPTIONS = [
  { value: "Q1", label: "Q1 (April – June)" },
  { value: "Q2", label: "Q2 (July – September)" },
  { value: "Q3", label: "Q3 (October – December)" },
  { value: "Q4", label: "Q4 (January – March)" },
  { value: "H1", label: "H1 (April – September)" },
  { value: "H2", label: "H2 (October – March)" },
  { value: "FY", label: "Full Year (April – March)" },
];

const formatCurrency = (value) => {
  return `₹ ${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
};

const formatPercentage = (value) => {
  return `${Number(value || 0).toFixed(2)}%`;
};


const downloadExcel = (data, fileName, sheetName) => {
  if (!data || data.length === 0) {
    alert("No data available to download.");
    return;
  }

  const worksheet = XLSX.utils.json_to_sheet(data);

  const columnWidths = Object.keys(data[0]).map((key) => {
    const maxLength = Math.max(
      key.length,
      ...data.map((row) => String(row[key] ?? "").length)
    );

    return { wch: Math.min(maxLength + 3, 35) };
  });

  worksheet["!cols"] = columnWidths;

  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  XLSX.writeFile(workbook, fileName);
};

const Dashboard = () => {
  const [financialYear, setFinancialYear] = useState("2026-27");
  const [reportingPeriod, setReportingPeriod] = useState("Q1");
  const [selectedView, setSelectedView] = useState("BD");

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  
  useEffect(() => {
    let isActive = true;

    const fetchPerformanceData = async () => {
      try {
        setLoading(true);
        setError("");
        setEmployees([]);

        const baseURL = import.meta.env.VITE_BASE_URL;

        const response = await axios.get(
          `${baseURL}${API_ENDPOINT}`,
          {
            params: {
              period: reportingPeriod,
              financialYear: financialYear,
            },
          }
        );

        if (!isActive) return;

        if (response.data.success) {
          setEmployees(response.data.data || []);
        } else {
          setError(
            response.data.message || "Unable to load performance report."
          );
        }
      } catch (err) {
        console.error("Dashboard API Error:", err);

        if (isActive) {
          setError(
            err.response?.data?.message ||
              "Failed to fetch performance data. Please check the backend server."
          );
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    fetchPerformanceData();

    return () => {
      isActive = false;
    };
  }, [reportingPeriod, financialYear]);

  
  const summary = useMemo(() => {
    const fields = REPORT_FIELDS[reportingPeriod];

    let totalRevenue = 0;
    let totalTarget = 0;
    let totalShortfall = 0;
    let totalExcess = 0;

    employees.forEach((employee) => {
      const target = Number(employee[fields.target]) || 0;
      const achievement = Number(employee[fields.achievement]) || 0;

      totalTarget += target;
      totalRevenue += achievement;

      totalShortfall += Math.max(target - achievement, 0);
      totalExcess += Math.max(achievement - target, 0);
    });

    const achievementPercent =
      totalTarget > 0 ? (totalRevenue / totalTarget) * 100 : 0;

    return {
      totalRevenue,
      totalTarget,
      totalShortfall,
      totalExcess,
      achievementPercent,
      totalEmployees: employees.length,
    };
  }, [employees, reportingPeriod]);

  
  const groupedSummaries = useMemo(() => {
    const fields = REPORT_FIELDS[reportingPeriod];

    const createGroups = (groupField) => {
      const groups = {};

      employees.forEach((employee) => {
        const groupName = employee[groupField] || "Not Assigned";

        if (!groups[groupName]) {
          groups[groupName] = {
            name: groupName,
            employeeCount: 0,
            target: 0,
            achievement: 0,
            shortfall: 0,
            excess: 0,
          };
        }

        const target = Number(employee[fields.target]) || 0;
        const achievement = Number(employee[fields.achievement]) || 0;

        groups[groupName].employeeCount += 1;
        groups[groupName].target += target;
        groups[groupName].achievement += achievement;

        groups[groupName].shortfall += Math.max(
          target - achievement,
          0
        );

        groups[groupName].excess += Math.max(
          achievement - target,
          0
        );
      });

      return Object.values(groups)
        .map((group) => ({
          ...group,
          achievementPercent:
            group.target > 0
              ? (group.achievement / group.target) * 100
              : 0,
        }))
        .sort((a, b) => b.achievement - a.achievement);
    };

    return {
      managers: createGroups("SalesManager"),
      regions: createGroups("Region"),
    };
  }, [employees, reportingPeriod]);

  
  const downloadBDReport = () => {
    const fields = REPORT_FIELDS[reportingPeriod];

    const excelData = employees.map((employee) => {
      const target = Number(employee[fields.target]) || 0;
      const achievement = Number(employee[fields.achievement]) || 0;

      const achievementPercent =
        target > 0 ? (achievement / target) * 100 : 0;

      const shortfall = Math.max(target - achievement, 0);
      const excess = Math.max(achievement - target, 0);

      return {
        "Sales Manager": employee.SalesManager || "—",
        "BD Employee": employee.EmployeeName || "—",
        "Employee Registration No": employee.EmployeeRegNo || "—",
        Region: employee.Region || "—",
        Target: target,
        Achievement: achievement,
        "Achievement %": Number(achievementPercent.toFixed(2)),
        "Shortfall / Excess":
          shortfall > 0
            ? `Shortfall: ${shortfall}`
            : excess > 0
              ? `Excess: ${excess}`
              : "—",
      };
    });

    downloadExcel(
      excelData,
      `BD_Wise_Performance_${reportingPeriod}_${financialYear}.xlsx`,
      "BD Performance"
    );
  };

  
  const downloadManagerReport = () => {
    const excelData = groupedSummaries.managers.map((manager) => ({
      "Sales Manager": manager.name,
      "BD Employees": manager.employeeCount,
      Target: manager.target,
      Achievement: manager.achievement,
      "Achievement %": Number(manager.achievementPercent.toFixed(2)),
      Shortfall: manager.shortfall,
      Excess: manager.excess,
    }));

    downloadExcel(
      excelData,
      `Manager_Wise_Performance_${reportingPeriod}_${financialYear}.xlsx`,
      "Manager Performance"
    );
  };

  
  const downloadRegionReport = () => {
    const excelData = groupedSummaries.regions.map((region) => ({
      Region: region.name,
      "BD Employees": region.employeeCount,
      Target: region.target,
      Achievement: region.achievement,
      "Achievement %": Number(region.achievementPercent.toFixed(2)),
      Shortfall: region.shortfall,
      Excess: region.excess,
    }));

    downloadExcel(
      excelData,
      `Region_Wise_Performance_${reportingPeriod}_${financialYear}.xlsx`,
      "Region Performance"
    );
  };

  
  const chartAchievement = summary.totalTarget - summary.totalShortfall;

  const chartTotal =
    chartAchievement + summary.totalShortfall + summary.totalExcess;

  const achievementChartPercent =
    chartTotal > 0 ? (chartAchievement / chartTotal) * 100 : 0;

  const shortfallChartPercent =
    chartTotal > 0
      ? (summary.totalShortfall / chartTotal) * 100
      : 0;

  const excessChartPercent =
    chartTotal > 0 ? (summary.totalExcess / chartTotal) * 100 : 0;

  const pieChartBackground =
    chartTotal > 0
      ? `conic-gradient(
          #2563EB 0% ${achievementChartPercent}%,
          #DC2626 ${achievementChartPercent}% ${
            achievementChartPercent + shortfallChartPercent
          }%,
          #16A34A ${
            achievementChartPercent + shortfallChartPercent
          }% 100%
        )`
      : "#E2E8F0";

  const selectedViewStyle = {
    border: "2px solid #2563EB",
    background: "#EFF6FF",
  };

  const viewButtonStyle = {
    padding: "8px 16px",
    border: "none",
    borderRadius: "6px",
    background: "#2563EB",
    color: "#FFFFFF",
    cursor: "pointer",
    fontWeight: "600",
    marginTop: "8px",
  };

  return (
    <div className="dashboard-page">
      {}
      <div className="dashboard-heading">
        <div>
          <h2>Performance Overview</h2>
          <p>Business Development Performance Dashboard</p>
        </div>
      </div>

      {}
      <div className="performance-cards">
        <div className="performance-card revenue-card">
          <div className="performance-card-top">
            <div>
              <p>Total Revenue</p>
              <h2>{formatCurrency(summary.totalRevenue)}</h2>
            </div>
            <div className="performance-card-icon revenue-icon">₹</div>
          </div>
          <div className="performance-card-footer">
            <span className="card-indicator revenue-indicator"></span>
            <span>Revenue generated</span>
          </div>
        </div>

        <div className="performance-card achievement-card">
          <div className="performance-card-top">
            <div>
              <p>Target Achievement</p>
              <h2>{formatPercentage(summary.achievementPercent)}</h2>
            </div>
            <div className="performance-card-icon achievement-icon">↗</div>
          </div>
          <div className="performance-card-footer">
            <span className="card-indicator achievement-indicator"></span>
            <span>Overall target achievement</span>
          </div>
        </div>

        <div className="performance-card employees-card">
          <div className="performance-card-top">
            <div>
              <p>Total BD Employees</p>
              <h2>{summary.totalEmployees}</h2>
            </div>
            <div className="performance-card-icon employees-icon">👥</div>
          </div>
          <div className="performance-card-footer">
            <span className="card-indicator employees-indicator"></span>
            <span>Employees in performance report</span>
          </div>
        </div>

        <div className="performance-card shortfall-card">
          <div className="performance-card-top">
            <div>
              <p>Total Shortfall</p>
              <h2>{formatCurrency(summary.totalShortfall)}</h2>
            </div>
            <div className="performance-card-icon shortfall-icon">!</div>
          </div>
          <div className="performance-card-footer">
            <span className="card-indicator shortfall-indicator"></span>
            <span>Remaining against target</span>
          </div>
        </div>
      </div>

      {}
      <div className="dashboard-section report-filters-section">
        <div className="filter-section-heading">
          <div>
            <h3>Report Filters</h3>
            <p>
              Select financial year and reporting period to view performance.
            </p>
          </div>

          <div className="filter-heading-icon">⚙</div>
        </div>

        <div className="filter-row">
          <div className="filter-group filter-card">
            <label>
              <span className="filter-label-icon">📅</span>
              Financial Year
            </label>

            <select
              value={financialYear}
              onChange={(e) => setFinancialYear(e.target.value)}
            >
              <option value="2026-27">2026–27</option>
            </select>
          </div>

          <div className="filter-group filter-card">
            <label>
              <span className="filter-label-icon">📊</span>
              Reporting Period
            </label>

            <select
              value={reportingPeriod}
              onChange={(e) => setReportingPeriod(e.target.value)}
            >
              {PERIOD_OPTIONS.map((period) => (
                <option key={period.value} value={period.value}>
                  {period.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {}
      {loading && (
        <div className="dashboard-section">
          <p>Loading performance data...</p>
        </div>
      )}

      {}
      {error && (
        <div className="dashboard-section">
          <p style={{ color: "#DC2626" }}>{error}</p>
        </div>
      )}

      {}
      <div className="dashboard-section">
        <h3>Performance Views</h3>

        <div className="performance-views">
          {}
          <div
            className="view-card"
            style={selectedView === "BD" ? selectedViewStyle : {}}
          >
            <div className="view-card-icon">👤</div>
            <h4>BD-wise</h4>
            <p>Individual employee performance</p>

            <button
              style={viewButtonStyle}
              onClick={() => setSelectedView("BD")}
            >
              View BD Report
            </button>

            <button
              className="dashboard-download-btn"
              onClick={downloadBDReport}
              disabled={loading || !!error}
            >
              ↓ Download Excel
            </button>
          </div>

          {}
          <div
            className="view-card"
            style={selectedView === "MANAGER" ? selectedViewStyle : {}}
          >
            <div className="view-card-icon">👥</div>
            <h4>Manager-wise</h4>
            <p>Sales Manager performance</p>

            <button
              style={viewButtonStyle}
              onClick={() => setSelectedView("MANAGER")}
            >
              View Manager Report
            </button>

            <button
              className="dashboard-download-btn"
              onClick={downloadManagerReport}
              disabled={loading || !!error}
            >
              ↓ Download Excel
            </button>
          </div>

          {/* Region-wise */}
          <div
            className="view-card"
            style={selectedView === "REGION" ? selectedViewStyle : {}}
          >
            <div className="view-card-icon">📍</div>
            <h4>Region-wise</h4>
            <p>Regional performance comparison</p>

            <button
              style={viewButtonStyle}
              onClick={() => setSelectedView("REGION")}
            >
              View Region Report
            </button>

            <button
              className="dashboard-download-btn"
              onClick={downloadRegionReport}
              disabled={loading || !!error}
            >
              ↓ Download Excel
            </button>
          </div>
        </div>
      </div>

      {}
      {!loading && !error && (
        <>
          {}
          {selectedView === "BD" && (
            <div className="dashboard-section">
              <div className="report-heading">
                <h3>Employee Performance Report</h3>

                <button
                  className="dashboard-download-btn"
                  onClick={downloadBDReport}
                >
                  ↓ Download Excel
                </button>
              </div>

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Sales Manager</th>
                      <th>BD Employee</th>
                      <th>Region</th>
                      <th>Target</th>
                      <th>Achievement</th>
                      <th>Achievement %</th>
                      <th>Shortfall / Excess</th>
                    </tr>
                  </thead>

                  <tbody>
                    {employees.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="empty-message">
                          No employee performance records found.
                        </td>
                      </tr>
                    ) : (
                      employees.map((employee, index) => {
                        const fields = REPORT_FIELDS[reportingPeriod];

                        const target = Number(employee[fields.target]) || 0;
                        const achievement =
                          Number(employee[fields.achievement]) || 0;

                        const achievementPercent =
                          target > 0 ? (achievement / target) * 100 : 0;

                        const shortfall = Math.max(
                          target - achievement,
                          0
                        );

                        const excess = Math.max(
                          achievement - target,
                          0
                        );

                        return (
                          <tr
                            key={
                              employee.EmployeeRegNo ||
                              `${employee.EmployeeName}-${index}`
                            }
                          >
                            <td>{employee.SalesManager || "—"}</td>
                            <td>{employee.EmployeeName || "—"}</td>
                            <td>{employee.Region || "—"}</td>
                            <td>{formatCurrency(target)}</td>
                            <td>{formatCurrency(achievement)}</td>
                            <td>{formatPercentage(achievementPercent)}</td>
                            <td>
                              {shortfall > 0
                                ? `Shortfall: ${formatCurrency(shortfall)}`
                                : excess > 0
                                  ? `Excess: ${formatCurrency(excess)}`
                                  : "—"}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {}
          {selectedView === "MANAGER" && (
            <div className="dashboard-section">
              <h3>Sales Manager-wise Performance</h3>

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Sales Manager</th>
                      <th>BD Employees</th>
                      <th>Target</th>
                      <th>Achievement</th>
                      <th>Achievement %</th>
                      <th>Shortfall</th>
                      <th>Excess</th>
                    </tr>
                  </thead>

                  <tbody>
                    {groupedSummaries.managers.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="empty-message">
                          No manager performance records found.
                        </td>
                      </tr>
                    ) : (
                      groupedSummaries.managers.map((manager) => (
                        <tr key={manager.name}>
                          <td>{manager.name}</td>
                          <td>{manager.employeeCount}</td>
                          <td>{formatCurrency(manager.target)}</td>
                          <td>{formatCurrency(manager.achievement)}</td>
                          <td>
                            {formatPercentage(manager.achievementPercent)}
                          </td>
                          <td>{formatCurrency(manager.shortfall)}</td>
                          <td>{formatCurrency(manager.excess)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {}
          {selectedView === "REGION" && (
            <div className="dashboard-section">
              <h3>Region-wise Performance</h3>

              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Region</th>
                      <th>BD Employees</th>
                      <th>Target</th>
                      <th>Achievement</th>
                      <th>Achievement %</th>
                      <th>Shortfall</th>
                      <th>Excess</th>
                    </tr>
                  </thead>

                  <tbody>
                    {groupedSummaries.regions.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="empty-message">
                          No region performance records found.
                        </td>
                      </tr>
                    ) : (
                      groupedSummaries.regions.map((region) => (
                        <tr key={region.name}>
                          <td>{region.name}</td>
                          <td>{region.employeeCount}</td>
                          <td>{formatCurrency(region.target)}</td>
                          <td>{formatCurrency(region.achievement)}</td>
                          <td>
                            {formatPercentage(region.achievementPercent)}
                          </td>
                          <td>{formatCurrency(region.shortfall)}</td>
                          <td>{formatCurrency(region.excess)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {}
      <div className="dashboard-section">
        <h3>Performance Comparison</h3>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-around",
            gap: "35px",
            flexWrap: "wrap",
            padding: "25px 10px",
          }}
        >
          {}
          <div
            style={{
              width: "230px",
              height: "230px",
              borderRadius: "50%",
              background: pieChartBackground,
              position: "relative",
              flexShrink: 0,
              boxShadow: "0 4px 15px rgba(15, 23, 42, 0.10)",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                width: "125px",
                height: "125px",
                borderRadius: "50%",
                background: "#FFFFFF",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
              }}
            >
              <strong
                style={{
                  fontSize: "22px",
                  color: "#0F172A",
                }}
              >
                {formatPercentage(summary.achievementPercent)}
              </strong>

              <span
                style={{
                  fontSize: "11px",
                  color: "#64748B",
                  marginTop: "4px",
                }}
              >
                Overall Achievement
              </span>
            </div>
          </div>

          {/* Chart Details */}
          <div
            style={{
              flex: "1",
              minWidth: "250px",
              display: "flex",
              flexDirection: "column",
              gap: "20px",
            }}
          >
            {/* Achievement */}
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                  flexWrap: "wrap",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "9px",
                  }}
                >
                  <div
                    style={{
                      width: "13px",
                      height: "13px",
                      borderRadius: "3px",
                      background: "#2563EB",
                    }}
                  />
                  <strong>Achievement</strong>
                </div>

                <strong style={{ color: "#2563EB" }}>
                  {formatPercentage(achievementChartPercent)}
                </strong>
              </div>

              <p
                style={{
                  margin: "6px 0 0 22px",
                  color: "#64748B",
                  fontSize: "14px",
                }}
              >
                {formatCurrency(chartAchievement)}
              </p>
            </div>

            {}
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                  flexWrap: "wrap",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "9px",
                  }}
                >
                  <div
                    style={{
                      width: "13px",
                      height: "13px",
                      borderRadius: "3px",
                      background: "#DC2626",
                    }}
                  />
                  <strong>Shortfall</strong>
                </div>

                <strong style={{ color: "#DC2626" }}>
                  {formatPercentage(shortfallChartPercent)}
                </strong>
              </div>

              <p
                style={{
                  margin: "6px 0 0 22px",
                  color: "#64748B",
                  fontSize: "14px",
                }}
              >
                {formatCurrency(summary.totalShortfall)}
              </p>
            </div>

            {}
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                  flexWrap: "wrap",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "9px",
                  }}
                >
                  <div
                    style={{
                      width: "13px",
                      height: "13px",
                      borderRadius: "3px",
                      background: "#16A34A",
                    }}
                  />
                  <strong>Excess Achievement</strong>
                </div>

                <strong style={{ color: "#16A34A" }}>
                  {formatPercentage(excessChartPercent)}
                </strong>
              </div>

              <p
                style={{
                  margin: "6px 0 0 22px",
                  color: "#64748B",
                  fontSize: "14px",
                }}
              >
                {formatCurrency(summary.totalExcess)}
              </p>
            </div>

            {}
            <div
              style={{
                marginTop: "5px",
                padding: "14px",
                background: "#F8FAFC",
                border: "1px solid #E2E8F0",
                borderRadius: "8px",
              }}
            >
              <span
                style={{
                  color: "#64748B",
                  fontSize: "13px",
                }}
              >
                Total Target
              </span>

              <h3
                style={{
                  margin: "5px 0 0",
                  color: "#0F172A",
                }}
              >
                {formatCurrency(summary.totalTarget)}
              </h3>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;



