import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { errMsg } from '../api/client';
import { createStudent, listPrograms } from '../api/endpoints';
import type { StudentDetail } from '../api/types';
import { Alert, Spinner, Stat } from '../components/ui';
import { useBranch } from '../context/BranchContext';
import { useGuard } from '../hooks/useGuard';
import { useLoad } from '../hooks/useLoad';
import { taka } from '../lib/format';

function Result({ s, onAgain }: { s: StudentDetail; onAgain: () => void }) {
  return (
    <section className="panel">
      <Alert kind="success">ভর্তি সম্পন্ন হয়েছে।</Alert>
      <h2>
        {s.name} <span className="muted">({s.mobile})</span>
      </h2>
      <p className="muted">
        {s.programName} · Branch: {s.branchName}
      </p>
      <div className="table-wrap">
        <table className="t">
          <thead>
            <tr>
              <th>Course</th>
              <th className="right">Fee</th>
              <th className="right">Discount</th>
              <th className="right">Payable</th>
            </tr>
          </thead>
          <tbody>
            {s.courses.map((c) => (
              <tr key={c.courseId}>
                <td>{c.courseName}</td>
                <td className="num right">{taka(c.fee)}</td>
                <td className="num right">{taka(c.discount)}</td>
                <td className="num right">{taka(c.payable)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>মোট</td>
              <td className="num right">{taka(s.totalFee)}</td>
              <td className="num right">{taka(s.discountAmount)}</td>
              <td className="num right">{taka(s.totalPayable)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div className="grid-stats">
        <Stat label="Discount" value={`${s.discountPercent}%`} />
        <Stat label="মোট payable" value={taka(s.totalPayable)} accent />
        <Stat label="মোট জমা" value={taka(s.totalPaid)} />
        <Stat label="Due" value={taka(s.due)} />
      </div>
      <div className="actions">
        <Link className="btn" to={`/students/${s.id}`}>
          Student-এর পাতায় যান
        </Link>
        <button className="btn btn-ghost" onClick={onAgain}>
          আরেকজনকে ভর্তি করান
        </button>
      </div>
    </section>
  );
}

export default function AdmissionPage() {
  const { branch } = useBranch();
  const programs = useLoad(() => listPrograms(), []);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [programId, setProgramId] = useState('');
  const [courseIds, setCourseIds] = useState<string[]>([]);
  const [discount, setDiscount] = useState('0');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<StudentDetail | null>(null);
  const { busy, run } = useGuard();

  const program = programs.data?.find((p) => p.id === programId) ?? null;

  const toggle = (id: string) =>
    setCourseIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!branch) return setError('আগে Setup থেকে একটি branch তৈরি করে উপরে বেছে নিন।');
    if (!name.trim()) return setError('Student-এর নাম দিতে হবে।');
    const m = mobile.trim().replace(/[\s-]/g, '');
    if (!/^\+?[0-9]{7,15}$/.test(m)) return setError('মোবাইল নম্বর ঠিক নেই (৭ থেকে ১৫ digit, শুরুতে + থাকতে পারে)।');
    if (!program) return setError('Program বাছাই করতে হবে।');
    if (courseIds.length === 0) return setError('কমপক্ষে একটি course বাছাই করতে হবে।');
    const d = discount.trim() === '' ? '0' : discount.trim();
    if (!/^\d{1,3}(\.\d{1,2})?$/.test(d) || Number(d) > 100)
      return setError('Discount ০ থেকে ১০০ এর মধ্যে হতে হবে, দশমিকের পর সর্বোচ্চ ২ ঘর।');

    void run(async () => {
      try {
        const s = await createStudent({
          name: name.trim(),
          mobile: m,
          branchId: branch.id,
          programId: program.id,
          courseIds,
          discountPercent: Number(d),
        });
        setResult(s);
        setName('');
        setMobile('');
        setProgramId('');
        setCourseIds([]);
        setDiscount('0');
      } catch (err) {
        setError(errMsg(err));
      }
    });
  };

  if (result) return <Result s={result} onAgain={() => setResult(null)} />;

  return (
    <div className="stack">
      <h1>ভর্তি</h1>
      {!branch && (
        <Alert kind="info">
          ভর্তির আগে একটি branch লাগবে। <Link to="/setup">Setup</Link> থেকে branch তৈরি করুন।
        </Alert>
      )}
      <form className="panel" onSubmit={submit}>
        <p className="muted">ভর্তি হবে এই branch-এ: <strong>{branch ? `${branch.code} - ${branch.name}` : '—'}</strong></p>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="st-name">Student-এর নাম</label>
            <input id="st-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={150} />
          </div>
          <div className="field">
            <label htmlFor="st-mobile">মোবাইল</label>
            <input id="st-mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} inputMode="tel" placeholder="01XXXXXXXXX" />
          </div>
          <div className="field">
            <label htmlFor="st-program">Program</label>
            <select
              id="st-program"
              value={programId}
              onChange={(e) => {
                setProgramId(e.target.value);
                setCourseIds([]);
              }}
            >
              <option value="">— বাছাই করুন —</option>
              {programs.data?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="st-discount">Discount (%)</label>
            <input id="st-discount" value={discount} onChange={(e) => setDiscount(e.target.value)} inputMode="decimal" />
          </div>
        </div>

        {programs.loading && !programs.data && <Spinner />}
        {programs.error && <Alert>{programs.error}</Alert>}

        {program && (
          <fieldset className="courses">
            <legend>Course বাছাই করুন</legend>
            {program.courses.map((c) => (
              <label className="check" key={c.id}>
                <input type="checkbox" checked={courseIds.includes(c.id)} onChange={() => toggle(c.id)} />
                <span>{c.name}</span>
                <span className="num">{taka(c.fee)}</span>
              </label>
            ))}
          </fieldset>
        )}

        {error && <Alert>{error}</Alert>}
        <div className="actions">
          <button className="btn" type="submit" disabled={busy || !branch}>
            {busy ? 'সংরক্ষণ হচ্ছে...' : 'ভর্তি সংরক্ষণ করুন'}
          </button>
        </div>
      </form>
    </div>
  );
}
