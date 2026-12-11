import { Link, useLocation } from 'react-router-dom';
import { useBranch } from '../context/BranchContext';
import { ThemeToggle } from './ThemeToggle';

export function Navbar() {
  const { branches, branch, setBranchId, loading } = useBranch();
  const location = useLocation();

  const navItems = [
    { path: '/setup', label: 'Setup (অ্যাডমিন)', icon: '⚙️' },
    { path: '/admission', label: 'ভর্তি ফরম', icon: '📝' },
    { path: '/students', label: 'শিক্ষার্থী তালিকা', icon: '👥' },
    { path: '/collections', label: 'দৈনিক কালেকশন', icon: '📊' },
    { path: '/due-report', label: 'বকেয়া রিপোর্ট (A6)', icon: '📉' },
  ];

  return (
    <header className="cat-header">
      <div className="cat-header-inner">
        <div className="cat-brand">
          <Link to="/students" className="cat-brand-link">
            <span className="cat-brand-logo">CAT</span>
            <span className="cat-brand-title">Fee Ledger System</span>
          </Link>
        </div>

        <div className="cat-header-controls" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="cat-cashier-selector">
            <label htmlFor="branch-select" className="cat-select-label">
              <span className="cat-icon">🏬</span> ক্যাশিয়ার ব্রাঞ্চ:
            </label>
            {loading ? (
              <span className="cat-loading-inline">লোড হচ্ছে...</span>
            ) : branches.length === 0 ? (
              <span className="cat-no-branch">কোনো ব্রাঞ্চ নেই (Setup করুন)</span>
            ) : (
              <select
                id="branch-select"
                className="cat-select"
                value={branch?.id ?? ''}
                onChange={(e) => setBranchId(e.target.value)}
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    [{b.code}] {b.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <ThemeToggle />
        </div>
      </div>

      <nav className="cat-nav">
        <div className="cat-nav-pills">
          {navItems.map((item) => {
            const isActive =
              location.pathname === item.path ||
              (item.path === '/students' && location.pathname.startsWith('/students/'));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`cat-nav-item ${isActive ? 'active' : ''}`}
              >
                <span className="cat-nav-icon">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </header>
  );
}
