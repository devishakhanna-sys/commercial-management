
import "./Header.css";

const Header = ({ theme, toggleTheme }) => {
  return (
    <header className="main-header">
      <h1>COMMERCIAL MANAGEMENT SYSTEM</h1>

      <button
        className="theme-toggle"
        onClick={toggleTheme}
        title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
        aria-label="Toggle theme"
      >
        <span>{theme === "dark" ? "☀️" : "🌙"}</span>
        <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
      </button>
    </header>
  );
};

export default Header;

