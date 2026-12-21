
//import { useEffect, useState } from "react";
import { Fragment, useEffect, useState } from "react";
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

const QUARTER_MONTHS = {
  Q1: ["April", "May", "June"],
  Q2: ["July", "August", "September"],
  Q3: ["October", "November", "December"],
  Q4: ["January", "February", "March"],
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

const [employeeProfiles, setEmployeeProfiles] = useState([]);
const [monthlyReport, setMonthlyReport] = useState([]);
const [monthlyReportLoading, setMonthlyReportLoading] = useState(false);
const [monthlyReportError, setMonthlyReportError] = useState("");
const [slide7Summary, setSlide7Summary] = useState(null);
const [slide7Loading, setSlide7Loading] = useState(false);
const [slide7Error, setSlide7Error] = useState("");
const [slide11Summary, setSlide11Summary] = useState(null);
const [slide11Loading, setSlide11Loading] = useState(false);
const [slide11Error, setSlide11Error] = useState("");
const [monthlyHeadcountByMonth, setMonthlyHeadcountByMonth] = useState({});
const [monthIndex, setMonthIndex] = useState(0);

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

      // if (response.data?.success) {
      //   setDashboard(response.data.dashboard);
      // } else {
      //   setError("Unable to fetch dashboard data.");
      // }

      if (response.data?.success) {
       // console.log("Employee Profile Data:", response.data.data?.[0]);
       console.log("DASHBOARD API RESPONSE:", response.data);

console.log(
  "EMPLOYEE PROFILES:",
  response.data.data
);
  setDashboard(response.data.dashboard);

  setEmployeeProfiles(
    Array.isArray(response.data.data)
      ? response.data.data
      : []
  );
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




const exportBDPerformanceTracker = async () => {
  try {
    const response = await axios.get(
      `${API_URL}/api/dashboard/bd-performance-tracker`
    );

    if (!response.data?.success) {
      alert("Unable to fetch BD Performance Tracker data.");
      return;
    }

    const {
      employees = [],
      commercials = [],
      pcls = [],
      checkIns = [],
    } = response.data.data || {};

    const workbook = XLSX.utils.book_new();

    

    const toNumber = (value) => {
      const number = Number(String(value ?? "").replace(/,/g, ""));
      return Number.isFinite(number) ? number : 0;
    };

    const hasValue = (value) =>
      value !== null &&
      value !== undefined &&
      String(value).trim() !== "";

    const parseDate = (value) => {
      if (!hasValue(value)) return null;

      const date = new Date(value);

      return Number.isNaN(date.getTime()) ? null : date;
    };

    const monthNames = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];

    const getMonthNumber = (value) => {
      if (!hasValue(value)) return null;

      const numeric = Number(value);

      if (numeric >= 1 && numeric <= 12) {
        return numeric;
      }

      const index = monthNames.findIndex(
        (month) =>
          month.toLowerCase() === String(value).toLowerCase().slice(0, 3)
      );

      return index >= 0 ? index + 1 : null;
    };

    const getMonthPeriod = (year, month) => {
      if (!year || !month) return null;

      return {
        start: new Date(Date.UTC(year, month - 1, 1)),
        end: new Date(Date.UTC(year, month, 0, 23, 59, 59)),
      };
    };

    const getDatePeriod = (value) => {
      const date = parseDate(value);
      if (!date) return null;

      const start = new Date(date);
      const end = new Date(date);

      start.setUTCHours(0, 0, 0, 0);
      end.setUTCHours(23, 59, 59, 999);

      return { start, end };
    };

    const fyStartYear = Number(financialYear.split("-")[0]);
    const fyStart = new Date(Date.UTC(fyStartYear, 3, 1));
    const fyEnd = new Date(Date.UTC(fyStartYear + 1, 2, 31, 23, 59, 59));

    const quarterMonths = {
      Q1: [4, 5, 6],
      Q2: [7, 8, 9],
      Q3: [10, 11, 12],
      Q4: [1, 2, 3],
    };

    const isPeriodAllowed = (period) => {
      if (!period) return false;

      if (period.end < fyStart || period.start > fyEnd) {
        return false;
      }

      const month = period.start.getUTCMonth() + 1;

      if (
        quarter !== "ALL" &&
        quarterMonths[quarter] &&
        !quarterMonths[quarter].includes(month)
      ) {
        return false;
      }

      if (fromDate) {
        const from = new Date(`${fromDate}T00:00:00`);
        if (period.end < from) return false;
      }

      if (toDate) {
        const to = new Date(`${toDate}T23:59:59`);
        if (period.start > to) return false;
      }

      return true;
    };

    const employeeMap = new Map(
      employees.map((employee) => [
        String(employee.EmployeeRegNo || "").toLowerCase(),
        employee,
      ])
    );

    const getEmployee = (regNo) =>
      employeeMap.get(String(regNo || "").toLowerCase());

    const getEmployeeName = (regNo, fallbackName = "") => {
      const employee = getEmployee(regNo);

      return (
        employee?.EmployeeName ||
        fallbackName ||
        ""
      );
    };

    const getEmployeeRegion = (regNo, fallbackRegion = "") => {
      const employee = getEmployee(regNo);

      if (hasValue(employee?.Region)) {
        return employee.Region;
      }

      if (hasValue(fallbackRegion)) {
        return fallbackRegion;
      }

      const matchingRecord = [
        ...commercials,
        ...pcls,
        ...checkIns,
      ].find(
        (record) =>
          String(record.EmployeeRegNo || record.RegNo || "").toLowerCase() ===
            String(regNo || "").toLowerCase() &&
          hasValue(record.Region)
      );

      return matchingRecord?.Region || "";
    };

    const matchesEmployee = (regNo, name, recordRegion = "") => {
      if (bd !== "ALL") {
        const selectedBD = String(bd).toLowerCase();

        const matchesBD =
          selectedBD === String(regNo || "").toLowerCase() ||
          selectedBD === String(getEmployeeName(regNo, name)).toLowerCase();

        if (!matchesBD) return false;
      }

      if (region !== "ALL") {
        const employeeRegion = getEmployeeRegion(regNo, recordRegion);

        if (
          String(employeeRegion).toLowerCase() !==
          String(region).toLowerCase()
        ) {
          return false;
        }
      }

      return true;
    };

    const getCommercialPeriod = (record, type) => {
      const monthValue =
        type === "clinched"
          ? record.ClinchedMonth
          : record.CreatedMonth;

      const yearValue =
        type === "clinched"
          ? record.ClinchedYear
          : record.CreatedYear;

      const month = getMonthNumber(monthValue);
      const year = Number(yearValue);

      if (!month || !year) return null;

      return getMonthPeriod(year, month);
    };

    const getCommercialMonth = (record, type) => {
      const monthValue =
        type === "clinched"
          ? record.ClinchedMonth
          : record.CreatedMonth;

      const yearValue =
        type === "clinched"
          ? record.ClinchedYear
          : record.CreatedYear;

      const month = getMonthNumber(monthValue);
      const year = Number(yearValue);

      if (!month || !year) return null;

      return `${year}-${String(month).padStart(2, "0")}`;
    };

    const isClinched = (record) =>
      hasValue(record.ClinchedMonth) &&
      hasValue(record.ClinchedYear);

    const getPCLValue = (record) =>
      toNumber(record.TotalQuotationStages);

    const getCommercialValue = (record) =>
      toNumber(record.TotalMonthlyRevenue);

    

    const filteredCommercials = commercials.filter((record) =>
      matchesEmployee(
        record.EmployeeRegNo,
        record.EmpName,
        record.Region
      )
    );

    const quotations = filteredCommercials.filter((record) => {
      const period = getCommercialPeriod(record, "created");
      return isPeriodAllowed(period);
    });

    const clinchedRecords = filteredCommercials.filter((record) => {
      if (!isClinched(record)) return false;

      const period = getCommercialPeriod(record, "clinched");
      return isPeriodAllowed(period);
    });

    const newPCLRecords = pcls.filter((record) => {
      const period = getDatePeriod(record.CreatedDate);

      return (
        isPeriodAllowed(period) &&
        matchesEmployee(record.RegNo, record.EMPName, record.Region)
      );
    });

    const visits = checkIns.filter((record) => {
      const period = getDatePeriod(record.VisitDate);

      return (
        isPeriodAllowed(period) &&
        matchesEmployee(record.RegNo, record.EMPName, record.Region)
      );
    });

    const selectedEmployees = employees.filter((employee) =>
      matchesEmployee(
        employee.EmployeeRegNo,
        employee.EmployeeName,
        employee.Region
      )
    );

    

    const months = Array.from({ length: 8 }, (_, index) => {
      const month = index + 4;
      const year = fyStartYear;

      return {
        month,
        year,
        key: `${year}-${String(month).padStart(2, "0")}`,
        label: `${monthNames[month - 1]}-${String(year).slice(-2)}`,
        period: getMonthPeriod(year, month),
      };
    });

    

    const getMonthlyData = (employee, monthInfo) => {
      const regNo = employee.EmployeeRegNo;

      const monthlyQuotes = quotations.filter(
        (record) =>
          String(record.EmployeeRegNo).toLowerCase() ===
            String(regNo).toLowerCase() &&
          getCommercialMonth(record, "created") === monthInfo.key
      );

      const monthlyWins = clinchedRecords.filter(
        (record) =>
          String(record.EmployeeRegNo).toLowerCase() ===
            String(regNo).toLowerCase() &&
          getCommercialMonth(record, "clinched") === monthInfo.key
      );

      const monthlyPCLs = newPCLRecords.filter((record) => {
        const date = parseDate(record.CreatedDate);

        return (
          String(record.RegNo).toLowerCase() ===
            String(regNo).toLowerCase() &&
          date &&
          date.getUTCFullYear() === monthInfo.year &&
          date.getUTCMonth() + 1 === monthInfo.month
        );
      });

      const monthlyVisits = visits.filter((record) => {
        const date = parseDate(record.VisitDate);

        return (
          String(record.RegNo).toLowerCase() ===
            String(regNo).toLowerCase() &&
          date &&
          date.getUTCFullYear() === monthInfo.year &&
          date.getUTCMonth() + 1 === monthInfo.month
        );
      });

      const monthlyLost = monthlyQuotes.filter(
        (record) =>
          String(record.Status || "").toLowerCase() === "lost"
      );

      const revenue = monthlyWins.reduce(
        (sum, record) => sum + getCommercialValue(record),
        0
      );

      const pipelineValue = monthlyPCLs.reduce(
        (sum, record) => sum + getPCLValue(record),
        0
      );

      const uniqueCustomers = new Set(
        monthlyVisits
          .map((record) => String(record.CustomerName || "").trim().toLowerCase())
          .filter(Boolean)
      ).size;

      const activePCLs = monthlyPCLs.filter(
        (record) =>
          String(record.ActiveInactive || "").toLowerCase() === "active"
      ).length;

      const lostValue = monthlyLost.reduce(
        (sum, record) => sum + getCommercialValue(record),
        0
      );

      return {
        quotes: monthlyQuotes,
        wins: monthlyWins,
        pcls: monthlyPCLs,
        visits: monthlyVisits,
        lost: monthlyLost,
        revenue,
        pipelineValue,
        uniqueCustomers,
        activePCLs,
        lostValue,
        quoteValue: monthlyQuotes.reduce(
          (sum, record) => sum + getCommercialValue(record),
          0
        ),
      };
    };

    

    const leaderboardHeaders = [
      "Rank",
      "Month",
      "Name",
      "RegNo",
      "Wins",
      "Wins from quotes",
      "Win HC",
      "Win Billing",
      "Win FY Value",
      "Revenue Target",
      "Revenue %",
      "Visits",
      "Unique Customers",
      "New PCL",
      "PCL Target",
      "PCL %",
      "Active PCL",
      "Pipeline Value",
      "Quotes",
      "Quote Target",
      "Quote %",
      "Quote Value",
      "Clinched",
      "Clinched Value",
      "HC Target",
      "HC %",
      "Lost",
      "Lost Value",
      "Score",
      "Email",
    ];

    const leaderboardRows = [];

    months
      .filter((monthInfo) => isPeriodAllowed(monthInfo.period))
      .forEach((monthInfo) => {
        const monthlyRows = selectedEmployees.map((employee) => {
          const data = getMonthlyData(employee, monthInfo);

          const target = toNumber(employee.MonthlyTargetValue);
          const revenuePercentage =
            target > 0 ? (data.revenue / target) * 100 : "";

          return {
            revenue: data.revenue,
            row: [
              0,
              monthInfo.label,
              employee.EmployeeName || "",
              employee.EmployeeRegNo || "",
              data.wins.length,
              "",
              "",
              data.revenue,
              "",
              target,
              revenuePercentage,
              data.visits.length,
              data.uniqueCustomers,
              data.pcls.length,
              "",
              "",
              data.activePCLs,
              data.pipelineValue,
              data.quotes.length,
              "",
              "",
              data.quoteValue,
              data.wins.length,
              data.revenue,
              hasValue(employee.HeadcountTarget)
                ? toNumber(employee.HeadcountTarget)
                : "",
              "",
              data.lost.length,
              data.lostValue,
              "",
              "",
            ],
          };
        });

        monthlyRows.sort((a, b) => b.revenue - a.revenue);

        monthlyRows.forEach((item, index) => {
          item.row[0] = index + 1;
          leaderboardRows.push(item.row);
        });
      });

    

    const trendHeaders = [
      "Metric",
      "Name",
      "Apr-26",
      "May-26",
      "Jun-26",
      "Jul-26",
      "Aug-26",
      "Sep-26",
      "Oct-26",
      "Nov-26",
    ];

    const trendRows = [];

    const trendMetrics = [
      { label: "Revenue", key: "revenue" },
      { label: "Visits", key: "visits" },
      { label: "New PCLs", key: "pcls" },
      { label: "Pipeline Value", key: "pipelineValue" },
      { label: "Quotations", key: "quotes" },
      { label: "Clinched", key: "wins" },
      { label: "Lost", key: "lost" },
    ];

    selectedEmployees.forEach((employee) => {
      trendMetrics.forEach((metric) => {
        const values = months.map((monthInfo) => {
          if (!isPeriodAllowed(monthInfo.period)) return "";

          const data = getMonthlyData(employee, monthInfo);
          const value = data[metric.key];

          if (Array.isArray(value)) return value.length;

          return value ?? "";
        });

        trendRows.push([
          metric.label,
          employee.EmployeeName || "",
          ...values,
        ]);
      });
    });

    

    const winsHeaders = [
      "BD Person",
      "Client",
      "Months",
      "Source",
      "Branch",
      "Headcount",
      "MonthlyBilling",
      "FYValue",
      "Estimated",
      "Shared",
    ];

    const winsRows = clinchedRecords.map((record) => {
      const month = getMonthNumber(record.ClinchedMonth);

      return [
        getEmployeeName(record.EmployeeRegNo, record.EmpName),
        record.Customer || "",
        month ? monthNames[month - 1] : "",
        "",
        record.Branch || "",
        "",
        getCommercialValue(record),
        "",
        "",
        "",
      ];
    });

    

    const newPCLHeaders = [
      "BD Person",
      "Created",
      "Customer",
      "Location",
      "Industry",
      "Stage",
      "Value",
      "Status",
    ];

    const newPCLRows = newPCLRecords.map((record) => [
      getEmployeeName(record.RegNo, record.EMPName),
      record.CreatedDate
        ? new Date(record.CreatedDate).toLocaleDateString("en-IN")
        : "",
      record.CustomerName || "",
      record.Location || "",
      record.IndustryName || "",
      record.OpportunityStages || "",
      getPCLValue(record),
      record.ActiveInactive || "",
    ]);

    

    const pclMovementHeaders = [
      "BD Person",
      "Customer",
      "From",
      "To",
      "Change",
      "Value",
    ];

    
    const pclMovementRows = [];

    

    const quotationsHeaders = [
      "BD Person",
      "QuoteNo",
      "Customer",
      "Branch",
      "Status",
      "Value",
    ];

    const quotationsRows = quotations.map((record) => [
      getEmployeeName(record.EmployeeRegNo, record.EmpName),
      record.QuotationNo || "",
      record.Customer || "",
      record.Branch || "",
      record.Status || "",
      getCommercialValue(record),
    ]);

    

    const clinchedHeaders = [
      "BD Person",
      "QuoteNo",
      "Customer",
      "Branch",
      "Value",
    ];

    const clinchedRows = clinchedRecords.map((record) => [
      getEmployeeName(record.EmployeeRegNo, record.EmpName),
      record.QuotationNo || "",
      record.Customer || "",
      record.Branch || "",
      getCommercialValue(record),
    ]);

    

    const addSheet = (sheetName, headers, rows) => {
      const worksheet = XLSX.utils.aoa_to_sheet([
        headers,
        ...rows,
      ]);

      worksheet["!cols"] = headers.map((header) => ({
        wch: Math.max(String(header).length + 3, 14),
      }));

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        sheetName
      );
    };

    addSheet("Leaderboard", leaderboardHeaders, leaderboardRows);
    addSheet("Trend", trendHeaders, trendRows);
    addSheet("Wins", winsHeaders, winsRows);
    addSheet("New PCLs", newPCLHeaders, newPCLRows);
    addSheet("PCL Movement", pclMovementHeaders, pclMovementRows);
    addSheet("Quotations", quotationsHeaders, quotationsRows);
    addSheet("Clinched", clinchedHeaders, clinchedRows);

    XLSX.writeFile(
      workbook,
      `BD_Performance_Tracker_${financialYear.replace("-", "_")}.xlsx`
    );

  } catch (error) {
    console.error("BD Performance Tracker Export Error:", error);

    alert(
      error.response?.data?.message ||
      "Unable to export BD Performance Tracker. Please check the console."
    );
  }
};



  useEffect(() => {
  fetchDashboard();
}, [financialYear, quarter, region, bd, fromDate, toDate]);

