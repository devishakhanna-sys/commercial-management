
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import * as XLSX from "xlsx";
import "./MonthlyReportCard.css";


const API_BASE_URL =
  import.meta.env.VITE_BASE_URL || "http://localhost:5000";

const MONTHS = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December",
];

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN");

const formatCurrency = (value) =>
  `₹${formatNumber(value)}`;

const formatDate = (value) => {
  if (!value) return "—";

  // Handle date strings such as M/D/YYYY or MM/DD/YYYY
  const slashMatch = String(value).match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
  );

  if (slashMatch) {
    const [, month, day, year] = slashMatch;

    return `${day.padStart(2, "0")}-${month.padStart(2, "0")}-${year}`;
  }

  // Handle date strings such as DD-MM-YYYY
  const dashMatch = String(value).match(
    /^(\d{1,2})-(\d{1,2})-(\d{4})$/
  );

  if (dashMatch) {
    const [, day, month, year] = dashMatch;

    return `${day.padStart(2, "0")}-${month.padStart(2, "0")}-${year}`;
  }

  // Handle ISO date strings such as YYYY-MM-DD or timestamps
  const isoMatch = String(value).match(
    /^(\d{4})-(\d{2})-(\d{2})/
  );

  if (isoMatch) {
    const [, year, month, day] = isoMatch;

    return `${day}-${month}-${year}`;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return [
    String(date.getDate()).padStart(2, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    date.getFullYear(),
  ].join("-");
};

function MonthlyReportCard() {
  const { regNo } = useParams();
  const navigate = useNavigate();

  const today = new Date();

  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchReport = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await axios.get(
          `${API_BASE_URL}/api/monthly-report-card/${encodeURIComponent(regNo)}`,
          {
            params: { month, year },
          }
        );

        setReport(response.data);
      } catch (err) {
        console.error("Monthly report card error:", err);

        setReport(null);
        setError(
          err.response?.data?.message ||
            "Unable to fetch the monthly report card."
        );
      } finally {
        setLoading(false);
      }
    };

    if (regNo) {
      fetchReport();
    }
  }, [regNo, month, year]);


