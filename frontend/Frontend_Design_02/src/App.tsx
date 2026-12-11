import { Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { SetupPage } from './pages/SetupPage';
import { AdmissionPage } from './pages/AdmissionPage';
import { StudentsPage } from './pages/StudentsPage';
import { StudentDetailPage } from './pages/StudentDetailPage';
import { CollectionsPage } from './pages/CollectionsPage';
import { DueReportPage } from './pages/DueReportPage';

export function App() {
  return (
    <div className="cat-app-wrapper">
      <Navbar />
      <main className="cat-main-content">
        <Routes>
          <Route path="/" element={<Navigate to="/students" replace />} />
          <Route path="/setup" element={<SetupPage />} />
          <Route path="/admission" element={<AdmissionPage />} />
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/students/:id" element={<StudentDetailPage />} />
          <Route path="/collections" element={<CollectionsPage />} />
          <Route path="/due-report" element={<DueReportPage />} />
          <Route path="*" element={<Navigate to="/students" replace />} />
        </Routes>
      </main>
      <footer className="cat-footer">
        <div className="cat-footer-inner">
          <p>⚡ Student Fee Ledger & Payment Management System — Caterpillar Theme UI</p>
          <p className="cat-text-muted cat-text-xs">
            Powered by React 18 + TypeScript + Vite | API Endpoint Base: http://localhost:8080
          </p>
        </div>
      </footer>
    </div>
  );
}
export default App;
