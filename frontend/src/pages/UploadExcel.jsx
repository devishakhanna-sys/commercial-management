
import { useState } from "react";
import axios from "axios";
import "./UploadExcel.css";

const BASE_URL = import.meta.env.VITE_BASE_URL;

const uploadModules = [
  {
    id: "commercials",
    title: "Commercials Management",
    description: "Upload Commercials Management Excel data.",
    endpoint: "/api/commercials/upload",
    template: "/api/templates/commercials",
    icon: "📊",
  },
  {
    id: "pcl",
    title: "PCL Data",
    description: "Upload PCL Excel data.",
    endpoint: "/api/pcl/upload",
    template: "/api/templates/pcl",
    icon: "📋",
  },
  {
    id: "check-in",
    title: "Check-In Report",
    description: "Upload employee Check-In Report data.",
    endpoint: "/api/check-in/upload",
    template: "/api/templates/checkIn",
    icon: "📍",
  },
  {
    id: "employee-master",
    title: "Employee Master",
    description: "Upload or update Employee Master records.",
    endpoint: "/api/employee-master/upload",
    template: "/api/templates/employeeMaster",
    icon: "👥",
  },
];

const UploadExcel = () => {
  const [files, setFiles] = useState({});
  const [loading, setLoading] = useState({});
  const [results, setResults] = useState({});

  const handleFileChange = (moduleId, file) => {
    if (!file) return;

    const validExtension = /\.(xls|xlsx)$/i.test(file.name);

    if (!validExtension) {
      alert("Please select an Excel file (.xls or .xlsx).");
      return;
    }

    setFiles((prev) => ({ ...prev, [moduleId]: file }));
    setResults((prev) => ({ ...prev, [moduleId]: null }));
  };

  const handleDownloadTemplate = async (module) => {
    try {
      const response = await axios.get(
        `${BASE_URL}${module.template}`,
        { responseType: "blob" }
      );

      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = `${module.id}-template.xlsx`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
      console.error("Template Download Error:", error);
      alert("Unable to download template. Please try again.");
    }
  };

  const handleUpload = async (module) => {
    const file = files[module.id];

    if (!file) {
      alert("Please select an Excel file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setLoading((prev) => ({ ...prev, [module.id]: true }));
    setResults((prev) => ({ ...prev, [module.id]: null }));

    try {
      const response = await axios.post(
        `${BASE_URL}${module.endpoint}`,
        formData
      );

      setResults((prev) => ({
        ...prev,
        [module.id]: {
          success: true,
          data: response.data,
        },
      }));
    } catch (error) {
      setResults((prev) => ({
        ...prev,
        [module.id]: {
          success: false,
          data: error.response?.data || {
            message: error.message || "Upload failed.",
          },
        },
      }));
    } finally {
      setLoading((prev) => ({ ...prev, [module.id]: false }));
    }
  };

  const handleReset = (moduleId) => {
    setFiles((prev) => ({ ...prev, [moduleId]: null }));
    setResults((prev) => ({ ...prev, [moduleId]: null }));
  };

  return (
    <div className="upload-page">
      <div className="page-heading">
        <div>
          <h2>Upload Excel</h2>
          <p>Upload Excel files for the required modules.</p>
        </div>
      </div>

      <div className="upload-info">
        <span className="info-icon">ⓘ</span>
        <p>
          Supported file formats: <strong>.xls</strong> and{" "}
          <strong>.xlsx</strong>. Select the relevant module before uploading.
        </p>
      </div>

      <div className="upload-grid">
        {uploadModules.map((module) => {
          const file = files[module.id];
          const isLoading = loading[module.id];
          const result = results[module.id];

          return (
            <div className="upload-card" key={module.id}>
              <div className="upload-card-heading">
                <div className="upload-module-icon">{module.icon}</div>
                <div>
                  <h3>{module.title}</h3>
                  <p>{module.description}</p>
                </div>
              </div>

              <button
                className="download-template-btn"
                onClick={() => handleDownloadTemplate(module)}
                type="button"
              >
                ↓ Download Template
              </button>

              <label className="file-drop-area">
                <span className="file-upload-icon">↑</span>
                <strong>Choose an Excel file</strong>
                <span>Browse files from your computer</span>

                <input
                  type="file"
                  accept=".xls,.xlsx"
                  onChange={(e) =>
                    handleFileChange(module.id, e.target.files[0])
                  }
                />
              </label>

              {file && (
                <div className="selected-file">
                  <span>📄</span>
                  <div className="selected-file-details">
                    <strong>{file.name}</strong>
                    <small>{(file.size / 1024).toFixed(2)} KB</small>
                  </div>
                  <button
                    className="remove-file"
                    onClick={() => handleReset(module.id)}
                    disabled={isLoading}
                    title="Remove file"
                  >
                    ×
                  </button>
                </div>
              )}

              <div className="upload-actions">
                <button
                  className="upload-submit"
                  onClick={() => handleUpload(module)}
                  disabled={!file || isLoading}
                >
                  {isLoading ? "Uploading..." : "Upload Excel"}
                </button>

                <button
                  className="upload-reset"
                  onClick={() => handleReset(module.id)}
                  disabled={!file || isLoading}
                >
                  Reset
                </button>
              </div>

              {result && (
                <div
                  className={`upload-result ${
                    result.success ? "result-success" : "result-error"
                  }`}
                >
                  <strong>
                    {result.success ? "Upload Response" : "Upload Failed"}
                  </strong>
                  <pre>{JSON.stringify(result.data, null, 2)}</pre>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default UploadExcel;

