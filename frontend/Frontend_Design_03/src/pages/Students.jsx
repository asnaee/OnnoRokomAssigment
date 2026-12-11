import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import Notice from "../components/Notice";
import { money } from "../format";

export default function Students() {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [onlyDue, setOnlyDue] = useState(false);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const reqId = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const id = ++reqId.current;
    setLoading(true);
    api
      .students(debounced)
      .then((d) => {
        if (id !== reqId.current) return;
        setRows(d);
        setError("");
      })
      .catch((e) => {
        if (id === reqId.current) setError(e.message);
      })
      .finally(() => {
        if (id === reqId.current) setLoading(false);
      });
  }, [debounced]);

  const shown = useMemo(() => (onlyDue ? rows.filter((r) => r.due > 0) : rows), [rows, onlyDue]);
  const totals = useMemo(
    () => ({
      payable: shown.reduce((s, r) => s + r.totalPayable, 0),
      paid: shown.reduce((s, r) => s + r.totalPaid, 0),
      due: shown.reduce((s, r) => s + r.due, 0),
    }),
    [shown]
  );

  return (
    <div className="page">
      <h1>Student তালিকা</h1>

      <section className="card">
        <div className="toolbar">
          <label className="field grow">
            <span>নাম বা মোবাইল দিয়ে খুঁজুন</span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="যেমন: রহিম বা 0171"
            />
          </label>
          <label className="check">
            <input type="checkbox" checked={onlyDue} onChange={(e) => setOnlyDue(e.target.checked)} />
            <span>শুধু যাদের due আছে</span>
          </label>
        </div>

        <Notice kind="error">{error}</Notice>

        <div className="table-wrap spaced">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Program</th>
                <th className="num">মোট payable</th>
                <th className="num">মোট জমা</th>
                <th className="num">Due</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={6} className="empty">লোড হচ্ছে...</td></tr>}
              {!loading && shown.length === 0 && (
                <tr><td colSpan={6} className="empty">{debounced ? "এই খোঁজে কোনো student পাওয়া যায়নি।" : "কোনো student নেই।"}</td></tr>
              )}
              {!loading &&
                shown.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="strong">{s.name}</div>
                      <div className="muted small">{s.mobile} · {s.branchName}</div>
                    </td>
                    <td>{s.programName}</td>
                    <td className="num">{money(s.totalPayable)}</td>
                    <td className="num">{money(s.totalPaid)}</td>
                    <td className="num">
                      {s.due > 0 ? <span className="badge badge-yellow">{money(s.due)}</span> : <span className="muted">{money(0)}</span>}
                    </td>
                    <td className="num"><Link className="btn btn-ghost btn-sm" to={`/students/${s.id}`}>বিস্তারিত</Link></td>
                  </tr>
                ))}
            </tbody>
            {!loading && shown.length > 0 && (
              <tfoot>
                <tr>
                  <td colSpan={2}>মোট ({shown.length} জন)</td>
                  <td className="num">{money(totals.payable)}</td>
                  <td className="num">{money(totals.paid)}</td>
                  <td className="num">{money(totals.due)}</td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>
    </div>
  );
}
