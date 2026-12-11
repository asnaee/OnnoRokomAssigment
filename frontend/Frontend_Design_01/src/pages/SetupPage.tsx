import { useRef, useState, type FormEvent } from 'react';
import { errMsg } from '../api/client';
import { createBranch, createProgram, listPrograms, updateCourseFee } from '../api/endpoints';
import type { Course } from '../api/types';
import { Alert, Spinner } from '../components/ui';
import { useBranch } from '../context/BranchContext';
import { useGuard } from '../hooks/useGuard';
import { useLoad } from '../hooks/useLoad';
import { parseWhole, taka } from '../lib/format';

type Msg = { kind: 'error' | 'success'; text: string } | null;

function BranchSection() {
  const { branches, reload } = useBranch();
  const [name, setName] = useState('');
  const [msg, setMsg] = useState<Msg>(null);
  const { busy, run } = useGuard();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) {
      setMsg({ kind: 'error', text: 'Branch-এর নাম দিতে হবে।' });
      return;
    }
    void run(async () => {
      setMsg(null);
      try {
        const b = await createBranch(n);
        setName('');
        setMsg({ kind: 'success', text: `Branch তৈরি হয়েছে: ${b.code} - ${b.name}` });
        reload();
      } catch (err) {
        setMsg({ kind: 'error', text: errMsg(err) });
      }
    });
  };

  return (
    <section className="panel">
      <h2>Branch তৈরি</h2>
      <form onSubmit={submit} className="form-row">
        <div className="field grow">
          <label htmlFor="branch-name">Branch-এর নাম</label>
          <input id="branch-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={150} />
        </div>
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'তৈরি হচ্ছে...' : 'Branch তৈরি করুন'}
        </button>
      </form>
      <p className="hint">Branch-এর ৩ digit code (001, 002...) নিজে থেকে বসে যাবে।</p>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      {branches.length > 0 && (
        <div className="table-wrap">
          <table className="t">
            <thead>
              <tr>
                <th>Code</th>
                <th>নাম</th>
              </tr>
            </thead>
            <tbody>
              {branches.map((b) => (
                <tr key={b.id}>
                  <td className="num">{b.code}</td>
                  <td>{b.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

interface CourseRow {
  rid: number;
  name: string;
  fee: string;
}

function ProgramCreate({ onCreated }: { onCreated: () => void }) {
  const counter = useRef(1);
  const newRow = (): CourseRow => ({ rid: counter.current++, name: '', fee: '' });
  const [name, setName] = useState('');
  const [rows, setRows] = useState<CourseRow[]>(() => [newRow()]);
  const [msg, setMsg] = useState<Msg>(null);
  const { busy, run } = useGuard();

  const patch = (rid: number, p: Partial<CourseRow>) =>
    setRows((rs) => rs.map((r) => (r.rid === rid ? { ...r, ...p } : r)));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const pn = name.trim();
    if (!pn) {
      setMsg({ kind: 'error', text: 'Program-এর নাম দিতে হবে।' });
      return;
    }
    const courses: { name: string; fee: number }[] = [];
    const seen = new Set<string>();
    for (const r of rows) {
      const cn = r.name.trim();
      if (!cn) {
        setMsg({ kind: 'error', text: 'প্রতিটা course-এর নাম দিতে হবে (খালি সারি মুছে দিন)।' });
        return;
      }
      if (seen.has(cn.toLowerCase())) {
        setMsg({ kind: 'error', text: `"${cn}" course দুইবার দেওয়া হয়েছে।` });
        return;
      }
      seen.add(cn.toLowerCase());
      const fee = parseWhole(r.fee);
      if (fee === null) {
        setMsg({ kind: 'error', text: `"${cn}" course-এর fee পূর্ণ টাকার সংখ্যা হতে হবে।` });
        return;
      }
      courses.push({ name: cn, fee });
    }
    if (courses.length === 0) {
      setMsg({ kind: 'error', text: 'কমপক্ষে একটি course দিতে হবে।' });
      return;
    }
    void run(async () => {
      setMsg(null);
      try {
        const p = await createProgram({ name: pn, courses });
        setName('');
        setRows([newRow()]);
        setMsg({ kind: 'success', text: `Program তৈরি হয়েছে: ${p.name} (${p.courses.length}টি course)` });
        onCreated();
      } catch (err) {
        setMsg({ kind: 'error', text: errMsg(err) });
      }
    });
  };

  return (
    <section className="panel">
      <h2>Program ও course তৈরি</h2>
      <form onSubmit={submit}>
        <div className="field">
          <label htmlFor="program-name">Program-এর নাম</label>
          <input
            id="program-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={200}
            placeholder="যেমন: Web Development - Spring 2027 Batch"
          />
        </div>
        <div className="course-rows">
          {rows.map((r, i) => (
            <div className="form-row" key={r.rid}>
              <div className="field grow">
                <label htmlFor={`cn-${r.rid}`}>Course {i + 1}-এর নাম</label>
                <input id={`cn-${r.rid}`} value={r.name} maxLength={200} onChange={(e) => patch(r.rid, { name: e.target.value })} />
              </div>
              <div className="field fee">
                <label htmlFor={`cf-${r.rid}`}>Fee (টাকা)</label>
                <input
                  id={`cf-${r.rid}`}
                  value={r.fee}
                  inputMode="numeric"
                  onChange={(e) => patch(r.rid, { fee: e.target.value })}
                />
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={rows.length === 1}
                onClick={() => setRows((rs) => rs.filter((x) => x.rid !== r.rid))}
              >
                সরান
              </button>
            </div>
          ))}
        </div>
        <div className="actions">
          <button type="button" className="btn btn-ghost" onClick={() => setRows((rs) => [...rs, newRow()])}>
            + আরেকটি course
          </button>
          <button className="btn" type="submit" disabled={busy}>
            {busy ? 'তৈরি হচ্ছে...' : 'Program তৈরি করুন'}
          </button>
        </div>
      </form>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
    </section>
  );
}

function CourseFeeRow({ course, onSaved }: { course: Course; onSaved: () => void }) {
  const [fee, setFee] = useState(String(course.fee));
  const [msg, setMsg] = useState<Msg>(null);
  const { busy, run } = useGuard();
  const changed = fee.trim() !== String(course.fee);

  const save = () => {
    const v = parseWhole(fee);
    if (v === null) {
      setMsg({ kind: 'error', text: 'Fee পূর্ণ টাকার সংখ্যা হতে হবে।' });
      return;
    }
    void run(async () => {
      setMsg(null);
      try {
        await updateCourseFee(course.id, v);
        setMsg({ kind: 'success', text: 'Fee বদলানো হয়েছে।' });
        onSaved();
      } catch (err) {
        setMsg({ kind: 'error', text: errMsg(err) });
      }
    });
  };

  return (
    <tr>
      <td>{course.name}</td>
      <td className="num">{taka(course.fee)}</td>
      <td>
        <div className="inline-edit">
          <input
            aria-label={`${course.name}-এর নতুন fee`}
            value={fee}
            inputMode="numeric"
            onChange={(e) => {
              setFee(e.target.value);
              setMsg(null);
            }}
          />
          <button className="btn btn-sm" disabled={!changed || busy} onClick={save}>
            {busy ? '...' : 'Fee বদলান'}
          </button>
        </div>
        {msg && <div className={`inline-msg ${msg.kind}`}>{msg.text}</div>}
      </td>
    </tr>
  );
}

export default function SetupPage() {
  const programs = useLoad(() => listPrograms(), []);

  return (
    <div className="stack">
      <h1>Setup</h1>
      <BranchSection />
      <ProgramCreate onCreated={programs.reload} />
      <section className="panel">
        <h2>সব program আর বর্তমান fee</h2>
        <p className="hint">Fee বদলালে আগে ভর্তি হওয়া student-দের হিসাব বদলায় না, শুধু নতুন ভর্তিতে নতুন fee লাগে।</p>
        {programs.loading && !programs.data && <Spinner />}
        {programs.error && <Alert>{programs.error}</Alert>}
        {programs.data && programs.data.length === 0 && <p className="muted">এখনো কোনো program নেই।</p>}
        {programs.data?.map((p) => (
          <div className="sub-panel" key={p.id}>
            <h3>{p.name}</h3>
            <div className="table-wrap">
              <table className="t">
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>বর্তমান fee</th>
                    <th>নতুন fee</th>
                  </tr>
                </thead>
                <tbody>
                  {p.courses.map((c) => (
                    <CourseFeeRow key={c.id} course={c} onSaved={programs.reload} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
