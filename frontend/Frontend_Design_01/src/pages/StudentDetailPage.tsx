import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { errMsg } from '../api/client';
import { getStudent, reversePayment, takePayment } from '../api/endpoints';
import type { Branch, Payment, StudentDetail } from '../api/types';
import { Alert, Modal, Spinner, Stat } from '../components/ui';
import { useBranch } from '../context/BranchContext';
import { useGuard } from '../hooks/useGuard';
import { useLoad } from '../hooks/useLoad';
import { parseWhole, taka } from '../lib/format';
import { useIdemKey } from '../lib/idem';
import { dhakaNowInput, fmtDhaka, toApiTime } from '../lib/time';

function PaymentForm({
  student,
  branch,
  onDone,
}: {
  student: StudentDetail;
  branch: Branch | null;
  onDone: (text: string) => void;
}) {
  const [amount, setAmount] = useState('');
  const [at, setAt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useGuard();
  const idem = useIdemKey();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!branch) return setError('উপরের dropdown থেকে আপনার branch বেছে নিন।');
    const amt = parseWhole(amount);
    if (amt === null || amt < 1) return setError('টাকার অঙ্ক ১ বা তার বেশি পূর্ণ সংখ্যা হতে হবে।');
    if (at && at > dhakaNowInput()) return setError('টাকা নেওয়ার সময় ভবিষ্যতের হতে পারবে না।');

    const receivedAt = toApiTime(at);
    const key = idem.get(`${student.id}|${amt}|${branch.id}|${receivedAt ?? ''}`);

    void run(async () => {
      try {
        const p = await takePayment(
          student.id,
          { amount: amt, branchId: branch.id, ...(receivedAt ? { receivedAt } : {}) },
          key,
        );
        idem.reset();
        setAmount('');
        setAt('');
        onDone(`Receipt ${p.receiptNo}: ${taka(p.amount)} নেওয়া হয়েছে। বাকি due: ${taka(p.due)}।`);
      } catch (err) {
        // ব্যর্থ হলে key রেখে দেওয়া হয়, তাই একই অনুরোধ আবার চাপলে দ্বিতীয় payment হয় না
        setError(errMsg(err));
      }
    });
  };

  return (
    <section className="panel">
      <h2>টাকা নাও</h2>
      <p className="muted">
        Payment হবে এই branch-এর নামে: <strong>{branch ? `${branch.code} - ${branch.name}` : '—'}</strong>
      </p>
      <form onSubmit={submit}>
        <div className="form-row">
          <div className="field">
            <label htmlFor="pay-amount">অঙ্ক (টাকা)</label>
            <input id="pay-amount" value={amount} inputMode="numeric" onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="pay-at">টাকা নেওয়ার সময় (ঐচ্ছিক, ঢাকা সময়)</label>
            <input id="pay-at" type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} />
          </div>
          <button className="btn" type="submit" disabled={busy || !branch}>
            {busy ? 'অপেক্ষা করুন...' : 'টাকা নাও'}
          </button>
        </div>
        <div className="actions">
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            disabled={student.due <= 0}
            onClick={() => setAmount(String(student.due))}
          >
            পুরো due ({taka(student.due)}) বসান
          </button>
        </div>
        <p className="hint">সময় ফাঁকা রাখলে এখনকার সময় ধরা হবে।</p>
      </form>
      {error && <Alert>{error}</Alert>}
    </section>
  );
}

