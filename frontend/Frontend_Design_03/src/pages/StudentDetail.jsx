import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { useBranch } from "../BranchContext";
import Modal from "../components/Modal";
import NeedBranch from "../components/NeedBranch";
import Notice from "../components/Notice";
import { dhakaDate, dhakaDateTime, dhakaNowLocalInput, money } from "../format";
import { keyFor, resetKey } from "../util";

export default function StudentDetail() {
  const { id } = useParams();
  const { branch } = useBranch();

  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // টাকা নেওয়া
  const [amount, setAmount] = useState("");
  const [paidAt, setPaidAt] = useState("");
  const [payBusy, setPayBusy] = useState(false);
  const [payMsg, setPayMsg] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const payLock = useRef(false);
  const payKey = useRef({ sig: "", key: "" });

  // Reverse
  const [revTarget, setRevTarget] = useState(null);
  const [reason, setReason] = useState("");
  const [revBusy, setRevBusy] = useState(false);
  const [revMsg, setRevMsg] = useState(null);
  const [pageMsg, setPageMsg] = useState(null);
  const revLock = useRef(false);
  const revKey = useRef({ sig: "", key: "" });

  const load = useCallback(async () => {
    try {
      setStudent(await api.student(id));
      setLoadError("");
    } catch (e) {
      setLoadError(e.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    setReceipt(null);
    load();
  }, [load]);

  async function submitPay(e) {
    e.preventDefault();
    if (payLock.current) return;
    setPayMsg(null);
    if (!branch) return setPayMsg({ kind: "error", text: "উপরের তালিকা থেকে আপনার branch বাছাই করুন।" });
    const t = amount.trim();
    if (!/^[1-9]\d*$/.test(t)) {
      return setPayMsg({ kind: "error", text: "টাকার অঙ্ক ১ বা তার বেশি পূর্ণ সংখ্যা হতে হবে।" });
    }
    if (paidAt && paidAt > dhakaNowLocalInput()) {
      return setPayMsg({ kind: "error", text: "টাকা নেওয়ার সময় ভবিষ্যতের হতে পারবে না।" });
    }

    const amt = Number(t);
    const body = { amount: amt, branchId: branch.id };
    if (paidAt) body.receivedAt = paidAt; // offset ছাড়া = বাংলাদেশ সময়
    const key = keyFor(payKey, `${amt}|${branch.id}|${paidAt}`);

    payLock.current = true;
    setPayBusy(true);
    try {
      const r = await api.pay(id, body, key);
      resetKey(payKey);
      setReceipt(r);
      setAmount("");
      setPaidAt("");
      setPayMsg({ kind: "success", text: `টাকা নেওয়া হয়েছে। রসিদ নম্বর ${r.receiptNo}` });
      await load();
    } catch (err) {
      // সার্ভার উত্তর দিয়ে থাকলে key বদলে নিই; নেটওয়ার্ক/5xx হলে একই key রাখি, যাতে আবার চাপলে দুবার না হয়
      if (err.status > 0 && err.status < 500) resetKey(payKey);
      setPayMsg({ kind: "error", text: err.message });
    } finally {
      payLock.current = false;
      setPayBusy(false);
    }
  }

  function openReverse(p) {
    setRevTarget(p);
    setReason("");
    setRevMsg(null);
  }

  async function submitReverse(e) {
    e.preventDefault();
    if (revLock.current || !revTarget) return;
    const r = reason.trim();
    if (!r) return setRevMsg({ kind: "error", text: "Reverse করার কারণ লিখতে হবে।" });
    if (r.length > 500) return setRevMsg({ kind: "error", text: "কারণ সর্বোচ্চ ৫০০ অক্ষরের হতে পারবে।" });

    const key = keyFor(revKey, `${revTarget.id}|${r}`);
    revLock.current = true;
    setRevBusy(true);
    setRevMsg(null);
    try {
      await api.reverse(revTarget.id, { reason: r }, key);
      resetKey(revKey);
      setPageMsg({ kind: "success", text: `রসিদ ${revTarget.receiptNo} reverse করা হয়েছে।` });
      setRevTarget(null);
      await load();
    } catch (err) {
      if (err.status > 0 && err.status < 500) resetKey(revKey);
      setRevMsg({ kind: "error", text: err.message });
      if (err.status === 409) await load(); // আগেই reverse হয়ে থাকলে তালিকা হালনাগাদ
    } finally {
      revLock.current = false;
      setRevBusy(false);
    }
  }

  if (loading) return <div className="page"><p className="muted">লোড হচ্ছে...</p></div>;
  if (loadError || !student) {
    return (
      <div className="page">
        <Notice kind="error">{loadError || "Student পাওয়া যায়নি।"}</Notice>
        <Link className="btn btn-ghost" to="/students">Student তালিকায় ফিরুন</Link>
      </div>
    );
  }

  const s = student;
  const canPay = s.due > 0;

  return (
    <div className="page">
      <div className="crumbs"><Link to="/students">Student তালিকা</Link> / {s.name}</div>
      <NeedBranch />

      <section className="card">
        <div className="result-head">
          <div>
            <h1>{s.name}</h1>
            <p className="muted">{s.mobile} · {s.programName} · ভর্তি: {s.branchName} · {dhakaDate(s.createdAt)}</p>
          </div>
        </div>
        <div className="stats">
          <div className="stat"><span>মোট payable</span><strong>{money(s.totalPayable)}</strong></div>
          <div className="stat"><span>মোট জমা</span><strong>{money(s.totalPaid)}</strong></div>
          <div className={`stat ${s.due > 0 ? "stat-hot" : ""}`}><span>Due</span><strong>{money(s.due)}</strong></div>
        </div>
      </section>

      <section className="card">
        <h2>Course-wise হিসাব</h2>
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
              {s.courses.map((c) => (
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
                <td>মোট ({s.discountPercent}% discount)</td>
                <td className="num">{money(s.totalFee)}</td>
                <td className="num">{money(s.discountAmount)}</td>
                <td className="num">{money(s.totalPayable)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>টাকা নাও</h2>
        <p className="hint">
          টাকা নেওয়া হবে <strong>{branch ? `${branch.code} - ${branch.name}` : "-"}</strong> branch-এর নামে।
        </p>
        {canPay ? (
          <form onSubmit={submitPay} className="stack">
            <div className="grid-2">
              <label className="field">
                <span>টাকার অঙ্ক (সর্বোচ্চ {money(s.due)})</span>
                <div className="with-btn">
                  <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="numeric" placeholder="যেমন 1500" autoComplete="off" />
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAmount(String(s.due))}>পুরো due</button>
                </div>
              </label>
              <label className="field">
                <span>টাকা নেওয়ার সময় (ঐচ্ছিক, বাংলাদেশ সময়ে)</span>
                <input type="datetime-local" value={paidAt} max={dhakaNowLocalInput()} onChange={(e) => setPaidAt(e.target.value)} />
              </label>
            </div>
            <div>
              <button className="btn btn-primary btn-lg" type="submit" disabled={payBusy || !branch}>
                {payBusy ? "অপেক্ষা করুন..." : "টাকা নাও"}
              </button>
            </div>
          </form>
        ) : (
          <p className="muted">এই student-এর কোনো বকেয়া নেই।</p>
        )}
        <Notice kind={payMsg?.kind} onClose={() => setPayMsg(null)}>{payMsg?.text}</Notice>

        {receipt && (
          <div className="receipt">
            <div className="receipt-top">
              <span className="muted">রসিদ নম্বর</span>
              <strong className="receipt-no">{receipt.receiptNo}</strong>
            </div>
            <div className="mini-stats">
              <div><span>টাকা</span><strong>{money(receipt.amount)}</strong></div>
              <div><span>Branch</span><strong>{receipt.branchName}</strong></div>
              <div><span>সময়</span><strong>{dhakaDateTime(receipt.receivedAt)}</strong></div>
              <div><span>এখন due</span><strong>{money(receipt.due)}</strong></div>
            </div>
          </div>
        )}
      </section>

      <section className="card">
        <h2>Payment ও reversal</h2>
        <Notice kind={pageMsg?.kind} onClose={() => setPageMsg(null)}>{pageMsg?.text}</Notice>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>রসিদ</th>
                <th>Branch</th>
                <th className="num">টাকা</th>
                <th>টাকা নেওয়ার সময়</th>
                <th>অবস্থা</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {s.payments.length === 0 && <tr><td colSpan={6} className="empty">এখনো কোনো payment নেই।</td></tr>}
              {s.payments.map((p) => (
                <tr key={p.id} className={p.isReversed ? "row-reversed" : ""}>
                  <td className="mono">{p.receiptNo}</td>
                  <td>{p.branchName}</td>
                  <td className="num">{money(p.amount)}</td>
                  <td>{dhakaDateTime(p.receivedAt)}</td>
                  <td>
                    {p.isReversed && p.reversal ? (
                      <div>
                        <span className="badge badge-danger">Reverse হয়েছে</span>
                        <div className="small muted">{dhakaDateTime(p.reversal.reversedAt)} · কারণ: {p.reversal.reason}</div>
                      </div>
                    ) : (
                      <span className="badge badge-yellow">সক্রিয়</span>
                    )}
                  </td>
                  <td className="num">
                    {!p.isReversed && (
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => openReverse(p)}>Reverse</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="hint">Payment মোছা বা বদলানো যায় না, ভুল হলে Reverse করতে হয়। Reverse হলেও রসিদ নম্বর আর কেউ পায় না।</p>
      </section>

      {revTarget && (
        <Modal title="Payment Reverse করুন" onClose={() => (revBusy ? null : setRevTarget(null))}>
          <form onSubmit={submitReverse} className="stack">
            <p>
              রসিদ <strong className="mono">{revTarget.receiptNo}</strong> · {money(revTarget.amount)} · {dhakaDateTime(revTarget.receivedAt)}
            </p>
            <label className="field">
              <span>Reverse করার কারণ (বাধ্যতামূলক)</span>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={500}
                placeholder="যেমন: ভুল student-এর নামে নেওয়া হয়েছিল"
                autoFocus
              />
            </label>
            <Notice kind={revMsg?.kind}>{revMsg?.text}</Notice>
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={() => setRevTarget(null)} disabled={revBusy}>বাদ দিন</button>
              <button type="submit" className="btn btn-danger-solid" disabled={revBusy}>
                {revBusy ? "অপেক্ষা করুন..." : "Reverse নিশ্চিত করুন"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
