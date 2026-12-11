import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listStudents } from '../api/endpoints';
import { Alert, Spinner } from '../components/ui';
import { useBranch } from '../context/BranchContext';
import { useLoad } from '../hooks/useLoad';
import { taka } from '../lib/format';

export default function StudentsPage() {
  const { branches } = useBranch();
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');
  const [branchId, setBranchId] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setSearch(input), 300);
    return () => clearTimeout(t);
  }, [input]);

  const { data, error, loading, reload } = useLoad(() => listStudents(search, branchId), [search, branchId]);

  return (
    <div className="stack">
      <h1>Student তালিকা</h1>
      <section className="panel">
        <div className="form-row">
          <div className="field grow">
            <label htmlFor="q">নাম বা মোবাইল দিয়ে খুঁজুন</label>
            <input id="q" value={input} onChange={(e) => setInput(e.target.value)} placeholder="যেমন: Rahim বা 0171" />
          </div>
          <div className="field">
            <label htmlFor="bf">ভর্তির branch</label>
            <select id="bf" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">সব branch</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} - {b.name}
                </option>
              ))}
            </select>
          </div>
          <button className="btn btn-ghost" onClick={reload}>
            রিফ্রেশ
          </button>
        </div>

        {error && <Alert>{error}</Alert>}
        {loading && !data && <Spinner />}
        {data && data.length === 0 && !error && (
          <p className="muted">কোনো student পাওয়া যায়নি। <Link to="/admission">ভর্তি</Link> পাতা থেকে নতুন student যোগ করুন।</p>
        )}
        {data && data.length > 0 && (
          <>
            <p className="muted">{data.length} জন student</p>
            <div className="table-wrap">
              <table className="t">
                <thead>
                  <tr>
                    <th>নাম</th>
                    <th>মোবাইল</th>
                    <th>Program</th>
                    <th className="right">মোট payable</th>
                    <th className="right">মোট জমা</th>
                    <th className="right">Due</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <Link to={`/students/${s.id}`}>{s.name}</Link>
                      </td>
                      <td className="num">{s.mobile}</td>
                      <td>
                        {s.programName}
                        <div className="muted small">{s.branchName}</div>
                      </td>
                      <td className="num right">{taka(s.totalPayable)}</td>
                      <td className="num right">{taka(s.totalPaid)}</td>
                      <td className="num right">
                        {s.due > 0 ? <strong>{taka(s.due)}</strong> : <span className="badge badge-ok">পরিশোধিত</span>}
                      </td>
                      <td className="right">
                        <Link className="btn btn-sm btn-ghost" to={`/students/${s.id}`}>
                          বিস্তারিত
                        </Link>
                      </td>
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