useEffect(() => {
  let isMounted = true;

  const fetchMonthlyPerformance = async () => {
    if (bd === "ALL" || quarter === "ALL") {
      setMonthlyReport([]);
      setMonthlyReportError("");
      setMonthlyReportLoading(false);
      return;
    }

    try {
      setMonthlyReportLoading(true);
      setMonthlyReportError("");

      const response = await axios.get(
        `${API_URL}/api/performance-report`,
        {
          params: {
            period: quarter,
            financialYear,
          },
        }
      );

      if (!isMounted) return;

      console.log("PERFORMANCE REPORT API RESPONSE:", response.data);

      setMonthlyReport(
        Array.isArray(response.data?.data)
          ? response.data.data
          : []
      );

      setMonthlyHeadcountByMonth(
  response.data?.monthlyHeadcountByMonth || {}
);


    } catch (err) {
      console.error("Monthly performance API error:", err);

      if (isMounted) {
        setMonthlyReport([]);
        setMonthlyReportError(
          err.response?.data?.message ||
            "Unable to fetch monthly performance."
        );
      }
    } finally {
      if (isMounted) {
        setMonthlyReportLoading(false);
      }
    }
  };

  fetchMonthlyPerformance();

  return () => {
    isMounted = false;
  };
}, [bd, quarter, financialYear]);
useEffect(() => {
  let isMounted = true;

  const fetchSlide7Summary = async () => {
    if (bd === "ALL") {
      setSlide7Summary(null);
      setSlide7Error("");
      setSlide7Loading(false);
      return;
    }

    try {
      setSlide7Loading(true);
      setSlide7Error("");
      setSlide7Summary(null);

      const response = await axios.get(
        `${API_URL}/api/powerpoint/slide7-summary`,
        {
          params: {
            employeeRegNo: bd,
            financialYear,
          },
        }
      );

      if (!isMounted) return;

      if (response.data?.success) {
        setSlide7Summary(response.data);
      } else {
        setSlide7Error(
          response.data?.message ||
            "Unable to fetch Slide 7 summary."
        );
      }
    } catch (err) {
      console.error("Slide 7 summary API error:", err);

      if (isMounted) {
        setSlide7Summary(null);
        setSlide7Error(
          err.response?.data?.message ||
            "Unable to fetch Slide 7 summary."
        );
      }
    } finally {
      if (isMounted) {
        setSlide7Loading(false);
      }
    }
  };

  fetchSlide7Summary();

  return () => {
    isMounted = false;
  };
}, [bd, financialYear]);


