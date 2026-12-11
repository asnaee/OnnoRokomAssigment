import { useState } from 'react';
import { Link } from 'react-router-dom';
import { listStudents } from '../api/endpoints';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { useBranch } from '../context/BranchContext';
import { useLoad } from '../hooks/useLoad';
import { taka } from '../lib/format';
import { fmtDhaka } from '../lib/time';

export function StudentsPage() {
  const { branches } = useBranch();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterBranchId, setFilterBranchId] = useState('');

  const { data: students, loading, error, reload } = useLoad(
    () => listStudents(searchQuery, filterBranchId),
    [searchQuery, filterBranchId]
  );

  return (
    <div className="cat-page-container">
      <div className="cat-page-header">
        <h2>👥 শিক্ষার্থী তালিকা ও বকেয়া হিসাব</h2>
        <p className="cat-page-subtitle">সকল শিক্ষার্থীর ভর্তি, মোট জমা এবং Due হিসাব সন্ধান ও পর্যবেক্ষণ করুন</p>
      </div>

      <div className="cat-card cat-mb-4">
        <div className="cat-card-body">
          <div className="cat-filter-bar">
            <div className="cat-filter-item cat-flex-2">
              <label className="cat-label">🔍 নাম বা মোবাইল নম্বর দিয়ে খুঁজুন:</label>
              <input
                type="text"
                className="cat-input"
                placeholder="যেমন: রহিম বা 01711..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="cat-filter-item">
              <label className="cat-label">🏬 ব্রাঞ্চ ফিল্টার:</label>
              <select
                className="cat-select"
                value={filterBranchId}
                onChange={(e) => setFilterBranchId(e.target.value)}
              >
                <option value="">সব ব্রাঞ্চ</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    [{b.code}] {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="cat-filter-item cat-align-end">
              <button type="button" className="cat-btn cat-btn-secondary" onClick={() => reload()}>
                🔄 রিফ্রেশ
              </button>
            </div>
          </div>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <div className="cat-card">
        <div className="cat-card-header">
          <h3>
            📋 মোট শিক্ষার্থী: {students?.length ?? 0} জন
          </h3>
        </div>
        <div className="cat-card-body">
          {loading ? (
            <p className="cat-loading-text">শিক্ষার্থী তালিকা লোড হচ্ছে...</p>
          ) : !students || students.length === 0 ? (
            <div className="cat-empty-box">
              <span className="cat-big-icon">🔍</span>
              <p>কোনো শিক্ষার্থী পাওয়া যায়নি।</p>
            </div>
          ) : (
            <div className="cat-table-wrapper">
              <table className="cat-table">
                <thead>
                  <tr>
                    <th>শিক্ষার্থীর নাম</th>
                    <th>মোবাইল</th>
                    <th>ব্রাঞ্চ</th>
                    <th>প্রোগ্রাম</th>
                    <th>মোট প্রদেয়</th>
                    <th>মোট জমা</th>
                    <th>Due (বকেয়া)</th>
                    <th>ভর্তির তারিখ</th>
                    <th>অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <Link to={`/students/${s.id}`} className="cat-link-bold">
                          {s.name}
                        </Link>
                      </td>
                      <td>{s.mobile}</td>
                      <td><Badge type="gray">{s.branchName}</Badge></td>
                      <td>{s.programName}</td>
                      <td>{taka(s.totalPayable)}</td>
                      <td className="cat-text-green">{taka(s.totalPaid)}</td>
                      <td>
                        {s.due > 0 ? (
                          <Badge type="red">{taka(s.due)} Due</Badge>
                        ) : (
                          <Badge type="green">পরিশোধিত ✅</Badge>
                        )}
                      </td>
                      <td className="cat-text-muted cat-text-sm">{fmtDhaka(s.createdAt)}</td>
                      <td>
                        <Link to={`/students/${s.id}`} className="cat-btn cat-btn-primary cat-btn-xs">
                          💳 টাকা নিন / Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
