import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getCollections } from '../api/endpoints';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { useBranch } from '../context/BranchContext';
import { useLoad } from '../hooks/useLoad';
import { taka } from '../lib/format';
import { dhakaToday, fmtDhaka } from '../lib/time';

export function CollectionsPage() {
  const { branch: activeBranch, branches } = useBranch();
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [selectedDate, setSelectedDate] = useState(dhakaToday());

  const effectiveBranchId = selectedBranchId || activeBranch?.id || '';

  const { data: report, loading, error, reload } = useLoad(
    () => (effectiveBranchId ? getCollections(effectiveBranchId, selectedDate) : Promise.resolve(null)),
    [effectiveBranchId, selectedDate]
  );

  return (
    <div className="cat-page-container">
      <div className="cat-page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2>📊 দৈনিক কালেকশন রিপোর্ট</h2>
          <p className="cat-page-subtitle">ব্রাঞ্চ ও তারিখ অনুযায়ী দিনশেষে গ্রস কালেকশন, রিভার্সাল ও নেট ক্যাশ হিসাব মেলান</p>
        </div>
        <Link to="/due-report" className="cat-btn cat-btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <span>📉</span> ব্রাঞ্চ বকেয়া রিপোর্ট (A6 Bonus) ➔
        </Link>
      </div>

      <div className="cat-card cat-mb-4">
        <div className="cat-card-body">
          <div className="cat-filter-bar">
            <div className="cat-filter-item">
              <label className="cat-label">🏬 ব্রাঞ্চ নির্বাচন:</label>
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

            <div className="cat-filter-item">
              <label className="cat-label">📅 তারিখ (ঢাকা সময়):</label>
              <input
                type="date"
                className="cat-input"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>

            <div className="cat-filter-item cat-align-end">
              <button
                type="button"
                className="cat-btn cat-btn-secondary"
                onClick={() => setSelectedDate(dhakaToday())}
              >
                📆 আজকের তারিখ
              </button>
              <button
                type="button"
                className="cat-btn cat-btn-primary"
                onClick={() => reload()}
              >
                🔄 রিপোর্ট রিফ্রেশ
              </button>
            </div>
          </div>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {!effectiveBranchId ? (
        <div className="cat-card">
          <div className="cat-card-body cat-text-center">
            <p className="cat-text-muted">ব্রাঞ্চ সিলেক্ট করুন।</p>
          </div>
        </div>
      ) : loading ? (
        <p className="cat-loading-text">কালেকশন রিপোর্ট লোড হচ্ছে...</p>
      ) : !report ? (
        <div className="cat-card">
          <div className="cat-card-body cat-text-center">
            <p className="cat-text-muted">কোনো ডেটা নেই।</p>
          </div>
        </div>
      ) : (
        <>
          <div className="cat-kpi-grid">
            <div className="cat-kpi-card">
              <span className="cat-kpi-title">মোট প্রাপ্তি (Gross Payments)</span>
              <span className="cat-kpi-value cat-text-green">{taka(report.totalCollected)}</span>
              <span className="cat-text-xs cat-text-muted">{report.totalPaymentsCount}টি রসিদ</span>
            </div>
            <div className="cat-kpi-card">
              <span className="cat-kpi-title">মোট রিভার্সড (Reversals)</span>
              <span className="cat-kpi-value cat-text-red">-{taka(report.totalReversed)}</span>
              <span className="cat-text-xs cat-text-muted">{report.totalReversalsCount}টি রিভার্সাল</span>
            </div>
            <div className="cat-kpi-card cat-kpi-card-highlight">
              <span className="cat-kpi-title">আজকের নেট কালেকশন (Net Cash)</span>
              <span className="cat-kpi-value cat-text-yellow">{taka(report.netCollection)}</span>
              <span className="cat-text-xs cat-text-muted">ক্যাশ মেলাতে এটি ব্যবহার করুন</span>
            </div>
          </div>

          <div className="cat-grid-2 cat-mt-4">
            <div className="cat-card">
              <div className="cat-card-header">
                <h3>💵 গ্রহিত পেমেন্টসমূহ ({report.payments.length})</h3>
              </div>
              <div className="cat-card-body">
                {report.payments.length === 0 ? (
                  <p className="cat-empty-text">এই তারিখে কোনো জমা হয়নি।</p>
                ) : (
                  <div className="cat-table-wrapper">
                    <table className="cat-table cat-table-sm">
                      <thead>
                        <tr>
                          <th>রসিদ</th>
                          <th>শিক্ষার্থী</th>
                          <th>টাকা</th>
                          <th>সময় (ঢাকা)</th>
                          <th>স্ট্যাটাস</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.payments.map((p) => (
                          <tr key={p.paymentId} className={p.isReversed ? 'cat-row-muted' : ''}>
                            <td><span className="cat-code-badge">{p.receiptNo}</span></td>
                            <td>{p.studentName}</td>
                            <td>
                              <strong className={p.isReversed ? 'cat-strike' : 'cat-text-green'}>
                                {taka(p.amount)}
                              </strong>
                            </td>
                            <td className="cat-text-xs">{fmtDhaka(p.receivedAt)}</td>
                            <td>
                              {p.isReversed ? (
                                <Badge type="red">রিভার্সড</Badge>
                              ) : (
                                <Badge type="green">ভ্যালিড</Badge>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="cat-card">
              <div className="cat-card-header">
                <h3>🔄 সংগৃহীত রিভার্সালসমূহ ({report.reversals.length})</h3>
              </div>
              <div className="cat-card-body">
                {report.reversals.length === 0 ? (
                  <p className="cat-empty-text">এই তারিখে কোনো রিভার্সাল ঘটেনি।</p>
                ) : (
                  <div className="cat-table-wrapper">
                    <table className="cat-table cat-table-sm">
                      <thead>
                        <tr>
                          <th>মূল রসিদ</th>
                          <th>শিক্ষার্থী</th>
                          <th>পরিমাণ</th>
                          <th>কারণ</th>
                          <th>রিভার্স সময় (ঢাকা)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {report.reversals.map((r) => (
                          <tr key={r.reversalId}>
                            <td><span className="cat-code-badge">{r.receiptNo}</span></td>
                            <td>{r.studentName}</td>
                            <td className="cat-text-red"><strong>-{taka(r.amount)}</strong></td>
                            <td className="cat-text-xs">{r.reason}</td>
                            <td className="cat-text-xs">{fmtDhaka(r.reversedAt)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