useEffect(() => {
  let isMounted = true;

  const fetchSlide11Summary = async () => {
    if (!bd || bd === "ALL") {
      setSlide11Summary(null);
      setSlide11Error("");
      return;
    }

    try {
      setSlide11Loading(true);
      setSlide11Error("");

      const response = await axios.get(
        `${API_URL}/api/powerpoint/slide11-summary`,
        {
          params: {
            employeeRegNo: bd,
            financialYear,
          },
        }
      );

      if (isMounted) {
        setSlide11Summary(response.data);
      }
    } catch (error) {
      console.error("Slide 11 summary error:", error);

      if (isMounted) {
        setSlide11Summary(null);
        setSlide11Error(
          error.response?.data?.message ||
            "Unable to load Slide 11 summary."
        );
      }
    } finally {
      if (isMounted) {
        setSlide11Loading(false);
      }
    }
  };

  fetchSlide11Summary();

  return () => {
    isMounted = false;
  };
}, [bd, financialYear]);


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
       clientDeploymentReport = [],
    
  } = dashboard;

  const selectedQuarterMonths = QUARTER_MONTHS[quarter] || [];
const selectedMonth = selectedQuarterMonths[monthIndex];

// const selectedEmployee = employeeProfiles.find(
//   (employee) =>
//     String(
//       employee.employeeRegNo ||
//         employee.EmployeeRegNo ||
//         employee.RegNo ||
//         ""
//     ).toLowerCase() === String(bd).toLowerCase()
// );

