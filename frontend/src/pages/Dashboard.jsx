
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import * as XLSX from "xlsx";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ScatterChart,
  Scatter,
  ZAxis,
  Cell,
   
} from "recharts";
import {
  Users,
  MapPin,
  Clock,
  IndianRupee,
  FileCheck,
  Percent,
  RefreshCw,
  AlertCircle,
   TrendingUp,
  TrendingDown,
  Minus,
  Download,
} from "lucide-react";
import "./DashboardPage.css";

const API_URL =
  import.meta.env.VITE_BASE_URL || "http://localhost:5000";

const STATUS_COLORS = {
  Approved: "#16a34a",
  "Pending for approval": "#eab308",
  Rejected: "#dc2626",
  Clinched: "#2563eb",
  Draft: "#64748b",
  Active: "#8b5cf6",
  Rework: "#f97316",
};

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

const formatLakhs = (value) =>
  `₹${formatNumber(value)} L`;

const formatRupees = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;

const formatQoQ = (value) => {
  if (value === null || value === undefined) return "—";

  const formatted = formatNumber(Math.abs(value));

  if (value > 0) return `+${formatted}%`;
  if (value < 0) return `-${formatted}%`;

  return "0%";
};

const formatDuration = (minutes) => {
  const totalMinutes = Math.round(Number(minutes) || 0);
  const hours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;

  if (hours > 0 && remainingMinutes > 0) {
    return `${hours}h ${remainingMinutes}m`;
  }

  if (hours > 0) return `${hours}h`;

  return `${remainingMinutes}m`;
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [financialYear, setFinancialYear] = useState("2026-27");
  const [quarter, setQuarter] = useState("ALL");
  const [bd, setBd] = useState("ALL");
  const [region, setRegion] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
const [toDate, setToDate] = useState("");

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        `${API_URL}/api/dashboard`,
        {
          params: {
            financialYear,
            quarter,
            region,
            bd,
             fromDate: fromDate || undefined,
  toDate: toDate || undefined,
          },
        }
      );

      if (response.data?.success) {
        setDashboard(response.data.dashboard);
      } else {
        setError("Unable to fetch dashboard data.");
      }
    } catch (err) {
      console.error("Dashboard API error:", err);
      setError(
        err.response?.data?.message ||
          "Unable to connect to the dashboard API."
      );
    } finally {
      setLoading(false);
    }
  };

  const exportWatchlistToExcel = () => {
  const exportData = (watchlist || []).map((item, index) => ({
    "S.No.": index + 1,
    "BD Name": item.employeeName,
    "Employee Reg No": item.employeeRegNo,
    "Visits": item.visits,
    "ULM %": item.ulmPercentage ?? "N/A",
    "Revenue (₹)": item.revenue,
    "Target (₹)": item.target,
    "Revenue Achievement %": item.revenueAchievementPercentage,
    "New PCLs": item.newPCLs,
    "Quotations": item.quotations,
    "Wins": item.wins,
    "Clinched": item.clinched,
    "Lost": item.lost,
    "Score":
  item.score === null || item.score === undefined
    ? "N/A"
    : `${item.score}%`,
    "QoQ": item.qoq ?? "N/A",
    "Signal": item.signal || "N/A",
  }));

  const worksheet = XLSX.utils.json_to_sheet(exportData);
  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(workbook, worksheet, "BD Watchlist");

  XLSX.writeFile(workbook, "BD_Watchlist.xlsx");
};

  useEffect(() => {
  fetchDashboard();
}, [financialYear, quarter, region, bd, fromDate, toDate]);

  if (loading && !dashboard) {
    return (
      <div className="bd-dashboard-loading">
        <RefreshCw className="loading-icon" size={28} />
        <p>Loading BD Management Dashboard...</p>
      </div>
    );
  }

  if (error && !dashboard) {
    return (
      <div className="bd-dashboard-error">
        <AlertCircle size={25} />
        <p>{error}</p>
        <button onClick={fetchDashboard}>Retry</button>
      </div>
    );
  }

  if (!dashboard) return null;

  const {
    filters,
    kpis,
    watchlist,
    monthlyBusinessTrend,
    monthlyActivityTrend,
     leadsByIndustry,
    effortVsResult,
    approvalStatus,
      leadToWinFunnel,
      hoursOnSiteByAccount,
    
  } = dashboard;

  const approvalChartData = approvalStatus.byBD.map((item) => ({
    employeeName: item.employeeName,
    ...item.statuses,
  }));

  const approvalCategories = approvalStatus.categories;
  const leadToWinData = [
  {
    stage: "Leads Logged",
    count: leadToWinFunnel?.leadsLogged || 0,
    fill: "#38bdf8",
  },
  {
    stage: "Accounts Visited",
    count: leadToWinFunnel?.accountsVisited || 0,
    fill: "#a78bfa",
  },
  {
    stage: "Quotations Raised",
    count: leadToWinFunnel?.quotationsRaised || 0,
    fill: "#fbbf24",
  },
  {
    stage: "Quotations Approved",
    count: leadToWinFunnel?.quotationsApproved || 0,
    fill: "#34d399",
  },
  {
    stage: "Quotations Clinched",
    count: leadToWinFunnel?.quotationsClinched || 0,
    fill: "#2563eb",
  },
];

