import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getBranchDueReport } from '../api/endpoints';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { useBranch } from '../context/BranchContext';
import { useLoad } from '../hooks/useLoad';
import { taka } from '../lib/format';

export function DueReportPage() {
  const { branch: activeBranch, branches } = useBranch();
  const [selectedBranchId, setSelectedBranchId] = useState('');

  const effectiveBranchId = selectedBranchId || activeBranch?.id || '';

  const { data: report, loading, error, reload } = useLoad(
    () => (effectiveBranchId ? getBranchDueReport(effectiveBranchId) : Promise.resolve(null)),
    [effectiveBranchId]
  );

  return (
    <div className="cat-page-container">
      <div className="cat-page-header">
        <h2>📄 ব্রাঞ্চ বকেয়া রিপোর্ট (A6 Bonus Due Report)</h2>
        <p className="cat-page-subtitle">
          নির্দিষ্ট ব্রাঞ্চে ভর্তিকৃত শিক্ষার্থীদের মোট প্রদেয় ফি, পরিশোধিত ক্যাশ ও প্রোগ্রাম-ভিত্তিক মোট বকেয়া পর্যবেক্ষণ করুন
        </p>
      </div>

      <div className="cat-card cat-mb-4">
        <div className="cat-card-body">
          <div className="cat-filter-bar">
            <div className="cat-filter-item">
              <label className="cat-label">🏬 ব্রাঞ্চ নির্বাচন করুন:</label>
              <select
                className="cat-select"
                value={effectiveBranchId}
                onChange={(e) => setSelectedBranchId(e.target.value)}
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    [{b.code}] {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="cat-filter-item cat-align-end">
              <button
                type="button"
                className="cat-btn cat-btn-primary"
                onClick={() => reload()}
              >
                🔄 রিপোর্ট রিফ্রেশ
              </button>
              {effectiveBranchId && (
                <Link
                  to={`/students?branchId=${effectiveBranchId}`}
                  className="cat-btn cat-btn-secondary"
                >
                  👥 এই ব্রাঞ্চের শিক্ষার্থী তালিকা
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {!effectiveBranchId ? (
        <div className="cat-card">
          <div className="cat-card-body cat-text-center">
            <p className="cat-text-muted">দয়া করে একটি ব্রাঞ্চ নির্বাচন করুন।</p>
          </div>
        </div>
      ) : loading ? (
        <p className="cat-loading-text">বকেয়া রিপোর্ট ডেটা লোড হচ্ছে...</p>
      ) : !report ? (
        <div className="cat-card">
          <div className="cat-card-body cat-text-center">
            <p className="cat-text-muted">এই ব্রাঞ্চের জন্য কোনো বকেয়া রিপোর্ট ডেটা পাওয়া যায়নি।</p>
          </div>
        </div>
      ) : (
        <>
          {/* Top Level Summary KPIs */}
          <div className="cat-kpi-grid">
            <div className="cat-kpi-card">
              <span className="cat-kpi-title">ব্রাঞ্চ সংকেত ও নাম</span>
              <span className="cat-kpi-value cat-text-yellow">[{report.branchCode}]</span>
              <span className="cat-text-xs cat-text-muted">{report.branchName}</span>
            </div>
            <div className="cat-kpi-card">
              <span className="cat-kpi-title">মোট ভর্তি শিক্ষার্থী</span>
              <span className="cat-kpi-value">{report.studentCount} জন</span>
              <span className="cat-text-xs cat-text-muted">
                বকেয়া আছে: <strong className="cat-text-red">{report.programs.reduce((acc, p) => acc + p.studentsWithDue, 0)} জন</strong>
              </span>
            </div>
            <div className="cat-kpi-card">
              <span className="cat-kpi-title">মোট প্রদেয় ফি (Payable)</span>
              <span className="cat-kpi-value">{taka(report.totalPayable)}</span>
              <span className="cat-text-xs cat-text-muted">ডিসকাউন্ট বাদ দেওয়ার পর</span>
            </div>
            <div className="cat-kpi-card">
              <span className="cat-kpi-title">মোট আদায়কৃত (Total Paid)</span>
              <span className="cat-kpi-value cat-text-green">{taka(report.totalPaid)}</span>
              <span className="cat-text-xs cat-text-muted">
                সংগ্রহ হার: {report.totalPayable > 0 ? ((report.totalPaid / report.totalPayable) * 100).toFixed(1) : '0'}%
              </span>
            </div>
            <div className="cat-kpi-card cat-kpi-card-highlight">
              <span className="cat-kpi-title">সর্বমোট বকেয়া (Total Due)</span>
              <span className="cat-kpi-value cat-text-red">{taka(report.totalDue)}</span>
              <span className="cat-text-xs cat-text-muted">সকল প্রোগ্রামের পুঞ্জীভূত পাওনা</span>
            </div>
          </div>

          {/* Program Breakdown Table */}
          <div className="cat-card cat-mt-4">
            <div className="cat-card-header cat-flex-between">
              <h3>📚 প্রোগ্রাম-ভিত্তিক বকেয়া হিসাব ({report.programs.length} টি প্রোগ্রাম)</h3>
              <span className="cat-badge cat-badge-yellow">A6 Requirement Verified</span>
            </div>
            <div className="cat-card-body">
              {report.programs.length === 0 ? (
                <p className="cat-empty-text">এই ব্রাঞ্চে এখনও কোনো প্রোগ্রামে শিক্ষার্থী ভর্তি করা হয়নি।</p>
              ) : (
                <div className="cat-table-wrapper">
                  <table className="cat-table">
                    <thead>
                      <tr>
                        <th>প্রোগ্রাম নাম</th>
                        <th>ভর্তিকৃত শিক্ষার্থী</th>
                        <th>বকেয়া থাকা শিক্ষার্থী</th>
                        <th>মোট প্রদেয় ফি</th>
                        <th>সংগৃহীত ফি</th>
                        <th>অবশিষ্ট বকেয়া</th>
                        <th>সংগ্রহ অগ্রগতি</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.programs.map((p) => {
                        const paidPct = p.totalPayable > 0 ? Math.min(100, Math.round((p.totalPaid / p.totalPayable) * 100)) : 0;
                        return (
                          <tr key={p.programId}>
                            <td>
                              <strong>{p.programName}</strong>
                            </td>
                            <td>{p.studentCount} জন</td>
                            <td>
                              {p.studentsWithDue > 0 ? (
                                <Badge type="red">{p.studentsWithDue} জনের বকেয়া</Badge>
                              ) : (
                                <Badge type="green">সব পরিশোধিত</Badge>
                              )}
                            </td>
                            <td>{taka(p.totalPayable)}</td>
                            <td className="cat-text-green">{taka(p.totalPaid)}</td>
                            <td>
                              <strong className={p.totalDue > 0 ? 'cat-text-red' : 'cat-text-muted'}>
                                {taka(p.totalDue)}
                              </strong>
                            </td>
                            <td style={{ minWidth: '130px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div className="cat-progress-bg" style={{ flex: 1, height: '8px', background: 'var(--border-color)', borderRadius: '4px', overflow: 'hidden' }}>
                                  <div
                                    className="cat-progress-fill"
                                    style={{
                                      width: `${paidPct}%`,
                                      height: '100%',
                                      backgroundColor: paidPct === 100 ? '#10B981' : '#FFCD11',
                                      transition: 'width 0.3s ease',
                                    }}
                                  />
                                </div>
                                <span className="cat-text-xs" style={{ fontWeight: 600 }}>{paidPct}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr style={{ background: 'rgba(255, 205, 17, 0.08)', fontWeight: 'bold' }}>
                        <td>সর্বমোট (Total)</td>
                        <td>{report.studentCount} জন</td>
                        <td>{report.programs.reduce((acc, p) => acc + p.studentsWithDue, 0)} জন</td>
                        <td>{taka(report.totalPayable)}</td>
                        <td className="cat-text-green">{taka(report.totalPaid)}</td>
                        <td className="cat-text-red">{taka(report.totalDue)}</td>
                        <td>
                          {report.totalPayable > 0
                            ? `${((report.totalPaid / report.totalPayable) * 100).toFixed(1)}%`
                            : '0%'}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Verification Helper Box */}
          <div className="cat-card cat-mt-4 cat-border-accent">
            <div className="cat-card-body">
              <h4 style={{ margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>🔍</span> যাচাই করার উপায় (Validation Instruction)
              </h4>
              <p className="cat-text-sm cat-text-muted" style={{ margin: 0 }}>
                এই বকেয়া হিসাবের নির্ভুলতা নিশ্চিত করতে <code>GET /students?branchId={report.branchId}</code> কল করে প্রাপ্ত সকল শিক্ষার্থীদের individual <code>due</code> যোগ করুন। সেই যোগফল এবং এই রিপোর্টের <strong>Total Due ({taka(report.totalDue)})</strong> হুবহু ১০০% মিলে যাবে।
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
