import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api";
import { useBranch } from "../BranchContext";
import Notice from "../components/Notice";
import { money } from "../format";

function BranchCard({ branches, onCreated }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const lock = useRef(false);

  async function submit(e) {
    e.preventDefault();
    if (lock.current) return;
    const n = name.trim();
    if (!n) {
      setMsg({ kind: "error", text: "Branch-এর নাম লিখুন।" });
      return;
    }
    lock.current = true;
    setBusy(true);
    setMsg(null);
    try {
      const b = await api.createBranch(n);
      setName("");
      setMsg({ kind: "success", text: `Branch তৈরি হয়েছে: ${b.name} (কোড ${b.code})` });
      await onCreated();
    } catch (err) {
      setMsg({ kind: "error", text: err.message });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <h2>Branch তৈরি</h2>
      <form onSubmit={submit} className="row-form">
        <label className="field grow">
          <span>Branch-এর নাম</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="যেমন: ঢাকা প্রধান শাখা" maxLength={150} />
        </label>
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? "তৈরি হচ্ছে..." : "Branch তৈরি করুন"}
        </button>
      </form>
      <Notice kind={msg?.kind} onClose={() => setMsg(null)}>{msg?.text}</Notice>

      <div className="table-wrap spaced">
        <table>
          <thead>
            <tr>
              <th>কোড</th>
              <th>নাম</th>
            </tr>
          </thead>
          <tbody>
            {branches.length === 0 && (
              <tr><td colSpan={2} className="empty">এখনো কোনো branch নেই।</td></tr>
            )}
            {branches.map((b) => (
              <tr key={b.id}>
                <td><span className="badge badge-yellow">{b.code}</span></td>
                <td>{b.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">Branch-এর কোড নিজে থেকে বসে। এই কোড দিয়েই receipt নম্বর শুরু হয়।</p>
    </section>
  );
}

function NewProgramCard({ onCreated }) {
  const [name, setName] = useState("");
  const [rows, setRows] = useState([{ name: "", fee: "" }]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const lock = useRef(false);

  const setRow = (i, patch) => setRows((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  async function submit(e) {
    e.preventDefault();
    if (lock.current) return;
    const pn = name.trim();
    if (!pn) {
      setMsg({ kind: "error", text: "Program-এর নাম লিখুন।" });
      return;
    }
    const courses = [];
    for (let i = 0; i < rows.length; i++) {
      const cn = rows[i].name.trim();
      const feeText = String(rows[i].fee).trim();
      if (!cn) {
        setMsg({ kind: "error", text: `${i + 1} নম্বর course-এর নাম লিখুন।` });
        return;
      }
      if (!/^\d+$/.test(feeText)) {
        setMsg({ kind: "error", text: `"${cn}" course-এর fee পূর্ণ টাকায় লিখুন (০ বা তার বেশি)।` });
        return;
      }
      courses.push({ name: cn, fee: Number(feeText) });
    }
    lock.current = true;
    setBusy(true);
    setMsg(null);
    try {
      const p = await api.createProgram({ name: pn, courses });
      setName("");
      setRows([{ name: "", fee: "" }]);
      setMsg({ kind: "success", text: `Program তৈরি হয়েছে: ${p.name} (${p.courses.length}টি course)` });
      await onCreated();
    } catch (err) {
      setMsg({ kind: "error", text: err.message });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <h2>Course সহ Program তৈরি</h2>
      <form onSubmit={submit} className="stack">
        <label className="field">
          <span>Program-এর নাম</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="যেমন: Web Development - Spring 2027 Batch" maxLength={200} />
        </label>

        <div className="stack tight">
          <span className="label-strong">Course ও fee (টাকায়)</span>
          {rows.map((r, i) => (
            <div className="course-row" key={i}>
              <input
                aria-label={`Course ${i + 1} নাম`}
                value={r.name}
                onChange={(e) => setRow(i, { name: e.target.value })}
                placeholder="Course-এর নাম (যেমন Frontend)"
                maxLength={200}
              />
              <input
                aria-label={`Course ${i + 1} fee`}
                value={r.fee}
                onChange={(e) => setRow(i, { fee: e.target.value })}
                placeholder="Fee"
                inputMode="numeric"
              />
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setRows((rs) => rs.filter((_, idx) => idx !== i))}
                disabled={rows.length === 1}
                aria-label={`Course ${i + 1} বাদ দিন`}
              >
                বাদ
              </button>
            </div>
          ))}
          <div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRows((rs) => [...rs, { name: "", fee: "" }])}>
              + আরেকটা course
            </button>
          </div>
        </div>

        <div>
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? "তৈরি হচ্ছে..." : "Program তৈরি করুন"}
          </button>
        </div>
      </form>
      <Notice kind={msg?.kind} onClose={() => setMsg(null)}>{msg?.text}</Notice>
    </section>
  );
}

function CourseFeeRow({ course, onSaved }) {
  const [value, setValue] = useState(String(course.fee));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const lock = useRef(false);
  const dirty = value.trim() !== String(course.fee);

  async function save() {
    if (lock.current) return;
    const t = value.trim();
    if (!/^\d+$/.test(t)) {
      setMsg({ kind: "error", text: "Fee পূর্ণ টাকায় লিখুন (০ বা তার বেশি)।" });
      return;
    }
    lock.current = true;
    setBusy(true);
    setMsg(null);
    try {
      await api.updateFee(course.id, Number(t));
      await onSaved();
    } catch (err) {
      setMsg({ kind: "error", text: err.message });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <tr>
      <td>{course.name}</td>
      <td className="num">{money(course.fee)}</td>
      <td>
        <div className="inline-edit">
          <input
            aria-label={`${course.name} নতুন fee`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            inputMode="numeric"
          />
          <button type="button" className="btn btn-sm btn-primary" onClick={save} disabled={!dirty || busy}>
            {busy ? "..." : "সেভ"}
          </button>
        </div>
        {msg && <div className="field-error">{msg.text}</div>}
      </td>
    </tr>
  );
}

export default function Setup() {
  const { branches, reload: reloadBranches } = useBranch();
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPrograms = useCallback(async () => {
    setError("");
    try {
      setPrograms(await api.programs());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPrograms();
  }, [loadPrograms]);

  return (
    <div className="page">
      <h1>Setup (Admin)</h1>
      <BranchCard branches={branches} onCreated={reloadBranches} />
      <NewProgramCard onCreated={loadPrograms} />

      <section className="card">
        <h2>Program ও course-এর fee</h2>
        <p className="hint">
          Fee বদলালে যারা আগে ভর্তি হয়েছে তাদের fee, discount, payable বা due বদলায় না। শুধু নতুন ভর্তিতে নতুন fee লাগে।
        </p>
        <Notice kind="error">{error}</Notice>
        {loading && <p className="muted">লোড হচ্ছে...</p>}
        {!loading && !error && programs.length === 0 && <p className="muted">এখনো কোনো program নেই।</p>}
        {programs.map((p) => (
          <div className="program-block" key={p.id}>
            <h3>{p.name}</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Course</th>
                    <th className="num">বর্তমান fee</th>
                    <th>Fee বদল</th>
                  </tr>
                </thead>
                <tbody>
                  {p.courses.map((c) => (
                    <CourseFeeRow key={`${c.id}-${c.fee}`} course={c} onSaved={loadPrograms} />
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
