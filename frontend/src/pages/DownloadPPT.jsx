
import { useState } from "react";
import axios from "axios";
import "./DownloadPPT.css";

const BASE_URL = import.meta.env.VITE_BASE_URL;

const PERIOD_OPTIONS = [
  { value: "Q1", label: "Q1 (April – June)" },
  { value: "Q2", label: "Q2 (July – September)" },
  { value: "Q3", label: "Q3 (October – December)" },
  { value: "Q4", label: "Q4 (January – March)" },
  { value: "H1", label: "H1 (April – September)" },
  { value: "H2", label: "H2 (October – March)" },
  { value: "FY", label: "Full Year (April – March)" },
];

const DownloadPPT = () => {
  const [employeeRegNo, setEmployeeRegNo] = useState("");
  const [financialYear, setFinancialYear] = useState("2026-27");
  const [period, setPeriod] = useState("Q1");
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleDownload = async () => {
    const regNo = employeeRegNo.trim();

    if (!regNo) {
      setError("Please enter an Employee Registration Number.");
      return;
    }

    try {
      setDownloading(true);
      setError("");
      setSuccess("");

      const response = await axios.get(
        `${BASE_URL}/api/powerpoint/generate`,
        {
          params: {
            employeeRegNo: regNo,
            period,
            financialYear,
          },
          responseType: "blob",
        }
      );

      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      });

      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = `BD_Performance_${regNo}_${period}_${financialYear}.pptx`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(downloadUrl);

      setSuccess("PowerPoint generated and downloaded successfully.");
    } catch (err) {
      console.error("PowerPoint Download Error:", err);

      let message = "Unable to generate PowerPoint. Please try again.";

      if (err.response?.data instanceof Blob) {
        try {
          const errorText = await err.response.data.text();
          const errorData = JSON.parse(errorText);
          message = errorData.message || message;
        } catch {
          
        }
      } else {
        message = err.response?.data?.message || message;
      }

      setError(message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="ppt-page">
      <div className="page-heading">
        <div>
          <h2>BD Performance Review Deck – PowerPoint Generation</h2>
          <p>
            Generate and download employee-wise Business Development
            Performance Review presentations.
          </p>
        </div>
      </div>

      <div className="ppt-info">
        <span className="ppt-info-icon">ⓘ</span>
        <p>
          Enter the employee registration number, select the reporting
          period and generate the APS Performance Review presentation.
        </p>
      </div>

      <div className="ppt-card">
        <div className="ppt-card-heading">
          <div className="ppt-icon">📊</div>
          <div>
            <h3>Generate BD Performance Deck</h3>
            <p>
              Enter an Employee Registration Number to generate the
              corresponding PowerPoint presentation.
            </p>
          </div>
        </div>

        <div className="ppt-filter-grid">
          <div className="ppt-filter-group">
            <label>Employee Registration Number</label>
            <input
              type="text"
              placeholder="Enter Employee RegNo (e.g. DEL10884)"
              value={employeeRegNo}
              onChange={(e) => {
                setEmployeeRegNo(e.target.value);
                setError("");
                setSuccess("");
              }}
              disabled={downloading}
            />
          </div>

          <div className="ppt-filter-group">
            <label>Reporting Period</label>
            <select
              value={period}
              onChange={(e) => {
                setPeriod(e.target.value);
                setError("");
                setSuccess("");
              }}
              disabled={downloading}
            >
              {PERIOD_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="ppt-filter-group">
            <label>Financial Year</label>
            <select
              value={financialYear}
              onChange={(e) => {
                setFinancialYear(e.target.value);
                setError("");
                setSuccess("");
              }}
              disabled={downloading}
            >
              <option value="2026-27">2026–27</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="ppt-message ppt-error">
            {error}
          </div>
        )}

        {success && (
          <div className="ppt-message ppt-success">
            {success}
          </div>
        )}

        <div className="ppt-download-actions">
          <button
            type="button"
            className="ppt-download-btn"
            onClick={handleDownload}
            disabled={!employeeRegNo.trim() || downloading}
          >
            {downloading
              ? "Generating PowerPoint..."
              : "↓ Generate & Download PPT"}
          </button>
        </div>

        <p className="ppt-note">
          The presentation will be generated using the existing APS
          PowerPoint template and backend performance data.
        </p>
      </div>
    </div>
  );
};

export default DownloadPPT;
