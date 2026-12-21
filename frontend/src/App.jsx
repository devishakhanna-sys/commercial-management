
import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import Dashboard from "./pages/Dashboard";
import UploadExcel from "./pages/UploadExcel";
import DownloadPPT from "./pages/DownloadPPT";
import Overview from "./pages/Overview";
import MonthlyReportCard from "./pages/MonthlyReportCard";

import "./App.css";

function AppLayout({ theme, toggleTheme }) {
  return (
    <div className="app-layout" data-theme={theme}>
      <Sidebar />

      <div className="main-area">
        <Header theme={theme} toggleTheme={toggleTheme} />

        <main className="page-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/upload-excel" element={<UploadExcel />} />
            <Route path="/download-ppt" element={<DownloadPPT />} />
            <Route path="/overview" element={<Overview />} />
            <Route
              path="/monthly-report-card/:regNo"
              element={<MonthlyReportCard />}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function App() {
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("cms-theme") || "dark";
  });

  useEffect(() => {
    localStorage.setItem("cms-theme", theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  };

  return (
     <BrowserRouter basename="/commertial">
      
   
    <AppLayout theme={theme} toggleTheme={toggleTheme} />
  </BrowserRouter>
);
}

export default App;

