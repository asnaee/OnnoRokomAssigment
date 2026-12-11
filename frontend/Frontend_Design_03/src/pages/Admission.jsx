import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useBranch } from "../BranchContext";
import NeedBranch from "../components/NeedBranch";
import Notice from "../components/Notice";
import { money } from "../format";
import { parsePercent, previewDiscount } from "../money";

export default function Admission() {
  const { branch } = useBranch();
  const [programs, setPrograms] = useState([]);
  const [loadError, setLoadError] = useState("");

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [programId, setProgramId] = useState("");
  const [picked, setPicked] = useState([]);
  const [discount, setDiscount] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const lock = useRef(false);

  useEffect(() => {
    api.programs().then(setPrograms).catch((e) => setLoadError(e.message));
  }, []);

  const program = programs.find((p) => p.id === programId);
  const pct = parsePercent(discount);
  const chosen = program ? program.courses.filter((c) => picked.includes(c.id)) : [];
  const preview = pct.ok && chosen.length > 0 ? previewDiscount(chosen, pct.bp) : null;

  function togglePick(id) {
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  }

  async function submit(e) {
    e.preventDefault();
    if (lock.current) return;
    setError("");
    if (!branch) return setError("উপরের তালিকা থেকে branch বাছাই করুন।");
    if (!name.trim()) return setError("Student-এর নাম লিখুন।");
    if (!mobile.trim()) return setError("মোবাইল নম্বর লিখুন।");
    if (!programId) return setError("Program বাছাই করুন।");
    if (picked.length === 0) return setError("কমপক্ষে একটি course বাছাই করুন।");
    if (!pct.ok) return setError("Discount ০ থেকে ১০০ এর মধ্যে হতে হবে, দশমিকের পর সর্বোচ্চ ২ ঘর।");

    lock.current = true;
    setBusy(true);
    try {
      const data = await api.admit({
        name: name.trim(),
        mobile: mobile.trim(),
        branchId: branch.id,
        programId,
        courseIds: picked,
        discountPercent: pct.value,
      });
      setResult(data);
      setName("");
      setMobile("");
      setPicked([]);
      setDiscount("");
    } catch (err) {
      setError(err.message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <h1>নতুন ভর্তি</h1>
      <NeedBranch />

      <form className="card stack" onSubmit={submit}>
        <p className="hint">
          ভর্তি হবে: <strong>{branch ? `${branch.code} - ${branch.name}` : "-"}</strong> branch-এ
        </p>

        <div className="grid-2">
          <label className="field">
            <span>Student-এর নাম</span>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={150} autoComplete="off" />
          </label>
          <label className="field">
            <span>মোবাইল নম্বর</span>
            <input value={mobile} onChange={(e) => setMobile(e.target.value)} inputMode="tel" placeholder="01XXXXXXXXX" autoComplete="off" />
          </label>
        </div>

        <div className="grid-2">
          <label className="field">
            <span>Program</span>
            <select
              value={programId}
              onChange={(e) => {
                setProgramId(e.target.value);
                setPicked([]);
              }}
            >
              <option value="">-- Program বাছাই করুন --</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Discount (%)</span>
            <input value={discount} onChange={(e) => setDiscount(e.target.value)} inputMode="decimal" placeholder="যেমন 12.5 (না থাকলে ফাঁকা)" />
            {!pct.ok && <em className="field-error">০ থেকে ১০০, দশমিকের পর সর্বোচ্চ ২ ঘর।</em>}
          </label>
        </div>

        {loadError && <Notice kind="error">Program-এর তালিকা আনা যায়নি: {loadError}</Notice>}

        {program && (
          <fieldset className="course-pick">
            <legend>Course বাছাই করুন (একাধিক হতে পারে)</legend>
            {program.courses.map((c) => (
              <label key={c.id} className={`pick ${picked.includes(c.id) ? "on" : ""}`}>
                <input type="checkbox" checked={picked.includes(c.id)} onChange={() => togglePick(c.id)} />
                <span className="pick-name">{c.name}</span>
                <span className="pick-fee">{money(c.fee)}</span>
              </label>
            ))}
          </fieldset>
        )}

        {preview && (
          <div className="preview">
            <div className="preview-title">আনুমানিক হিসাব <span className="muted">(চূড়ান্ত হিসাব Save-এর পর সার্ভার দেখাবে)</span></div>
            <div className="mini-stats">
              <div><span>মোট fee</span><strong>{money(preview.totalFee)}</strong></div>
              <div><span>Discount</span><strong>{money(preview.totalDiscount)}</strong></div>
              <div><span>Payable</span><strong>{money(preview.totalPayable)}</strong></div>
            </div>
          </div>
        )}

        <Notice kind="error" onClose={() => setError("")}>{error}</Notice>

        <div>
          <button className="btn btn-primary btn-lg" type="submit" disabled={busy || !branch}>
            {busy ? "Save হচ্ছে..." : "ভর্তি Save করুন"}
          </button>
        </div>
      </form>

      {result && (
        <section className="card result-card">
          <div className="result-head">
            <div>
              <span className="badge badge-yellow">ভর্তি সম্পন্ন</span>
              <h2>{result.name}</h2>
              <p className="muted">{result.mobile} · {result.programName} · {result.branchName}</p>
            </div>
            <Link className="btn btn-ghost" to={`/students/${result.id}`}>Student details</Link>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Course</th>
                  <th className="num">Fee</th>
                  <th className="num">Discount</th>
                  <th className="num">Payable</th>
                </tr>
              </thead>
              <tbody>
                {result.courses.map((c) => (
                  <tr key={c.courseId}>
                    <td>{c.courseName}</td>
                    <td className="num">{money(c.fee)}</td>
                    <td className="num">{money(c.discount)}</td>
                    <td className="num">{money(c.payable)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>মোট ({result.discountPercent}% discount)</td>
                  <td className="num">{money(result.totalFee)}</td>
                  <td className="num">{money(result.discountAmount)}</td>
                  <td className="num">{money(result.totalPayable)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
