import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { useBranch } from './context/BranchContext';
import { Alert } from './components/ui';
import SetupPage from './pages/SetupPage';
import AdmissionPage from './pages/AdmissionPage';
import StudentsPage from './pages/StudentsPage';
import StudentDetailPage from './pages/StudentDetailPage';
import CollectionsPage from './pages/CollectionsPage';
import DueReportPage from './pages/DueReportPage';

const links = [
  { to: '/students', label: 'Student তালিকা' },
  { to: '/admission', label: 'ভর্তি' },
  { to: '/collections', label: 'দৈনিক collection' },
  { to: '/due-report', label: 'Due report' },
  { to: '/setup', label: 'Setup' },
];

export default function App() {
  const { branches, branch, setBranchId, error, reload } = useBranch();

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">ফি</span>
          <span className="brand-name">Student Fee Ledger</span>
        </div>
        <nav className="seg" aria-label="প্রধান মেনু">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => (isActive ? 'active' : '')}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <label className="branch-pick">
          <span>আমার branch</span>
          <select
            value={branch?.id ?? ''}
            onChange={(e) => setBranchId(e.target.value)}
            disabled={branches.length === 0}
          >
            {branches.length === 0 && <option value="">কোনো branch নেই</option>}
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} - {b.name}
              </option>
            ))}
          </select>
        </label>
      </header>
      <div className="stripe" />
      <main className="page">
        {error && (
          <Alert>
            Branch তালিকা আনা যায়নি: {error}{' '}
            <button className="btn btn-sm btn-ghost" onClick={reload}>
              আবার চেষ্টা করুন
            </button>
          </Alert>
        )}
        <Routes>
          <Route path="/" element={<Navigate to="/students" replace />} />
          <Route path="/setup" element={<SetupPage />} />
          <Route path="/admission" element={<AdmissionPage />} />
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/students/:id" element={<StudentDetailPage />} />
          <Route path="/collections" element={<CollectionsPage />} />
          <Route path="/due-report" element={<DueReportPage />} />
          <Route path="*" element={<Alert kind="info">এই পাতাটি নেই। উপরের মেনু থেকে বেছে নিন।</Alert>} />
        </Routes>
      </main>
    </div>
  );
}