const exportToExcel = () => {
  if (!report) return;

  const { employee, period, kpis, fyTrend, clientVisits, newPCLs, quotations } = report;

  const workbook = XLSX.utils.book_new();

  // 1. Summary
  const summaryData = [
    ["BD MONTHLY REPORT CARD"],
    [],
    ["Employee", employee.name],
    ["RegNo", employee.regNo],
    ["Designation", employee.designation || "—"],
    ["Region", employee.region || "—"],
    ["Branch", employee.branch || "—"],
    ["Month", period.monthName],
    ["Year", period.year],
    ["Financial Year", period.financialYear],
    [],
    ["Metric", "Value"],
    ["New Wins", kpis.newWins || 0],
    ["New Business", kpis.newBusiness?.actual || 0],
    ["Target", kpis.newBusiness?.target || 0],
    ["Achievement %", kpis.newBusiness?.achievementPercentage || 0],
    ["Client Visits", kpis.clientVisits || 0],
    ["New PCLs", kpis.newPCLs || 0],
    ["Quotations Generated", kpis.quotationsGenerated || 0],
    ["Clinched", kpis.clinched || 0],
  ];

  // 2. FY Trend
  const trendData = [
    ["Metric", ...fyTrend.map(item => item.label)],
    ...[
      ["New Wins", "newWins"],
      ["Win Billing (Lakhs)", "winBillingLakhs"],
      ["Client Visits", "clientVisits"],
      ["New PCLs", "newPCLs"],
      ["Quotations", "quotations"],
      ["Clinched", "clinched"],
      ["Clients Lost", "clientsLost"],
    ].map(([label, key]) => [
      label,
      ...fyTrend.map(item => item[key] || 0),
    ]),
  ];

  // 3. Client Visits
  // const visitsData = [
  //   ["Date", "Customer", "Meeting", "Type"],
  //   ...clientVisits.map(item => [
  //     item.date || "—",
  //     item.customer || "—",
  //     item.meeting || "—",
  //     item.type || "—",
  //   ]),
  // ];
  // 3. Client Visits
const visitsData = [
  [
    "Date",
    "Customer",
    "Meeting",
    "Type",
    "Time Spent",
    "Clinched Business",
  ],
  ...clientVisits.map(item => [
    item.date || "—",
    item.customer || "—",
    item.meeting || "—",
    item.type || "—",
    item.timeSpent || "—",
    Number(item.clinchedBusiness || 0),
  ]),
];

  // 4. New PCLs
  const pclData = [
    ["Date", "Customer", "Location", "Industry", "Stage"],
    ...newPCLs.map(item => [
      item.date || "—",
      item.customer || "—",
      item.location || "—",
      item.industry || "—",
      item.stage || "—",
    ]),
  ];

  // 5. Quotations
  const quotationsData = [
    ["Date", "Quotation No", "Customer", "Location", "Industry", "Stage"],
    ...quotations.map(item => [
      item.date || "—",
      item.quotationNo || "—",
      item.customer || "—",
      item.location || "—",
      item.industry || "—",
      item.stage || "—",
    ]),
  ];

  // Add worksheets
  const sheets = [
    ["Summary", summaryData],
    ["FY Trend", trendData],
    ["Client Visits", visitsData],
    ["New PCLs", pclData],
    ["Quotations", quotationsData],
  ];

  sheets.forEach(([name, data]) => {
    const worksheet = XLSX.utils.aoa_to_sheet(data);

    const columnCount = Math.max(...data.map(row => row.length));

    worksheet["!cols"] = Array.from(
      { length: columnCount },
      (_, index) => ({
        wch: Math.min(
          Math.max(
            14,
            ...data.map(row => String(row[index] ?? "").length + 2)
          ),
          35
        ),
      })
    );

    XLSX.utils.book_append_sheet(workbook, worksheet, name);
  });

  const fileName = `BD_Report_${employee.regNo}_${period.monthName}_${period.year}.xlsx`;

  XLSX.writeFile(workbook, fileName);
};


  const kpis = report?.kpis;

  return (
    <div className="monthly-report-page">
     <div className="monthly-report-header">
  <div className="report-heading">
    <h2>BD MONTHLY REPORT CARD</h2>

    {report?.employee && (
      <>
        <p className="report-employee-heading">
          {report.employee.name} — {report.period.monthName}{" "}
          {report.period.year}
        </p>

        <p className="report-generated-heading">
          RegNo {report.employee.regNo} · generated{" "}
          {new Date().toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }).replace(/ /g, "-")}
        </p>
      </>
    )}
  </div>

        <button
          className="report-back-btn"
          onClick={() => navigate("/")}
        >
          ← Back to Dashboard
        </button>
      </div>

      <div className="report-filters">
        <div>
          <label>Month</label>
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {MONTHS.map((name, index) => (
              <option key={name} value={index + 1}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>Year</label>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {Array.from({ length: 7 }, (_, index) => 2024 + index).map(
              (item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              )
            )}
          </select>
        </div>

        <button
  className="report-export-btn"
  onClick={exportToExcel}
  disabled={!report || loading}
>
  ↓ Export to Excel
</button>
      </div>

      {loading && <p className="report-message">Loading report card...</p>}

      {!loading && error && (
        <p className="report-error">{error}</p>
      )}

      {!loading && report && (
        <>
          <div className="report-employee-info">
            <div>
              <span>Employee</span>
              <strong>{report.employee.name}</strong>
            </div>

            <div>
              <span>RegNo</span>
              <strong>{report.employee.regNo}</strong>
            </div>

            <div>
              <span>Designation</span>
              <strong>{report.employee.designation || "—"}</strong>
            </div>

            <div>
              <span>Region / Branch</span>
              <strong>
                {[report.employee.region, report.employee.branch]
                  .filter(Boolean)
                  .join(" / ") || "—"}
              </strong>
            </div>

            <div>
              <span>Financial Year</span>
              <strong>{report.period.financialYear}</strong>
            </div>
          </div>

          <h3 className="report-section-title">Monthly Performance</h3>

          <div className="report-kpi-grid">
            <div className="report-kpi-card">
              <span>New Wins</span>
              <strong>{formatNumber(kpis.newWins)}</strong>
            </div>

            <div className="report-kpi-card">
              <span>New Business vs Target</span>
              <strong>{formatCurrency(kpis.newBusiness.actual)}</strong>
              <small>
                Target: {formatCurrency(kpis.newBusiness.target)}
              </small>
              <small>
                Achievement: {kpis.newBusiness.achievementPercentage}%
              </small>
            </div>

            <div className="report-kpi-card">
              <span>Client Visits</span>
              <strong>{formatNumber(kpis.clientVisits)}</strong>
            </div>

            <div className="report-kpi-card">
              <span>New PCLs</span>
              <strong>{formatNumber(kpis.newPCLs)}</strong>
            </div>

            <div className="report-kpi-card">
              <span>Quotations Generated</span>
              <strong>{formatNumber(kpis.quotationsGenerated)}</strong>
            </div>

            <div className="report-kpi-card">
              <span>Clinched</span>
              <strong>{formatNumber(kpis.clinched)}</strong>
            </div>
          </div>

          <h3 className="report-section-title">
            Your Trend This Financial Year
          </h3>

          <div className="report-table-wrapper">
            <table className="report-table trend-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  {report.fyTrend.map((item) => (
                    <th key={`${item.monthNumber}-${item.year}`}>
                      {item.label}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {[
                  ["New Wins", "newWins"],
                  ["Win Billing (L/month)", "winBillingLakhs"],
                  ["Client Visits", "clientVisits"],
                  ["New PCLs", "newPCLs"],
                  ["Quotations", "quotations"],
                  ["Clinched", "clinched"],
                  ["Clients Lost", "clientsLost"],
                ].map(([label, key]) => (
                  <tr key={key}>
                    <td>{label}</td>
                    {report.fyTrend.map((item) => (
                      <td key={`${key}-${item.monthNumber}-${item.year}`}>
                        {formatNumber(item[key])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="report-section-title">Client Visits</h3>

          <div className="report-table-wrapper">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Meeting</th>
                  <th>Type</th>
                   <th>Time Spent</th>
    <th>Clinched Business</th>
                </tr>
              </thead>
              <tbody>
                {report.clientVisits.length ? (
                  report.clientVisits.map((item, index) => (
                    <tr key={item.checkInID || index}>
                      <td>{formatDate(item.date)}</td>
                      <td>{item.customer || "—"}</td>
                      <td>{item.meeting || "—"}</td>
                      <td>{item.type || "—"}</td>
                         <td>{item.timeSpent || "—"}</td>
    <td>{formatCurrency(item.clinchedBusiness || 0)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6">No client visits found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <h3 className="report-section-title">
            PCLs — New This Month
          </h3>

          <div className="report-table-wrapper">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Location</th>
                  <th>Industry</th>
                  <th>Stage</th>
                </tr>
              </thead>
              <tbody>
                {report.newPCLs.length ? (
                  report.newPCLs.map((item, index) => (
                    <tr key={item.pclID || index}>
                      <td>{formatDate(item.date)}</td>
                      <td>{item.customer || "—"}</td>
                      <td>{item.location || "—"}</td>
                      <td>{item.industry || "—"}</td>
                      <td>{item.stage || "—"}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5">No new PCLs found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <h3 className="report-section-title">Quotations</h3>

          <div className="report-table-wrapper">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Location</th>
                  <th>Industry</th>
                  <th>Stage</th>
                </tr>
              </thead>
              <tbody>
                {report.quotations.length ? (
                  report.quotations.map((item, index) => (
                    <tr key={item.quotationNo || index}>
                      <td>{item.date || "—"}</td>
                      <td>{item.customer || "—"}</td>
                      <td>{item.location || "—"}</td>
                      <td>{item.industry || "—"}</td>
                      <td>{item.stage || "—"}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5">No quotations found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default MonthlyReportCard;
