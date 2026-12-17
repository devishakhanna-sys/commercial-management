
//import { LayoutDashboard, FileSpreadsheet } from "lucide-react";
//import { LayoutDashboard, FileSpreadsheet, FileDown } from "lucide-react";
import {
  LayoutDashboard,
  FileSpreadsheet,
  FileDown,
  ChartNoAxesCombined,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import "./Sidebar.css";

const Sidebar = () => {
  return (
    <aside className="sidebar">
      {/* <div className="sidebar-logo">
        <span className="logo-icon">CMS</span>
        <span className="sidebar-brand">Commercial System</span>
      </div> */}

      <div className="sidebar-logo">
  <img
    src="/logo.svg"
    alt="Company Logo"
    className="company-logo"
  />
  <span className="sidebar-brand">Commercial System</span>
</div>

      <nav className="sidebar-nav">
        <NavLink to="/" end className="sidebar-link">
          <LayoutDashboard size={21} />
          <span className="sidebar-label">Dashboard</span>
        </NavLink>

        <NavLink to="/overview" className="sidebar-link">
  <ChartNoAxesCombined size={21} />
  <span className="sidebar-label">Overview</span>
</NavLink>

        <NavLink to="/upload-excel" className="sidebar-link">
          <FileSpreadsheet size={21} />
          <span className="sidebar-label">Upload Excel</span>
        </NavLink>

        <NavLink to="/download-ppt" className="sidebar-link">
  <FileDown size={21} />
  <span className="sidebar-label">Download PPT</span>
</NavLink>
      </nav>

      <div className="sidebar-footer">
        <span className="sidebar-label">Commercial Management</span>
      </div>
    </aside>
  );
};

export default Sidebar;
