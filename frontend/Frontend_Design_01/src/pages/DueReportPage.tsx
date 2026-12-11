import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDueReport } from '../api/endpoints';
import { Alert, Spinner, Stat } from '../components/ui';
import { useBranch } from '../context/BranchContext';
import { useLoad } from '../hooks/useLoad';
import { taka } from '../lib/format';

export default function DueReportPage() {
  const { branches, branch } = useBranch();
  const [branchId, setBranchId] = useState('');

  useEffect(() => {
    setBranchId(branch?.id ?? '');
  }, [branch?.id]);

  const { data, error, loading, reload } = useLoad(
    () => (branchId ? getDueReport(branchId) : Promise.resolve(null)),
    [branchId],
  );

  return (
    <div className="stack">
      <h1>Branch-এর due report</h1>
      <section className="panel">
        <div className="form-row">
          <div className="field grow">
            <label htmlFor="db">ভর্তির branch</label>
            <select id="db" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              {branches.length === 0 && <option value="">কোনো branch নেই</option>}
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} - {b.name}
                </option>
              ))}
            </select>
          </div>
          <button className="btn btn-ghost" onClick={reload} disabled={!branchId}>
            রিফ্রেশ
          </button>
        </div>
        <p className="hint">এই branch-এ ভর্তি হওয়া সব student-এর মোট due, program অনুযায়ী ভাগ করে।</p>
        {branches.length === 0 && (
          <Alert kind="info">
            আগে <Link to="/setup">Setup</Link> থেকে branch তৈরি করুন।
          </Alert>
        )}
        {error && <Alert>{error}</Alert>}
        {loading && !data && branchId && <Spinner />}
      </section>

      {data && (
        <>
          <div className="grid-stats">
            <Stat label={`মোট student (${data.branchName})`} value={data.studentCount} />
            <Stat label="মোট payable" value={taka(data.totalPayable)} />
            <Stat label="মোট জমা" value={taka(data.totalPaid)} />
            <Stat label="মোট due" value={taka(data.totalDue)} accent />
          </div>

          <section className="panel">
            <h2>Program অনুযায়ী due</h2>
            {data.programs.length === 0 ? (
              <p className="muted">এই branch-এ এখনো কোনো student ভর্তি হয়নি।</p>
            ) : (
              <div className="table-wrap">
                <table className="t">
                  <thead>
                    <tr>
                      <th>Program</th>
                      <th className="right">Student</th>
                      <th className="right">Due আছে এমন</th>
                      <th className="right">মোট payable</th>
                      <th className="right">মোট জমা</th>
                      <th className="right">মোট due</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.programs.map((p) => (
                      <tr key={p.programId}>
                        <td>{p.programName}</td>
                        <td className="num right">{p.studentCount}</td>
                        <td className="num right">{p.studentsWithDue}</td>
                        <td className="num right">{taka(p.totalPayable)}</td>
                        <td className="num right">{taka(p.totalPaid)}</td>
                        <td className="num right">
                          <strong>{taka(p.totalDue)}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td>মোট</td>
                      <td className="num right">{data.studentCount}</td>
                      <td className="num right">{data.programs.reduce((a, p) => a + p.studentsWithDue, 0)}</td>
                      <td className="num right">{taka(data.totalPayable)}</td>
                      <td className="num right">{taka(data.totalPaid)}</td>
                      <td className="num right">{taka(data.totalDue)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