const selectedEmployee = employeeProfiles.find(
  (item) =>
    String(
      item.employee?.employeeRegNo ||
        item.employeeRegNo ||
        item.EmployeeRegNo ||
        item.RegNo ||
        ""
    ).toLowerCase() === String(bd).toLowerCase()
);

const monthlyPerformance = monthlyReport.find(
  (employee) =>
    String(
      employee.EmployeeRegNo ||
        employee.employeeRegNo ||
        employee.RegNo ||
        ""
    ).toLowerCase() === String(bd).toLowerCase()
);


const selectedBdHeadcount = watchlist?.find(
  (item) =>
    String(item.employeeRegNo || "").toLowerCase() ===
    String(bd).toLowerCase()
);


const selectedMonthHeadcount =
  selectedBdHeadcount?.headcountPerformance?.find(
    (item) =>
      String(item.month || "").toLowerCase() ===
      String(selectedMonth || "").toLowerCase()
  );

console.log("Selected Month Headcount:", selectedMonthHeadcount);
console.log("Monthly Performance Data:", monthlyPerformance);

const monthlyTarget = Number(
  monthlyPerformance?.[`${selectedMonth}Target`] || 0
);

const monthlyRevenue = Number(
  monthlyPerformance?.[`${selectedMonth}Revenue`] || 0
);

const monthlyShortfall = Number(
  monthlyPerformance?.[`${selectedMonth}Shortfall`] || 0
);

const monthlyExcess = Number(
  monthlyPerformance?.[`${selectedMonth}Excess`] || 0
);

const monthlyAchievementPercent =
  monthlyPerformance?.[`${selectedMonth}AchievementPercent`];

