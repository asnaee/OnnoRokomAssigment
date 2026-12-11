import { useEffect, useState } from "react";
import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import { BranchProvider, useBranch } from "./BranchContext";
import { applyTheme, initialTheme } from "./theme";
import { ChevronsIcon, GearIcon, MoonIcon, ReceiptIcon, SunIcon, UserPlusIcon, UsersIcon } from "./components/Icons";
import Admission from "./pages/Admission";
import Collections from "./pages/Collections";
import Setup from "./pages/Setup";
import StudentDetail from "./pages/StudentDetail";
import Students from "./pages/Students";

function BranchPicker() {
  const { branches, selectedId, setSelectedId, loading } = useBranch();
  return (
    <label className="branch-picker">
      <span>আপনার branch</span>
      <select
        value={selectedId}
        onChange={(e) => setSelectedId(e.target.value)}
        disabled={loading || branches.length === 0}
        aria-label="আপনার branch বাছাই করুন"
      >
        {branches.length === 0 && <option value="">{loading ? "লোড হচ্ছে..." : "কোনো branch নেই"}</option>}
        {branches.map((b) => (
          <option key={b.id} value={b.id}>
            {b.code} - {b.name}
          </option>
        ))}
      </select>
    </label>
  );
}

const MENU = [
  { to: "/admission", label: "ভর্তি", icon: <UserPlusIcon /> },
  { to: "/students", label: "Student তালিকা", icon: <UsersIcon /> },
  { to: "/collections", label: "দৈনিক collection", icon: <ReceiptIcon /> },
];
const ADMIN = [{ to: "/setup", label: "Setup", icon: <GearIcon /> }];

function initialCollapsed() {
  try {
    const v = localStorage.getItem("sidebar-collapsed");
    if (v === "1") return true;
    if (v === "0") return false;
  } catch {
    /* ignore */
  }
  return typeof window !== "undefined" && window.innerWidth < 900;
}

function Sidebar({ collapsed, onToggle }) {
  const group = (title, items) => (
    <div className="side-group">
      <div className="side-title">{title}</div>
      {items.map((i) => (
        <NavLink key={i.to} to={i.to} className="side-link" title={collapsed ? i.label : undefined} aria-label={i.label}>
          <span className="side-ico">{i.icon}</span>
          <span className="side-text">{i.label}</span>
        </NavLink>
      ))}
    </div>
  );
  return (
    <aside className={"sidebar" + (collapsed ? " collapsed" : "")} aria-label="প্রধান মেনু">
      <nav className="side-scroll">
        {group("মেনু", MENU)}
        {group("ব্যবস্থাপনা", ADMIN)}
      </nav>
      <button
        type="button"
        className="side-toggle"
        onClick={onToggle}
        aria-label={collapsed ? "মেনু খুলুন" : "মেনু বন্ধ করুন"}
        aria-expanded={!collapsed}
      >
        <ChevronsIcon left={!collapsed} />
      </button>
    </aside>
  );
}

function Shell() {
  const [theme, setTheme] = useState(initialTheme);
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const toggleSide = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem("sidebar-collapsed", c ? "0" : "1");
      } catch {
        /* ignore */
      }
      return !c;
    });
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true" />
            <span className="brand-name">Fee &amp; Due Ledger</span>
          </div>
          <div className="topbar-right">
            <BranchPicker />
            <button
              type="button"
              className="icon-btn"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={theme === "dark" ? "Light theme-এ যান" : "Dark theme-এ যান"}
              title={theme === "dark" ? "Light theme" : "Dark theme"}
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            </button>
          </div>
        </div>
      </header>

      <div className="app-body">
      <Sidebar collapsed={collapsed} onToggle={toggleSide} />
      <div className="main-col">
      <main className="container">
        <Routes>
          <Route path="/" element={<Navigate to="/students" replace />} />
          <Route path="/admission" element={<Admission />} />
          <Route path="/students" element={<Students />} />
          <Route path="/students/:id" element={<StudentDetail />} />
          <Route path="/collections" element={<Collections />} />
          <Route path="/setup" element={<Setup />} />
          <Route path="*" element={<div className="card"><h1>পেজ পাওয়া যায়নি</h1></div>} />
        </Routes>
      </main>

      <footer className="footer">সব তারিখ ও সময় বাংলাদেশ সময়ে (Asia/Dhaka, UTC+6) দেখানো হয়।</footer>
      </div>
      </div>
    </>
  );
}

export default function App() {
  return (
    <BranchProvider>
      <Shell />
    </BranchProvider>
  );
}