const hoursOnSiteData = hoursOnSiteByAccount || [];
  

  return (
    <div className="bd-dashboard">
      {}
      <div className="bd-dashboard-heading">
        <div>
          <h1>BD Management Dashboard</h1>
          <p>Business Development Performance Overview</p>
        </div>

        <button
          className="bd-refresh-button"
          onClick={fetchDashboard}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {}
      <section className="bd-filter-section">
        <div className="bd-filter">
          <label>Financial Year</label>
          <select
            value={financialYear}
            onChange={(e) => setFinancialYear(e.target.value)}
          >
            <option value="2026-27">FY 2026-27</option>
          </select>
        </div>

        <div className="bd-filter">
  <label>Region</label>
  <select
    value={region}
    onChange={(e) => {
      setRegion(e.target.value);
      setBd("ALL");
    }}
  >
    <option value="ALL">All Regions</option>

    {filters.availableRegions.map((regionName) => (
      <option key={regionName} value={regionName}>
        {regionName}
      </option>
    ))}
  </select>
</div>

        <div className="bd-filter">
          <label>Quarter</label>
          <select
            value={quarter}
            onChange={(e) => setQuarter(e.target.value)}
          >
            <option value="ALL">All Quarters</option>
            <option value="Q1">Q1 (Apr - Jun)</option>
            <option value="Q2">Q2 (Jul - Sep)</option>
            <option value="Q3">Q3 (Oct - Dec)</option>
            <option value="Q4">Q4 (Jan - Mar)</option>
          </select>
        </div>

        <div className="bd-filter">
  <label>From Date</label>
  <input
    type="date"
    value={fromDate}
    onChange={(e) => setFromDate(e.target.value)}
    max={toDate || undefined}
  />
</div>

<div className="bd-filter">
  <label>To Date</label>
  <input
    type="date"
    value={toDate}
    onChange={(e) => setToDate(e.target.value)}
    min={fromDate || undefined}
  />
</div>



        <div className="bd-filter">
          <label>Business Development</label>
          <select
            value={bd}
            onChange={(e) => setBd(e.target.value)}
          >
            <option value="ALL">All BDs</option>
            {filters.availableBDs.map((employee) => (
              <option
                key={employee.employeeRegNo}
                value={employee.employeeRegNo}
              >
                {employee.employeeName}
              </option>
            ))}
          </select>
        </div>
      </section>

      {error && (
        <div className="bd-inline-error">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {}
       <section className="bd-kpi-grid">
       
      <KpiCard
  title="Total BDs"
  value={formatNumber(kpis.totalBDs)}
  icon={<Users />}
  color="blue"
  clickable={bd !== "ALL"}
  onClick={() => {
    if (bd !== "ALL") {
      navigate(`/monthly-report-card/${encodeURIComponent(bd)}`);
    }
  }}
/>

        <KpiCard
          title="Visits"
          value={formatNumber(kpis.visits)}
          icon={<MapPin />}
          color="purple"
        />

        <KpiCard
          title="Total Hours"
          value={formatNumber(kpis.hours)}
          icon={<Clock />}
          color="orange"
        />

        <KpiCard
          title="Business Clinched"
          value={formatLakhs(kpis.businessLakhs)}
          icon={<IndianRupee />}
          color="green"
        />

        <KpiCard
          title="Approved"
          value={formatNumber(kpis.approved)}
          icon={<FileCheck />}
          color="cyan"
        />

        <KpiCard
          title="Conversion"
          value={`${formatNumber(kpis.conversionPercentage)}%`}
          icon={<Percent />}
          color="pink"
        />
      </section>

      {}
      <section className="bd-panel">
       <div className="bd-panel-heading bd-watchlist-heading">
  <div>
    <h2>BD Watchlist</h2>
    <p>Performance ranked by business clinched</p>
  </div>

  <button
    className="bd-export-button"
    onClick={exportWatchlistToExcel}
    disabled={!watchlist?.length}
  >
    <Download size={16} />
    Export to Excel
  </button>
</div>

        <div className="bd-table-wrapper bd-watchlist-table-wrapper">
          <table className="bd-table bd-watchlist-table">
           <thead>
  <tr>
    <th>BD Name</th>
    <th>Visits</th>
    <th>ULM%</th>
    <th>Revenue vs Target</th>
    <th>New PCLs</th>
    <th>Quotations</th>
    <th>Wins</th>
    <th>Clinched</th>
    <th>Lost</th>
    <th>Score</th>
    <th>QoQ</th>
    <th>Trends</th>
    <th>Signal</th>
    <th>Report Card</th>
  </tr>
</thead>

            {/* <tbody>
              {watchlist.map((item, index) => (
                <tr key={item.employeeRegNo}>
                  <td>{index + 1}</td>
                  <td className="bd-employee-name">
                    {item.employeeName}
                    <small>{item.employeeRegNo}</small>
                  </td>
                  <td>{formatNumber(item.visits)}</td>
                  <td>{formatNumber(item.hours)}</td>
                  <td>{formatNumber(item.hoursPerVisit)}</td>
                  <td className="bd-business-value">
                    {formatNumber(item.business)}
                  </td>
                  <td>{formatNumber(item.approved)}</td>
                  <td>{formatNumber(item.conversionPercentage)}%</td>
                </tr>
              ))}

              {watchlist.length === 0 && (
                <tr>
                  <td colSpan="8" className="bd-empty">
                    No BD records found.
                  </td>
                </tr>
              )}
            </tbody> */}

            {/* <tbody>
  {watchlist.map((item) => (
    <tr key={item.employeeRegNo}>
      <td className="bd-employee-name">
        {item.employeeName}
        <small>{item.employeeRegNo}</small>
      </td>
      <td>{formatNumber(item.visits)}</td>
      <td>{formatNumber(item.hours)}</td>
      <td>{formatNumber(item.hoursPerVisit)}</td>
      <td className="bd-business-value">
        {formatNumber(item.business)}
      </td>
      <td>{formatNumber(item.approved)}</td>
      <td>{formatNumber(item.conversionPercentage)}%</td>
      <td>—</td>
      <td>—</td>
      <td>—</td>
    </tr>
  ))}

  {watchlist.length === 0 && (
    <tr>
      <td colSpan="10" className="bd-empty">
        No BD records found.
      </td>
    </tr>
  )}
</tbody> */}


<tbody>
  {watchlist.map((item) => (
    <tr key={item.employeeRegNo}>
      <td className="bd-employee-name">
        {item.employeeName}
        <small>{item.employeeRegNo}</small>
      </td>

      <td>{formatNumber(item.visits)}</td>

      <td>
        {item.ulmPercentage === null ||
        item.ulmPercentage === undefined
          ? "—"
          : `${formatNumber(item.ulmPercentage)}%`}
      </td>

      <td>
        <div>
          <strong>{formatRupees(item.revenue)}</strong>
          <small style={{ display: "block" }}>
            Target: {formatRupees(item.target)}
          </small>
          <small style={{ display: "block" }}>
            {formatNumber(item.revenueAchievementPercentage)}% achieved
          </small>
        </div>
      </td>

      <td>{formatNumber(item.newPCLs)}</td>
      <td>{formatNumber(item.quotations)}</td>
      <td>{formatNumber(item.wins)}</td>
      <td>{formatNumber(item.clinched)}</td>
      <td>{formatNumber(item.lost)}</td>

      <td>
  {item.score === null || item.score === undefined
    ? "N/A"
    : `${formatNumber(item.score)}%`}
</td>

      <td
        className={
          item.qoq > 0
            ? "bd-qoq-positive"
            : item.qoq < 0
            ? "bd-qoq-negative"
            : "bd-qoq-neutral"
        }
      >
        {formatQoQ(item.qoq)}
      </td>

      <td>
        {item.trendDirection === "up" && (
          <span className="bd-trend-up" title="Business increased">
            <TrendingUp size={26} />
          </span>
        )}

        {item.trendDirection === "down" && (
          <span className="bd-trend-down" title="Business decreased">
            <TrendingDown size={26} />
          </span>
        )}

        {item.trendDirection === "stable" && (
          <span className="bd-trend-stable" title="No change">
            <Minus size={19} />
          </span>
        )}

        {(!item.trendDirection ||
          item.trendDirection === "na") && "—"}
      </td>

      <td>
        <span
          className={`bd-signal ${
            item.signal === "Strong"
              ? "strong"
              : item.signal === "Weak"
              ? "weak"
              : "na"
          }`}
        >
          {item.signal || "N/A"}
        </span>
      </td>

      <td>
        <button
          className="bd-report-card-button"
          onClick={() =>
            navigate(
              `/monthly-report-card/${encodeURIComponent(
                item.employeeRegNo
              )}`
            )
          }
        >
          View Report
        </button>
      </td>
    </tr>
  ))}

  {watchlist.length === 0 && (
    <tr>
      <td colSpan="14" className="bd-empty">
        No BD records found.
      </td>
    </tr>
  )}
</tbody>

          </table>
        </div>
      </section>

      
{}
{}
<div className="bd-dual-chart-grid">

<section className="bd-panel">
  <div className="bd-panel-heading">
    <div>
      <h2>Team Business Clinched</h2>
      <p>Monthly business revenue (₹ Lakhs) with 3-month moving average</p>
    </div>
  </div>

  <div className="bd-chart bd-business-trend-chart">
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={monthlyBusinessTrend}
        margin={{ top: 15, right: 25, left: 15, bottom: 15 }}
      >
        <CartesianGrid
          stroke="#374151"
          strokeDasharray="4 5"
          vertical={false}
        />

        <XAxis
          dataKey="month"
          stroke="#94a3b8"
          tick={{ fill: "#cbd5e1", fontSize: 12 }}
          tickLine={false}
          axisLine={{ stroke: "#475569" }}
          label={{
            value: "Month",
            position: "insideBottom",
            offset: -8,
            fill: "#cbd5e1",
          }}
        />

        <YAxis
          stroke="#94a3b8"
          tick={{ fill: "#cbd5e1", fontSize: 12 }}
          tickFormatter={formatNumber}
          tickLine={false}
          axisLine={false}
          label={{
            value: "Business Revenue (₹ Lakhs)",
            angle: -90,
            position: "insideLeft",
            fill: "#cbd5e1",
            style: { textAnchor: "middle" },
          }}
        />

        <Tooltip
          contentStyle={{
            backgroundColor: "#111827",
            border: "1px solid #374151",
            borderRadius: "10px",
            color: "#f8fafc",
          }}
          labelStyle={{
            color: "#f8fafc",
            fontWeight: 600,
          }}
          formatter={(value, name) => [
            `₹${formatNumber(Number(value))} L`,
            name,
          ]}
        />

        <Legend
          verticalAlign="top"
          align="center"
          wrapperStyle={{ paddingBottom: "18px" }}
        />

        {}
        <Line
          type="monotone"
          dataKey="revenue"
          name="Monthly Business Clinched (₹L)"
          stroke="#38bdf8"
          strokeWidth={3.5}
          dot={{
            r: 4,
            fill: "#38bdf8",
            stroke: "#0f172a",
            strokeWidth: 2,
          }}
          activeDot={{
            r: 8,
            fill: "#38bdf8",
            stroke: "#bae6fd",
            strokeWidth: 3,
          }}
          connectNulls
          isAnimationActive
          animationDuration={1800}
          animationEasing="ease-out"
        />

        {}
        <Line
          type="monotone"
          dataKey="movingAverage"
          name="3-Month Moving Average (₹L)"
          stroke="#fbbf24"
          strokeWidth={2.5}
          strokeDasharray="7 5"
          dot={false}
          activeDot={{
            r: 6,
            fill: "#fbbf24",
            stroke: "#fef3c7",
            strokeWidth: 2,
          }}
          connectNulls
          isAnimationActive
          animationDuration={2200}
          animationEasing="ease-out"
        />
      </LineChart>
    </ResponsiveContainer>
  </div>
</section>


  {}
  <section className="bd-panel">
    <div className="bd-panel-heading">
      <div>
        <h2>Monthly Revenue Won vs Target</h2>
        <p>Actual monthly revenue compared with monthly target (₹ Lakhs)</p>
      </div>
    </div>

    <div className="bd-chart bd-business-trend-chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={monthlyBusinessTrend || []}
          margin={{ top: 15, right: 25, left: 15, bottom: 15 }}
        >
          <CartesianGrid
            stroke="#374151"
            strokeDasharray="4 5"
            vertical={false}
          />

          <XAxis
            dataKey="month"
            stroke="#94a3b8"
            tick={{ fill: "#cbd5e1", fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: "#475569" }}
          />

          <YAxis
            stroke="#94a3b8"
            tick={{ fill: "#cbd5e1", fontSize: 12 }}
            tickFormatter={formatNumber}
            tickLine={false}
            axisLine={false}
          />

          <Tooltip
            contentStyle={{
              backgroundColor: "#111827",
              border: "1px solid #374151",
              borderRadius: "10px",
              color: "#f8fafc",
            }}
            labelStyle={{
              color: "#f8fafc",
              fontWeight: 600,
            }}
            formatter={(value, name) => [
              `₹${formatNumber(Number(value))} L`,
              name,
            ]}
          />

          <Legend
            verticalAlign="top"
            align="center"
            wrapperStyle={{ paddingBottom: "18px" }}
          />

          <Line
            type="monotone"
            dataKey="revenue"
            name="Revenue Won (₹L)"
            stroke="#38bdf8"
            strokeWidth={3}
            dot={{ r: 4, fill: "#38bdf8" }}
            activeDot={{ r: 7 }}
            connectNulls
          />

          <Line
            type="monotone"
            dataKey="monthlyTarget"
            name="Monthly Target (₹L)"
            stroke="#f87171"
            strokeWidth={2.5}
            strokeDasharray="7 5"
            dot={false}
            activeDot={{ r: 6 }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  </section>
</div>


     
{}
<div className="bd-dual-chart-grid">

  
{}
<section className="bd-panel">
  <div className="bd-panel-heading">
    <div>
      <h2>Effort vs Result</h2>
      <p>Client visit hours compared with business clinched</p>
    </div>
  </div>

  <div className="bd-chart bd-effort-chart">
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart
        margin={{ top: 15, right: 20, bottom: 15, left: 10 }}
      >
        <CartesianGrid
          stroke="#475569"
          strokeDasharray="4 5"
          opacity={0.4}
        />

        <XAxis
          type="number"
          dataKey="hours"
          name="Stay Hours"
          stroke="#94a3b8"
          tick={{ fill: "#cbd5e1", fontSize: 10 }}
          tickLine={false}
          axisLine={{ stroke: "#475569" }}
          label={{
            value: "Total Stay Hours",
            position: "insideBottom",
            offset: -8,
            fill: "#cbd5e1",
            fontSize: 11,
          }}
        />

        <YAxis
          type="number"
          dataKey="business"
          name="Business"
          tickFormatter={formatNumber}
          stroke="#94a3b8"
          tick={{ fill: "#cbd5e1", fontSize: 10 }}
          tickLine={false}
          axisLine={false}
          label={{
            value: "Business (₹L)",
            angle: -90,
            position: "insideLeft",
            fill: "#cbd5e1",
            fontSize: 11,
          }}
        />

        <ZAxis range={[100, 100]} />

        <Tooltip
          cursor={{
            stroke: "#94a3b8",
            strokeDasharray: "4 4",
          }}
          content={({ active, payload }) => {
            if (active && payload && payload.length) {
              const item = payload[0].payload;

              return (
                <div className="bd-effort-tooltip">
                  <strong>{item.employeeName}</strong>

                  <div>
                    <span>Stay Hours</span>
                    <b>{formatNumber(item.hours)}</b>
                  </div>

                  <div>
                    <span>Business Clinched</span>
                    <b>₹{formatNumber(item.business)} L</b>
                  </div>
                </div>
              );
            }

            return null;
          }}
        />

        {(() => {
          const colors = [
            "#38bdf8",
            "#a78bfa",
            "#34d399",
            "#fbbf24",
            "#fb7185",
            "#22d3ee",
            "#c084fc",
            "#f97316",
            "#4ade80",
            "#818cf8",
            "#e879f9",
            "#facc15",
          ];

          return effortVsResult.map((item, index) => (
            <Scatter
              key={item.employeeRegNo}
              name={item.employeeName}
              data={[item]}
              fill={colors[index % colors.length]}
            />
          ));
        })()}
      </ScatterChart>
    </ResponsiveContainer>
  </div>

  <div className="bd-scatter-legend">
    {effortVsResult.map((item, index) => {
      const colors = [
        "#38bdf8",
        "#a78bfa",
        "#34d399",
        "#fbbf24",
        "#fb7185",
        "#22d3ee",
        "#c084fc",
        "#f97316",
        "#4ade80",
        "#818cf8",
        "#e879f9",
        "#facc15",
      ];

      return (
        <span key={item.employeeRegNo}>
          <i
            style={{
              backgroundColor: colors[index % colors.length],
            }}
          />
          {item.employeeName}
        </span>
      );
    })}
  </div>
</section>


  {}
  <section className="bd-panel">
    <div className="bd-panel-heading">
      <div>
        <h2>Approval Status by BD</h2>
        <p>Quotation distribution across all status categories</p>
      </div>
    </div>

    
<div className="bd-chart bd-approval-chart">
  <ResponsiveContainer width="100%" height="100%">
    <BarChart
      data={approvalChartData}
      layout="vertical"
      barCategoryGap="35%"
      barGap={3}
      margin={{ top: 8, right: 15, left: 5, bottom: 8 }}
    >
      <CartesianGrid
        stroke="#475569"
        strokeDasharray="3 5"
        horizontal={false}
        vertical={true}
        opacity={0.45}
      />

      <XAxis
        type="number"
        tick={{ fill: "#94a3b8", fontSize: 10 }}
        axisLine={false}
        tickLine={false}
      />

      <YAxis
        type="category"
        dataKey="employeeName"
        width={105}
        tick={{
          fill: "#cbd5e1",
          fontSize: 9,
          fontWeight: 500,
        }}
        axisLine={false}
        tickLine={false}
      />

      <Tooltip
        cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
        contentStyle={{
          backgroundColor: "#111827",
          border: "1px solid #334155",
          borderRadius: "10px",
          color: "#f8fafc",
          fontSize: "12px",
          boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
        }}
        itemStyle={{ padding: "2px 0" }}
      />

      <Legend
        verticalAlign="bottom"
        align="center"
        iconType="circle"
        iconSize={8}
        wrapperStyle={{
          fontSize: "10px",
          paddingTop: "12px",
        }}
      />

      {approvalCategories.map((status) => (
        <Bar
          key={status}
          dataKey={status}
          stackId="approval"
          fill={STATUS_COLORS[status]}
          name={status}
          barSize={11}
          radius={[4, 4, 4, 4]}
        />
      ))}
    </BarChart>
  </ResponsiveContainer>
</div>

  </section>

</div>


      {}
      


{}
<div className="bd-dual-chart-grid">

  {}
  <section className="bd-panel">
    <div className="bd-panel-heading">
      <div>
        <h2>Monthly Business Development Performance</h2>
        <p>Monthly comparison of visits, leads and quotations</p>
      </div>
    </div>

    <div className="bd-chart bd-scorecard-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={monthlyActivityTrend || []}
          margin={{ top: 15, right: 15, left: 5, bottom: 20 }}
          barCategoryGap="25%"
          barGap={5}
        >
          <CartesianGrid
            stroke="#374151"
            strokeDasharray="4 5"
            vertical={false}
          />

          <XAxis
            dataKey="month"
            stroke="#94a3b8"
            tick={{ fill: "#cbd5e1", fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: "#475569" }}
          />

          <YAxis
            allowDecimals={false}
            stroke="#94a3b8"
            tick={{ fill: "#cbd5e1", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            label={{
              value: "Count",
              angle: -90,
              position: "insideLeft",
              fill: "#cbd5e1",
              style: { textAnchor: "middle" },
            }}
          />

          <Tooltip
            contentStyle={{
              backgroundColor: "#111827",
              border: "1px solid #374151",
              borderRadius: "10px",
              color: "#f8fafc",
            }}
            labelStyle={{
              color: "#f8fafc",
              fontWeight: 600,
            }}
            formatter={(value, name) => [
              formatNumber(value),
              name,
            ]}
          />

          <Legend
            verticalAlign="top"
            align="center"
            wrapperStyle={{ paddingBottom: "18px" }}
          />

          <Bar
            dataKey="visits"
            name="Visits"
            fill="#a78bfa"
            barSize={18}
            radius={[5, 5, 0, 0]}
            animationDuration={1200}
          />

          <Bar
            dataKey="leads"
            name="Leads"
            fill="#38bdf8"
            barSize={18}
            radius={[5, 5, 0, 0]}
            animationDuration={1500}
          />

          <Bar
            dataKey="quotations"
            name="Quotations"
            fill="#34d399"
            barSize={18}
            radius={[5, 5, 0, 0]}
            animationDuration={1800}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </section>

  {}
 
  {}
  <section className="bd-panel">
    <div className="bd-panel-heading">
      <div>
        <h2>Leads by Industry</h2>
        <p>All leads compared with leads having quotation values</p>
      </div>
    </div>

    <div
      className="bd-chart bd-scorecard-chart bd-industry-chart"
      style={{
        height: `${Math.max(440, (leadsByIndustry?.length || 0) * 48 + 100)}px`,
      }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={leadsByIndustry || []}
          layout="vertical"
          margin={{ top: 15, right: 25, left: 15, bottom: 15 }}
          barCategoryGap="25%"
          barGap={5}
        >
          <CartesianGrid
            stroke="#374151"
            strokeDasharray="4 5"
            horizontal={false}
            vertical={true}
          />

          <XAxis
            type="number"
            allowDecimals={false}
            stroke="#94a3b8"
            tick={{ fill: "#cbd5e1", fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "#475569" }}
            label={{
              value: "Number of Leads",
              position: "insideBottom",
              offset: -8,
              fill: "#cbd5e1",
            }}
          />

          <YAxis
            type="category"
            dataKey="industry"
            width={125}
            interval={0}
            tick={{
              fill: "#cbd5e1",
              fontSize: 11,
            }}
            tickLine={false}
            axisLine={false}
          />

          <Tooltip
            cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
            contentStyle={{
              backgroundColor: "#111827",
              border: "1px solid #374151",
              borderRadius: "10px",
              color: "#f8fafc",
            }}
            labelStyle={{
              color: "#f8fafc",
              fontWeight: 600,
            }}
            formatter={(value, name) => [
              formatNumber(value),
              name,
            ]}
          />

          <Legend
            verticalAlign="top"
            align="center"
            wrapperStyle={{ paddingBottom: "18px" }}
          />

          <Bar
            dataKey="allLeads"
            name="All Leads"
            fill="#38bdf8"
            barSize={14}
            radius={[0, 5, 5, 0]}
            animationDuration={1200}
          />

          <Bar
            dataKey="leadsWithQuoteValues"
            name="Leads with Quote Values"
            fill="#34d399"
            barSize={14}
            radius={[0, 5, 5, 0]}
            animationDuration={1500}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </section>


  </div>

 
<div className="bd-dual-chart-grid">

  {/* LEAD TO WIN FUNNEL */}
  <section className="bd-panel">
    <div className="bd-panel-header">
      <div>
        <h3>Lead to Win Funnel</h3>
        <p>Movement from leads logged to quotations clinched</p>
      </div>
    </div>

    <div className="bd-chart">
      {leadToWinData.length > 0 ? (
        <ResponsiveContainer width="100%" height={380}>
          <BarChart
            data={leadToWinData}
            layout="vertical"
            margin={{ top: 10, right: 25, left: 15, bottom: 10 }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" allowDecimals={false} />
            <YAxis
              type="category"
              dataKey="stage"
              width={145}
              tick={{ fontSize: 12 }}
            />
            <Tooltip />
            <Bar dataKey="count" radius={[0, 5, 5, 0]}>
              {leadToWinData.map((entry, index) => (
                <Cell
                  key={`funnel-${index}`}
                  fill={entry.fill || "#38bdf8"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <p className="bd-empty-state">No funnel data available.</p>
      )}
    </div>
  </section>

  {/* HOURS ON SITE BY ACCOUNT */}
  <section className="bd-panel">
    <div className="bd-panel-header">
      <div>
        <h3>Hours on Site by Account</h3>
        <p>Top 12 accounts by total time spent on site</p>
      </div>
    </div>

    <div className="bd-hours-account-chart">
      {hoursOnSiteData.length > 0 ? (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={hoursOnSiteData}
            layout="vertical"
            margin={{ top: 10, right: 25, left: 10, bottom: 10 }}
          >
            <CartesianGrid strokeDasharray="3 3" />

            <XAxis
              type="number"
              tickFormatter={formatNumber}
              label={{
                value: "Total Hours on Site",
                position: "insideBottom",
                offset: -5,
              }}
            />

            <YAxis
              type="category"
              dataKey="customerName"
              width={190}
              interval={0}
              tick={({ x, y, payload }) => {
                const account = hoursOnSiteData.find(
                  (item) => item.customerName === payload.value
                );

                return (
                  <g>
                    <text
                      x={x}
                      y={y - 5}
                      textAnchor="end"
                      fill="currentColor"
                      fontSize={11}
                    >
                      {payload.value.length > 25
                        ? `${payload.value.substring(0, 25)}...`
                        : payload.value}
                    </text>

                    <text
                      x={x}
                      y={y + 10}
                      textAnchor="end"
                      fill="#94a3b8"
                      fontSize={10}
                    >
                      Avg/visit: {formatDuration(account?.averageMinutesPerVisit)}
                    </text>
                  </g>
                );
              }}
            />

            <Tooltip
              formatter={(value, name, props) => {
                const account = props.payload;

                if (name === "totalHours") {
                  return [
                    `${Number(value).toFixed(2)} hours`,
                    "Total time",
                  ];
                }

                return [value, name];
              }}
              labelFormatter={(label) => `Account: ${label}`}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;

                const account = payload[0].payload;

                return (
                  <div className="bd-custom-tooltip">
                    <strong>{label}</strong>
                    <p>Total hours: {account.totalHours}</p>
                    <p>Total visits: {account.totalVisits}</p>
                    <p>
                      Average per visit:{" "}
                      {formatDuration(account.averageMinutesPerVisit)}
                    </p>
                  </div>
                );
              }}
            />

            <Bar
              dataKey="totalHours"
              name="Total Hours"
              fill="#38bdf8"
              radius={[0, 5, 5, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <p className="bd-empty-state">
          No account-wise site hours available.
        </p>
      )}
    </div>
  </section>

</div>

    </div>
  );
};






// const KpiCard = ({ title, value, icon, color }) => (
//   <div className={`bd-kpi-card ${color}`}>
//     <div className="bd-kpi-info">
//       <p>{title}</p>
//       <h3>{value}</h3>
//     </div>
//     <div className="bd-kpi-icon">{icon}</div>
//   </div>
// );

const KpiCard = ({ title, value, icon, color, onClick, clickable = false }) => (
  <div
    className={`bd-kpi-card ${color} ${clickable ? "clickable" : ""}`}
    onClick={onClick}
    role={clickable ? "button" : undefined}
    tabIndex={clickable ? 0 : undefined}
  >
    <div className="bd-kpi-info">
      <p>{title}</p>
      <h3>{value}</h3>
    </div>
    <div className="bd-kpi-icon">{icon}</div>
  </div>
);

// const ScoreCard = ({ title, good, bad, unit, pending }) => (
//   <div className="bd-scorecard">
//     <h3>{title}</h3>

//     {pending === true ? (
//       <div className="bd-score-pending">
//         Awaiting definition
//       </div>
//     ) : (
//       <>
//         <div className="bd-score-values">
//           <div className="good">
//             <span>Good</span>
//             <strong>{good ?? 0}</strong>
//           </div>
//           <div className="bad">
//             <span>Bad</span>
//             <strong>{bad ?? 0}</strong>
//           </div>
//         </div>

//         {unit && <small>{unit}</small>}

//         {pending > 0 && (
//           <small>{pending} without configured target</small>
//         )}
//       </>
//     )}
//   </div>
// );

export default Dashboard;