const monthlyDifference =
  monthlyShortfall > 0
    ? {
        label: "Shortfall",
        value: monthlyShortfall,
        status: "shortfall",
      }
    : {
        label: "Excess",
        value: monthlyExcess,
        status: "excess",
      };

//       const magicNumber = Number(
//   monthlyPerformance?.[`${quarter}Target`] || 0
// );

// const magicNumber = Number(
//   monthlyPerformance?.[`${selectedMonth}MagicNumber`] || 0
// );

const financialYearMonths = [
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

const selectedMonthIndex = financialYearMonths.indexOf(selectedMonth);

const annualTarget = Number(monthlyPerformance?.AnnualTarget || 0);

const revenueAchievedYTD = financialYearMonths
  .slice(0, selectedMonthIndex + 1)
  .reduce(
    (total, month) =>
      total + Number(monthlyPerformance?.[`${month}Revenue`] || 0),
    0
  );

const remainingMonths = 11 - selectedMonthIndex;

const monthlyHeadcount = Number(
  monthlyPerformance?.HeadcountTarget || 0
);

const magicNumber = Number(
  monthlyPerformance?.QuarterlyTarget || 0
);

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

const cumulativeBusinessTrend = (monthlyBusinessTrend || []).reduce(
  (acc, item, index) => {
    const previous = index > 0 ? acc[index - 1] : {
      cumulativeRevenue: 0,
      cumulativeTarget: 0,
    };

    
    const monthlyRevenue = Number(item.revenue || 0) * 100000;
    const monthlyTarget = Number(item.monthlyTarget || 0) * 100000;

    acc.push({
      month: item.month,
      cumulativeRevenue: previous.cumulativeRevenue + monthlyRevenue,
      cumulativeTarget: previous.cumulativeTarget + monthlyTarget,
    });

    return acc;
  },
  []
);
  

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
            // onChange={(e) => setQuarter(e.target.value)}
            onChange={(e) => {
  setQuarter(e.target.value);
  setMonthIndex(0);
}}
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

      {error && (
  <div className="bd-inline-error">
    <AlertCircle size={16} />
    {error}
  </div>
)}

<section className="bd-panel bd-monthly-performance">
  <div className="bd-panel-heading">
    <div>
      <h2>Individual Monthly Performance</h2>
      <p>Monthly target and revenue achievement</p>
    </div>
  </div>

  {bd === "ALL" && quarter === "ALL" && (
    <div className="bd-monthly-empty">
      Select a BD and a quarter to view individual monthly performance.
    </div>
  )}

  {bd === "ALL" && quarter !== "ALL" && (
    <div className="bd-monthly-empty">
      Select a BD to view individual monthly performance.
    </div>
  )}

  {bd !== "ALL" && quarter === "ALL" && (
    <div className="bd-monthly-empty">
      Select a quarter to view monthly performance.
    </div>
  )}

  {bd !== "ALL" && quarter !== "ALL" && (
    <>
      {monthlyReportLoading ? (
        <div className="bd-monthly-empty">
          <RefreshCw className="loading-icon" size={20} />
          Loading monthly performance...
        </div>
      ) : monthlyReportError ? (
        <div className="bd-monthly-empty bd-monthly-error">
          {monthlyReportError}
        </div>
      ) : (
        <>
          <div className="bd-monthly-profile">
            <div>
              <span>Employee Name</span>
              {/* <strong>
                {selectedEmployee?.employeeName ||
                  selectedEmployee?.EmployeeName || "—"}
              </strong> */}

              <strong>
  {selectedEmployee?.employee?.employeeName ||
    selectedEmployee?.employeeName || "—"}
</strong>
            </div>
            <div>
              <span>Employee Reg No</span>
              <strong>{bd}</strong>
            </div>
            <div>
              <span>Region</span>
              {/* <strong>
                {selectedEmployee?.region ||
                  selectedEmployee?.Region || "—"}
              </strong> */}

              <strong>
  {selectedEmployee?.employee?.region ||
    selectedEmployee?.region || "—"}
</strong>
            </div>
            <div>
              <span>Date of Joining</span>
              {/* <strong>
                {selectedEmployee?.doj ||
                selectedEmployee?.DOJ ||
                selectedEmployee?.dateOfJoining
                  ? new Date(
                      selectedEmployee.doj ||
                      selectedEmployee.DOJ ||
                      selectedEmployee.dateOfJoining
                    ).toLocaleDateString("en-IN")
                  : "—"}
              </strong> */}

              <strong>
  {selectedEmployee?.employee?.doj ||
  selectedEmployee?.doj
    ? new Date(
        selectedEmployee.employee?.doj ||
        selectedEmployee.doj
      ).toLocaleDateString("en-IN")
    : "—"}
</strong>
            </div>
            <div>
              <span>Review Period</span>
              <strong>{quarter} | FY {financialYear}</strong>
            </div>
          </div>

          {!monthlyPerformance ? (
            <div className="bd-monthly-empty">
              No monthly performance record found for this BD.
            </div>
          ) : (
            <>
              <div className="bd-month-navigation">
                <button
                  type="button"
                  className="bd-month-nav-button"
                  onClick={() =>
                    setMonthIndex((current) =>
                      Math.max(0, current - 1)
                    )
                  }
                  disabled={monthIndex === 0}
                >
                  Previous Month
                </button>

                

                <h3>{selectedMonth}</h3>

                <button
                  type="button"
                  className="bd-month-nav-button"
                  onClick={() =>
                    setMonthIndex((current) =>
                      Math.min(
                        selectedQuarterMonths.length - 1,
                        current + 1
                      )
                    )
                  }
                  disabled={
                    monthIndex === selectedQuarterMonths.length - 1
                  }
                >
                  Next Month
                </button>
              </div>

              <div className="bd-monthly-cards">
                <div className="bd-monthly-card target">
                  <span>Monthly Target</span>
                  <strong>{formatRupees(monthlyTarget)}</strong>
                </div>

                <div className="bd-monthly-card achievement">
                  <span>Achievement (Revenue)</span>
                  {/* <strong>{formatRupees(monthlyRevenue)}</strong> */}
                  <strong className="achievement-blink">
  {formatRupees(monthlyRevenue)}
</strong>

                  {monthlyAchievementPercent !== null &&
                    monthlyAchievementPercent !== undefined && (
                      <small>
                        {formatNumber(monthlyAchievementPercent)}% achieved
                      </small>
                    )}
                </div>

                {/* <div
                  className={`bd-monthly-card ${monthlyDifference.status}`}
                >
                  <span>{monthlyDifference.label}</span>
                  <strong>
                    {formatRupees(monthlyDifference.value)}
                  </strong>
                </div> */}

                <div
  className={`bd-monthly-card ${monthlyDifference.status}`}
>
  <span>{monthlyDifference.label}</span>
  <strong
    className={
      monthlyDifference.status === "shortfall"
        ? "shortfall-blink"
        : monthlyDifference.status === "achievement"
        ? "achievement-blink"
        : ""
    }
  >
    {monthlyDifference.status === "shortfall" ? "-" : ""}
    {formatRupees(Math.abs(monthlyDifference.value))}
  </strong>
</div>
                
              </div>
               <div className="bd-magic-number-box">
  <span>Magic Number</span>
  <strong>{formatLakhs(magicNumber / 100000)}</strong>
</div> 

<div className="bd-headcount-section">
  <h3>Monthly Headcount Performance</h3>

  <div className="bd-monthly-cards">
    <div className="bd-monthly-card target">
      <span>Headcount Target</span>
      <strong>
        {formatNumber(selectedMonthHeadcount?.target ?? 0)}
      </strong>
    </div>

    <div className="bd-monthly-card achievement">
      <span>Headcount Achievement</span>
      <strong>
        {formatNumber(selectedMonthHeadcount?.achievement ?? 0)}
      </strong>
    </div>

    <div className="bd-monthly-card shortfall">
      <span>Headcount Shortfall</span>
      <strong>
        {formatNumber(selectedMonthHeadcount?.shortfall ?? 0)}
      </strong>
    </div>
  </div>
</div>
            </>
          )}
        </>
      )}
    </>
  )}
</section>


<section className="bd-panel bd-client-deployment-report">
  <div className="bd-panel-heading">
    <div>
      <h2>Client Deployment Report</h2>
      <p>Clinched clients and their deployment details</p>
    </div>
  </div>

  <div className="bd-table-wrapper">
    <table className="bd-table bd-client-deployment-table">
      <thead>
        <tr>
          <th>S.No.</th>
          <th>Date of Deployment</th>
          <th>Client Name</th>
          <th>Location</th>
          <th>Vertical</th>
          <th>Headcount</th>
          <th>ULM</th>
        </tr>
      </thead>

      <tbody>
        {clientDeploymentReport.map((item, index) => (
          <tr key={`${item.sNo}-${item.clientName}-${index}`}>
            <td>{item.sNo ?? index + 1}</td>

            <td>
              {item.dateOfDeployment
                ? new Date(item.dateOfDeployment).toLocaleDateString(
                    "en-IN",
                    {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    }
                  )
                : "—"}
            </td>

            <td className="bd-employee-name">
              {item.clientName || "—"}
            </td>

            <td>{item.location || "—"}</td>

            <td>{item.vertical || "—"}</td>

            <td>
              {item.headcount == null
                ? "—"
                : formatNumber(item.headcount)}
            </td>

            <td>
              {item.ulm == null
                ? "—"
                : `${formatNumber(item.ulm)}%`}
            </td>
          </tr>
        ))}

        {clientDeploymentReport.length === 0 && (
          <tr>
            <td colSpan="7" className="bd-empty">
              No clinched client deployment records found for the selected filters.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
</section>


<section className="bd-panel bd-annual-summary">
  <div className="bd-panel-heading">
    <div>
      <h2>Annual Performance Summary</h2>
      <p>BD-wise targets and deployment details</p>
    </div>
  </div>

  <div className="bd-table-wrapper">
    <table className="bd-table bd-annual-summary-table">
      <thead>
        <tr>
          <th>BD Name</th>
          <th>Employee Reg No</th>
          <th>Parameter</th>
          <th>Qtr-1</th>
          <th>Qtr-2</th>
          <th>Qtr-3</th>
          <th>Qtr-4</th>
          <th>Annual Target (Cumulative)</th>
          <th>Deployment Location</th>
          <th>ULM %</th>
          <th>Vertical</th>
        </tr>
      </thead>

      <tbody>
        {employeeProfiles.map((profile) => {
          const employee = profile.employee || profile;
          console.log("Annual Summary Profile:", profile);
console.log("Annual Summary Employee:", employee);

          // const monthlyTarget = Number(
          //   employee.MonthlyTargetValue ??
          //   employee.monthlyTargetValue ??
          //   0
          // );

          const monthlyTarget = Number(
  employee.MonthlyTargetValue ??
  employee.monthlyTargetValue ??
  employee.monthlyTarget ??
  0
);

          const quarterlyTarget = Number(
            employee.QuarterlyTarget ??
            employee.quarterlyTarget ??
            0
          );

          const annualTarget = Number(
            employee.AnnualTarget ??
            employee.annualTarget ??
            0
          );

          const regNo =
            employee.EmployeeRegNo ||
            employee.employeeRegNo ||
            employee.regNo;

            return (
  <Fragment key={regNo}>
    {/* Revenue Target Row */}
    <tr>
      <td rowSpan={2}>
        {employee.EmployeeName ||
          employee.employeeName ||
          "—"}
      </td>

      <td rowSpan={2}>{regNo || "—"}</td>

      <td>
        Magic Number — Value (
        ₹{(monthlyTarget / 100000).toFixed(2)} Lakhs/Month
        )
      </td>

      <td>{formatLakhs(quarterlyTarget / 100000)}</td>
      <td>{formatLakhs(quarterlyTarget / 100000)}</td>
      <td>{formatLakhs(quarterlyTarget / 100000)}</td>
      <td>{formatLakhs(quarterlyTarget / 100000)}</td>
      <td>{formatLakhs(annualTarget / 100000)}</td>

      <td rowSpan={2}>
        {employee.DeploymentLocation ||
          employee.deploymentLocation || "—"}
      </td>

      <td rowSpan={2}>
        {employee.ULM_Percentage ??
          employee.ulmPercentage ?? "—"}
        {(employee.ULM_Percentage ??
          employee.ulmPercentage) != null ? "%" : ""}
      </td>

      <td rowSpan={2}>
        {employee.Vertical ||
          employee.vertical || "—"}
      </td>
    </tr>

    {/* Headcount Target Row */}
  {/* Headcount Target Row */}
<tr>
  <td>
    Headcount Target ({Number(employee.monthlyHeadcountTarget ?? 0)}/month)
  </td>
  <td>{Number(employee.quarterlyHeadcountTarget ?? 0)}</td>
  <td>{Number(employee.quarterlyHeadcountTarget ?? 0)}</td>
  <td>{Number(employee.quarterlyHeadcountTarget ?? 0)}</td>
  <td>{Number(employee.quarterlyHeadcountTarget ?? 0)}</td>
  <td>{Number(employee.annualHeadcountTarget ?? 0)}</td>
</tr>
  </Fragment>
);

//           return (
//             <tr key={regNo}>
//               <td>
//                 {employee.EmployeeName ||
//                   employee.employeeName ||
//                   "—"}
//               </td>

//               <td>{regNo || "—"}</td>

//               {/* <td>
//                 Magic Number — Value (
//                 ₹{(monthlyTarget / 100000).toFixed(2)}
//                 {" "}Lakhs/Month)
//               </td> */}

//              <td>
//   Magic Number — Value (
//   ₹{(monthlyTarget / 100000).toFixed(2)} Lakhs/Month
//   )
// </td>

//               <td>{formatLakhs(quarterlyTarget / 100000)}</td>
//               <td>{formatLakhs(quarterlyTarget / 100000)}</td>
//               <td>{formatLakhs(quarterlyTarget / 100000)}</td>
//               <td>{formatLakhs(quarterlyTarget / 100000)}</td>

//               <td>{formatLakhs(annualTarget / 100000)}</td>

//               <td>
//                 {employee.DeploymentLocation ||
//                   employee.deploymentLocation ||
//                   "—"}
//               </td>

//               <td>
//                 {employee.ULM_Percentage ??
//                   employee.ulmPercentage ??
//                   "—"}
//                 {(employee.ULM_Percentage ??
//                   employee.ulmPercentage) != null ? "%" : ""}
//               </td>

//               <td>
//                 {employee.Vertical ||
//                   employee.vertical ||
//                   "—"}
//               </td>
//             </tr>
//           );
        })}

        {employeeProfiles.length === 0 && (
          <tr>
            <td colSpan="11" className="bd-empty">
              No employee records found.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
</section>

<section className="bd-panel bd-slide7-summary">
  <div className="bd-panel-heading">
    <div>
      <h2>Qtr 1 Shortfall-Billing Value and Headcount</h2>
      {/* <p>Billing Value and Headcount </p> */}
    </div>
  </div>

  {bd === "ALL" ? (
    <p>Select a BD to view the Q1 Performance Summary.</p>
  ) : slide7Loading ? (
    <p>Loading Q1 performance summary...</p>
  ) : slide7Error ? (
    <p>{slide7Error}</p>
  ) : slide7Summary ? (
    <>
      <div className="bd-monthly-profile">
        <div>
          <span>Employee Name</span>
          <strong>{slide7Summary.employeeName || "—"}</strong>
        </div>

        <div>
          <span>Employee Reg No</span>
          <strong>{slide7Summary.employeeRegNo || bd}</strong>
        </div>

        <div>
          <span>Financial Year</span>
          <strong>{slide7Summary.financialYear}</strong>
        </div>

        <div>
          <span>Review Period</span>
          <strong>Q1 (April – June)</strong>
        </div>
      </div>

      <div className="bd-table-wrapper">
        <table className="bd-table">
          <thead>
            <tr>
              <th>Particulars</th>
              <th>Q1 Target</th>
              <th>Q1 Achievement</th>
              <th>Shortfall / Variance</th>
              <th>Percentage</th>
            </tr>
          </thead>

          <tbody>
            <tr>
              <td><strong>Billing Value</strong></td>
              <td>
                {formatLakhs(slide7Summary.billingValue.target / 100000)}
              </td>
              <td>
                {formatLakhs(slide7Summary.billingValue.achievement / 100000)}
              </td>
             <td>
  -{formatLakhs(slide7Summary.billingValue.shortfall / 100000)}
</td>
<td>
  -{formatNumber(slide7Summary.billingValue.shortfallPercent)}%
</td>
            </tr>

            <tr>
              <td><strong>Headcount</strong></td>
              <td>{formatNumber(slide7Summary.headcount.target)}</td>
              <td>{formatNumber(slide7Summary.headcount.achievement)}</td>
              <td>
                -{formatNumber(Math.abs(slide7Summary.headcount.variance))}
              </td>
              <td>
                -{formatNumber(slide7Summary.headcount.variancePercent)}%
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  ) : (
    <p>No Q1 performance summary available.</p>
  )}
</section>



<section className="bd-panel bd-slide11-summary">
  <div className="bd-panel-heading">
    <div>
      <h2>Qtr-2 & Qtr-3 Projection (Forecast)</h2>
      <p>New Business Revenue and Headcount Performance</p>
    </div>
  </div>

  {bd === "ALL" ? (
    <div className="bd-monthly-empty">
      Select a BD to view Q2 and Q3 projection performance.
    </div>
  ) : slide11Loading ? (
    <div className="bd-monthly-empty">
      <RefreshCw className="loading-icon" size={20} />
      Loading Q2 and Q3 performance...
    </div>
  ) : slide11Error ? (
    <div className="bd-monthly-empty bd-monthly-error">
      {slide11Error}
    </div>
  ) : slide11Summary ? (
    <>
      <div className="bd-monthly-profile">
        <div>
          <span>Employee Name</span>
          <strong>{slide11Summary.employeeName || "—"}</strong>
        </div>

        <div>
          <span>Employee Reg No</span>
          <strong>{slide11Summary.employeeRegNo || bd}</strong>
        </div>

        <div>
          <span>Financial Year</span>
          <strong>{slide11Summary.financialYear}</strong>
        </div>

        <div>
          <span>Review Period</span>
          <strong>Q2 – Q3</strong>
        </div>
      </div>

      
<div className="bd-table-wrapper bd-slide11-table-wrapper">
  <table className="bd-table bd-slide11-table">
    <thead>
      <tr>
        <th>Period</th>
        <th>New Business Revenue</th>
        <th>Total Projected Revenue</th>
        <th>New Business Headcount</th>
        <th>Total Projected Headcount</th>
        <th>Pipeline / Remarks</th>
      </tr>
    </thead>
    <tbody>
      <tr className="bd-slide11-total">
        <td colSpan="6">Quarter 2 (July – September)</td>
      </tr>

      {["July", "August", "September"].map((month) => (
        <tr key={month}>
          <td>{month}</td>
          <td>
            {formatLakhs(
              slide11Summary.months[month].revenueAchievement / 100000
            )}
          </td>
          <td>—</td>
          <td>
            {formatNumber(
              slide11Summary.months[month].headcountAchievement
            )} Nos
          </td>
          <td>—</td>
          <td>—</td>
        </tr>
      ))}

      <tr className="bd-slide11-total">
        <td>Q2 Projection Total</td>
        <td>
          {formatLakhs(
            slide11Summary.q2Total.revenueAchievement / 100000
          )}
        </td>
        <td>—</td>
        <td>
          {formatNumber(slide11Summary.q2Total.headcountAchievement)} Nos
        </td>
        <td>—</td>
        <td>—</td>
      </tr>

      <tr className="bd-slide11-total">
        <td colSpan="6">Quarter 3 (October – December)</td>
      </tr>

      {["October", "November", "December"].map((month) => (
        <tr key={month}>
          <td>{month}</td>
          <td>
            {formatLakhs(
              slide11Summary.months[month].revenueAchievement / 100000
            )}
          </td>
          <td>—</td>
          <td>
            {formatNumber(
              slide11Summary.months[month].headcountAchievement
            )} Nos
          </td>
          <td>—</td>
          <td>—</td>
        </tr>
      ))}

      <tr className="bd-slide11-total">
        <td>Q3 Projection Total</td>
        <td>
          {formatLakhs(
            slide11Summary.q3Total.revenueAchievement / 100000
          )}
        </td>
        <td>—</td>
        <td>
          {formatNumber(slide11Summary.q3Total.headcountAchievement)} Nos
        </td>
        <td>—</td>
        <td>—</td>
      </tr>
    </tbody>
  </table>
</div>

    </>
  ) : (
    <div className="bd-monthly-empty">
      No Q2 and Q3 performance data available.
    </div>
  )}
</section>



 

<section className="bd-kpi-grid"></section>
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


<button
  className="bd-export-button"
  onClick={exportBDPerformanceTracker}
  disabled={!dashboard}
>
  <Download size={16} />
  BD Performance Tracker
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

{/* <section className="bd-panel"> */}
<section className="bd-panel bd-team-business-clinched">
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
  {/* <section className="bd-panel"> */}
  <section className="bd-panel bd-monthly-revenue-won">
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


{/* <section className="bd-panel"> */}
<section className="bd-panel bd-cumulative-business-won">
  <div className="bd-panel-heading">
    <div>
      <h2>Cumulative Business Won vs Cumulative Target</h2>
      <p>
        Cumulative business revenue compared with cumulative target (₹)
      </p>
    </div>
  </div>

  <div className="bd-chart bd-business-trend-chart">
    <ResponsiveContainer width="100%" height="100%">
      <LineChart
        data={cumulativeBusinessTrend}
        margin={{ top: 20, right: 25, left: 25, bottom: 20 }}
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
          tick={{ fill: "#cbd5e1", fontSize: 11 }}
          tickFormatter={(value) =>
            `₹${(value / 100000).toFixed(0)}L`
          }
          tickLine={false}
          axisLine={false}
          label={{
            value: "Cumulative Revenue (₹)",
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
            formatRupees(value),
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
          dataKey="cumulativeRevenue"
          name="Cumulative Business Won"
          stroke="#2563eb"
          strokeWidth={5}
          dot={{ r: 4, fill: "#2563eb" }}
          activeDot={{ r: 8 }}
          connectNulls
        />

        <Line
          type="monotone"
          dataKey="cumulativeTarget"
          name="Cumulative Target"
          stroke="#ef4444"
          strokeWidth={3}
          strokeDasharray="8 5"
          dot={false}
          activeDot={{ r: 6 }}
          connectNulls
        />
      </LineChart>
    </ResponsiveContainer>
  </div>
</section>



     
{}
<div className="bd-dual-chart-grid">

  
{}
{/* <section className="bd-panel"> */}
<section className="bd-panel bd-effort-vs-result">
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
  {/* <section className="bd-panel"> */}
  <section className="bd-panel bd-approval-status">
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
  {/* <section className="bd-panel"> */}
  <section className="bd-panel bd-monthly-bd-performance">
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
  {/* <section className="bd-panel"> */}
  <section className="bd-panel bd-leads-by-industry">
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
 <section className="bd-panel bd-lead-to-win-funnel">
  <div className="bd-panel-header bd-panel-heading">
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
  <section className="bd-panel bd-hours-on-site-account">
  <div className="bd-panel-header bd-panel-heading">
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