function ReverseModal({
  payment,
  onClose,
  onDone,
}: {
  payment: Payment;
  onClose: () => void;
  onDone: (text: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useGuard();
  const idem = useIdemKey();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const r = reason.trim();
    if (!r) return setError('Reverse-এর কারণ লিখতে হবে।');
    const key = idem.get(`${payment.id}|${r}`);
    void run(async () => {
      try {
        await reversePayment(payment.id, r, key);
        idem.reset();
        onDone(`Receipt ${payment.receiptNo} reverse করা হয়েছে।`);
      } catch (err) {
        setError(errMsg(err));
      }
    });
  };

  return (
    <Modal title={`Receipt ${payment.receiptNo} reverse করুন`} onClose={onClose} locked={busy}>
      <p className="muted">
        {taka(payment.amount)} · {fmtDhaka(payment.receivedAt)} · {payment.branchName}
      </p>
      <form onSubmit={submit}>
        <div className="field">
          <label htmlFor="rev-reason">কারণ</label>
          <textarea
            id="rev-reason"
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            autoFocus
          />
        </div>
        {error && <Alert>{error}</Alert>}
        <div className="actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            বাতিল
          </button>
          <button type="submit" className="btn btn-danger" disabled={busy}>
            {busy ? 'অপেক্ষা করুন...' : 'Reverse করুন'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function StudentDetailPage() {
  const { id = '' } = useParams();
  const { branch } = useBranch();
  const { data: s, error, loading, reload } = useLoad(() => getStudent(id), [id]);
  const [notice, setNotice] = useState<string | null>(null);
  const [target, setTarget] = useState<Payment | null>(null);

  if (loading && !s) return <Spinner />;
  if (!s) {
    return (
      <div className="stack">
        <Alert>{error ?? 'Student পাওয়া যায়নি।'}</Alert>
        <Link to="/students">← Student তালিকায় ফিরুন</Link>
      </div>
    );
  }

  const done = (text: string) => {
    setNotice(text);
    setTarget(null);
    reload();
  };

  return (
    <div className="stack">
      <Link to="/students">← Student তালিকা</Link>
      <h1>
        {s.name} <span className="muted">({s.mobile})</span>
      </h1>
      <p className="muted">
        {s.programName} · ভর্তির branch: {s.branchName} · ভর্তি: {fmtDhaka(s.createdAt)}
      </p>

      {error && <Alert>{error}</Alert>}
      {notice && <Alert kind="success">{notice}</Alert>}

      <div className="grid-stats">
        <Stat label="মোট fee" value={taka(s.totalFee)} />
        <Stat label={`Discount (${s.discountPercent}%)`} value={taka(s.discountAmount)} />
        <Stat label="মোট payable" value={taka(s.totalPayable)} />
        <Stat label="মোট জমা" value={taka(s.totalPaid)} />
        <Stat label="Due" value={taka(s.due)} accent />
      </div>

      <section className="panel">
        <h2>Course-wise হিসাব</h2>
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
          </table>
        </div>
      </section>

      <PaymentForm student={s} branch={branch} onDone={done} />

      <section className="panel">
        <h2>Payment ও reversal</h2>
        {s.payments.length === 0 ? (
          <p className="muted">এখনো কোনো payment নেই।</p>
        ) : (
          <div className="table-wrap">
            <table className="t">
              <thead>
                <tr>
                  <th>Receipt</th>
                  <th>Branch</th>
                  <th className="right">অঙ্ক</th>
                  <th>টাকা নেওয়ার সময়</th>
                  <th>অবস্থা</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {s.payments.map((p) => (
                  <tr key={p.id} className={p.isReversed ? 'row-off' : ''}>
                    <td className="num">{p.receiptNo}</td>
                    <td>{p.branchName}</td>
                    <td className="num right">{taka(p.amount)}</td>
                    <td className="num">{fmtDhaka(p.receivedAt)}</td>
                    <td>
                      {p.reversal ? (
                        <>
                          <span className="badge badge-off">Reverse হয়েছে</span>
                          <div className="muted small">
                            {fmtDhaka(p.reversal.reversedAt)} · {p.reversal.reason}
                          </div>
                        </>
                      ) : (
                        <span className="badge badge-ok">চালু</span>
                      )}
                    </td>
                    <td className="right">
                      <button className="btn btn-sm btn-danger" disabled={p.isReversed} onClick={() => setTarget(p)}>
                        Reverse
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="hint">সব সময় বাংলাদেশ সময়ে (UTC+6) দেখানো হয়েছে।</p>
      </section>

      {target && <ReverseModal payment={target} onClose={() => setTarget(null)} onDone={done} />}
    </div>
  );
}
