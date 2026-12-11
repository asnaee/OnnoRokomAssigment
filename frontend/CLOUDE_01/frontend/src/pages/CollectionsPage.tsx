import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCollections } from '../api/endpoints';
import { Alert, Spinner, Stat } from '../components/ui';
import { useBranch } from '../context/BranchContext';
import { useLoad } from '../hooks/useLoad';
import { taka } from '../lib/format';
import { dhakaToday, fmtDhaka } from '../lib/time';

export default function CollectionsPage() {
  const { branches, branch } = useBranch();
  const [branchId, setBranchId] = useState('');
  const [date, setDate] = useState(dhakaToday());

  useEffect(() => {
    setBranchId(branch?.id ?? '');
  }, [branch?.id]);

  const ready = branchId !== '' && /^\d{4}-\d{2}-\d{2}$/.test(date);
  const { data, error, loading, reload } = useLoad(
    () => (ready ? getCollections(branchId, date) : Promise.resolve(null)),
    [branchId, date, ready],
  );

  return (
    <div className="stack">
      <h1>দৈনিক collection</h1>
      <section className="panel">
        <div className="form-row">
          <div className="field grow">
            <label htmlFor="cb">Branch</label>
            <select id="cb" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              {branches.length === 0 && <option value="">কোনো branch নেই</option>}
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} - {b.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="cd">তারিখ (ঢাকা)</label>
            <input id="cd" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <button className="btn btn-ghost" onClick={reload} disabled={!ready}>
            রিফ্রেশ
          </button>
        </div>
        {branches.length === 0 && (
          <Alert kind="info">
            আগে <Link to="/setup">Setup</Link> থেকে branch তৈরি করুন।
          </Alert>
        )}
        {error && <Alert>{error}</Alert>}
        {loading && !data && ready && <Spinner />}
      </section>

      {data && (
        <>
          <div className="grid-stats">
            <Stat label={`জমা (${data.paymentCount}টি payment)`} value={taka(data.totalCollected)} />
            <Stat label={`Reverse (${data.reversalCount}টি)`} value={taka(data.totalReversed)} />
            <Stat label="নিট collection" value={taka(data.netCollection)} accent />
          </div>

          <section className="panel">
            <h2>
              {data.branchName} ({data.branchCode}) · {data.date} তারিখে নেওয়া payment
            </h2>
            {data.payments.length === 0 ? (
              <p className="muted">এই দিনে কোনো payment নেই।</p>
            ) : (
              <div className="table-wrap">
                <table className="t">
                  <thead>
                    <tr>
                      <th>Receipt</th>
                      <th>Student</th>
                      <th className="right">অঙ্ক</th>
                      <th>সময়</th>
                      <th>অবস্থা</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.payments.map((p) => (
                      <tr key={p.paymentId} className={p.isReversed ? 'row-off' : ''}>
                        <td className="num">{p.receiptNo}</td>
                        <td>
                          <Link to={`/students/${p.studentId}`}>{p.studentName}</Link>
                        </td>
                        <td className="num right">{taka(p.amount)}</td>
                        <td className="num">{fmtDhaka(p.receivedAt)}</td>
                        <td>
                          {p.isReversed ? (
                            <span className="badge badge-off">পরে reverse হয়েছে</span>
                          ) : (
                            <span className="badge badge-ok">চালু</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="panel">
            <h2>এই দিনে করা reversal</h2>
            <p className="hint">Reversal গোনা হয় যেদিন reverse করা হয়েছে সেদিনে, মূল payment-এর branch-এ।</p>
            {data.reversals.length === 0 ? (
              <p className="muted">এই দিনে কোনো reversal নেই।</p>
            ) : (
              <div className="table-wrap">
                <table className="t">
                  <thead>
                    <tr>
                      <th>Receipt</th>
                      <th>Student</th>
                      <th className="right">অঙ্ক</th>
                      <th>কারণ</th>
                      <th>Reverse-এর সময়</th>
                      <th>মূল payment-এর সময়</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.reversals.map((r) => (
                      <tr key={r.reversalId}>
                        <td className="num">{r.receiptNo}</td>
                        <td>
                          <Link to={`/students/${r.studentId}`}>{r.studentName}</Link>
                        </td>
                        <td className="num right">{taka(r.amount)}</td>
                        <td>{r.reason}</td>
                        <td className="num">{fmtDhaka(r.reversedAt)}</td>
                        <td className="num">{fmtDhaka(r.paymentReceivedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
