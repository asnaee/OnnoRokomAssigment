import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useBranch } from "../BranchContext";
import NeedBranch from "../components/NeedBranch";
import Notice from "../components/Notice";
import { dhakaDateTime, dhakaToday, money } from "../format";

export default function Collections() {
  const { branch } = useBranch();
  const [date, setDate] = useState(dhakaToday());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [due, setDue] = useState(null);
  const [dueError, setDueError] = useState("");

  const branchId = branch?.id;

  useEffect(() => {
    if (!branchId || !date) return;
    let alive = true;
    setLoading(true);
    setError("");
    api
      .collections(branchId, date)
      .then((d) => alive && setReport(d))
      .catch((e) => {
        if (alive) {
          setReport(null);
          setError(e.message);
        }
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [branchId, date]);

  useEffect(() => {
    if (!branchId) return;
    let alive = true;
    setDueError("");
    api
      .dueReport(branchId)
      .then((d) => alive && setDue(d))
      .catch((e) => {
        if (alive) {
          setDue(null);
          setDueError(e.message);
        }
      });
    return () => {
      alive = false;
    };
  }, [branchId]);

  return (
    <div className="page">
      <h1>দৈনিক collection</h1>
      <NeedBranch />

      <section className="card">
        <div className="toolbar">
          <label className="field">
            <span>তারিখ (বাংলাদেশ)</span>
            <input type="date" value={date} max={dhakaToday()} onChange={(e) => setDate(e.target.value)} />
          </label>
          <div className="field grow">
            <span>Branch</span>
            <div className="static-field">{branch ? `${branch.code} - ${branch.name}` : "-"}</div>
          </div>
        </div>

        <Notice kind="error">{error}</Notice>
        {loading && <p className="muted">লোড হচ্ছে...</p>}

        {report && !loading && (
          <>
            <div className="stats spaced">
              <div className="stat"><span>মোট জমা ({report.paymentCount}টি)</span><strong>{money(report.totalCollected)}</strong></div>
              <div className="stat"><span>মোট reversal ({report.reversalCount}টি)</span><strong>{money(report.totalReversed)}</strong></div>
              <div className="stat stat-hot"><span>নিট collection</span><strong>{money(report.netCollection)}</strong></div>
            </div>
            <p className="hint">
              Payment গোনা হয় টাকা নেওয়ার দিনে। Reversal গোনা হয় যেদিন reverse করা হয়েছে সেদিনে, মূল payment-এর branch-এ। তাই পরে reverse হলেও পুরনো দিনের হিসাব বদলায় না।
            </p>

            <h2>এই দিনে নেওয়া payment</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>রসিদ</th>
                    <th>Student</th>
                    <th className="num">টাকা</th>
                    <th>সময়</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {report.payments.length === 0 && <tr><td colSpan={5} className="empty">এই দিনে কোনো payment নেই।</td></tr>}
                  {report.payments.map((p) => (
                    <tr key={p.paymentId}>
                      <td className="mono">{p.receiptNo}</td>
                      <td><Link to={`/students/${p.studentId}`}>{p.studentName}</Link></td>
                      <td className="num">{money(p.amount)}</td>
                      <td>{dhakaDateTime(p.receivedAt)}</td>
                      <td>{p.isReversed && <span className="badge badge-danger">পরে reverse হয়েছে</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h2 className="gap-top">এই দিনে হওয়া reversal</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>রসিদ</th>
                    <th>Student</th>
                    <th className="num">টাকা</th>
                    <th>Reverse-এর সময়</th>
                    <th>কারণ</th>
                  </tr>
                </thead>
                <tbody>
                  {report.reversals.length === 0 && <tr><td colSpan={5} className="empty">এই দিনে কোনো reversal নেই।</td></tr>}
                  {report.reversals.map((r) => (
                    <tr key={r.reversalId}>
                      <td className="mono">{r.receiptNo}</td>
                      <td><Link to={`/students/${r.studentId}`}>{r.studentName}</Link></td>
                      <td className="num">{money(r.amount)}</td>
                      <td>{dhakaDateTime(r.reversedAt)}</td>
                      <td>{r.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="card">
        <h2>Branch-এর due report (program অনুযায়ী)</h2>
        <p className="hint">এই branch-এ ভর্তি সব student-এর মোট due।</p>
        <Notice kind="error">{dueError}</Notice>
        {due && (
          <>
            <div className="stats">
              <div className="stat"><span>Student ({due.studentCount} জন) · মোট payable</span><strong>{money(due.totalPayable)}</strong></div>
              <div className="stat"><span>মোট জমা</span><strong>{money(due.totalPaid)}</strong></div>
              <div className="stat stat-hot"><span>মোট due</span><strong>{money(due.totalDue)}</strong></div>
            </div>
            <div className="table-wrap spaced">
              <table>
                <thead>
                  <tr>
                    <th>Program</th>
                    <th className="num">Student</th>
                    <th className="num">Due আছে</th>
                    <th className="num">Payable</th>
                    <th className="num">জমা</th>
                    <th className="num">Due</th>
                  </tr>
                </thead>
                <tbody>
                  {due.programs.length === 0 && <tr><td colSpan={6} className="empty">এই branch-এ কোনো student ভর্তি হয়নি।</td></tr>}
                  {due.programs.map((p) => (
                    <tr key={p.programId}>
                      <td>{p.programName}</td>
                      <td className="num">{p.studentCount}</td>
                      <td className="num">{p.studentsWithDue}</td>
                      <td className="num">{money(p.totalPayable)}</td>
                      <td className="num">{money(p.totalPaid)}</td>
                      <td className="num">{money(p.totalDue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
