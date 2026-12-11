import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { createPayment, getStudentDetail, reversePayment } from '../api/endpoints';
import type { Payment } from '../api/types';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';
import { useBranch } from '../context/BranchContext';
import { useGuard } from '../hooks/useGuard';
import { useLoad } from '../hooks/useLoad';
import { taka, parseWhole } from '../lib/format';
import { useIdemKey } from '../lib/idem';
import { dhakaNowInput, fmtDhaka, toApiTime } from '../lib/time';
import { errMsg } from '../api/client';

export function StudentDetailPage() {
  const { id: studentId } = useParams<{ id: string }>();
  const { branch: activeBranch, branches } = useBranch();
  const idem = useIdemKey();

  const { data: student, loading, error, reload } = useLoad(
    () => getStudentDetail(studentId!),
    [studentId]
  );

  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentBranchId, setPaymentBranchId] = useState('');
  const [receivedAtInput, setReceivedAtInput] = useState('');
  const [paymentSuccess, setPaymentSuccess] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const [reversalTarget, setReversalTarget] = useState<Payment | null>(null);
  const [reversalReason, setReversalReason] = useState('');
  const [reversalSuccess, setReversalSuccess] = useState<string | null>(null);
  const [reversalError, setReversalError] = useState<string | null>(null);

  const guardPayment = useGuard();
  const guardReversal = useGuard();

  const effectivePaymentBranchId = paymentBranchId || activeBranch?.id || '';

  const handleCollectPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentSuccess(null);
    setPaymentError(null);

    if (!studentId || !student) return;

    if (!effectivePaymentBranchId) {
      setPaymentError('টাকা সংগ্রহের ব্রাঞ্চ বাছাই করুন।');
      return;
    }

    const amtNum = parseWhole(paymentAmount);
    if (amtNum === null || amtNum <= 0) {
      setPaymentError('টাকার পরিমাণ অবশ্যই ১ বা তার বেশি পূর্ণ সংখ্যা হতে হবে।');
      return;
    }

    if (amtNum > student.due) {
      setPaymentError(`বকেয়া (due) ${taka(student.due)} টাকা। এর বেশি (${taka(amtNum)}) টাকা নেওয়া যাবে না।`);
      return;
    }

    const sig = `pay-${studentId}-${amtNum}-${effectivePaymentBranchId}-${receivedAtInput}`;
    const key = idem.get(sig);

    guardPayment.run(async () => {
      try {
        const res = await createPayment(
          studentId,
          {
            amount: amtNum,
            branchId: effectivePaymentBranchId,
            receivedAt: toApiTime(receivedAtInput),
          },
          key
        );

        idem.reset();
        setPaymentSuccess(`টাকা জমা সফল! রসিদ নম্বর: ${res.receiptNo} (জমা: ${taka(res.amount)})`);
        setPaymentAmount('');
        setReceivedAtInput('');
        reload();
      } catch (err) {
        setPaymentError(errMsg(err));
      }
    });
  };

  const handleOpenReversalModal = (payment: Payment) => {
    setReversalTarget(payment);
    setReversalReason('');
    setReversalError(null);
  };

  const handleConfirmReversal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reversalTarget) return;

    setReversalSuccess(null);
    setReversalError(null);

    if (!reversalReason.trim()) {
      setReversalError('রিভার্সালের কারণ উল্লেখ করা বাধ্যতামূলক।');
      return;
    }

    const sig = `rev-${reversalTarget.id}-${reversalReason.trim()}`;
    const key = idem.get(sig);

    guardReversal.run(async () => {
      try {
        const res = await reversePayment(reversalTarget.id, reversalReason.trim(), key);
        idem.reset();
        setReversalSuccess(`রসিদ ${res.receiptNo} সফলভাবে রিভার্সড (বাতিল) করা হয়েছে।`);
        setReversalTarget(null);
        setReversalReason('');
        reload();
      } catch (err) {
        setReversalError(errMsg(err));
      }
    });
  };

  if (loading) {
    return (
      <div className="cat-page-container">
        <p className="cat-loading-text">শিক্ষার্থীর বিস্তারিত হিসাব লোড হচ্ছে...</p>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="cat-page-container">
        <Alert type="error">{error || 'শিক্ষার্থী পাওয়া যায়নি।'}</Alert>
        <Link to="/students" className="cat-btn cat-btn-secondary cat-mt-4">
          ← তালিকা পেজে ফিরে যান
        </Link>
      </div>
    );
  }

  return (
    <div className="cat-page-container">
      <div className="cat-page-header cat-flex-between">
        <div>
          <h2>💳 {student.name} — আর্থিক লেজার ও হিস্ট্রি</h2>
          <p className="cat-page-subtitle">
            📱 {student.mobile} | 🏬 {student.branchName} | 📚 {student.programName}
          </p>
        </div>
        <Link to="/students" className="cat-btn cat-btn-secondary">
          ← সকল শিক্ষার্থী
        </Link>
      </div>

      {paymentSuccess && <Alert type="success" onClose={() => setPaymentSuccess(null)}>{paymentSuccess}</Alert>}
      {reversalSuccess && <Alert type="success" onClose={() => setReversalSuccess(null)}>{reversalSuccess}</Alert>}

      <div className="cat-kpi-grid">
        <div className="cat-kpi-card">
          <span className="cat-kpi-title">মোট কোর্স ফি</span>
          <span className="cat-kpi-value">{taka(student.totalFee)}</span>
        </div>
        <div className="cat-kpi-card">
          <span className="cat-kpi-title">মোট ছাড় ({student.discountPercent}%)</span>
          <span className="cat-kpi-value cat-text-muted">-{taka(student.discountAmount)}</span>
        </div>
        <div className="cat-kpi-card">
          <span className="cat-kpi-title">মোট প্রদেয় (Payable)</span>
          <span className="cat-kpi-value cat-text-yellow">{taka(student.totalPayable)}</span>
        </div>
        <div className="cat-kpi-card">
          <span className="cat-kpi-title">মোট জমা (Paid)</span>
          <span className="cat-kpi-value cat-text-green">{taka(student.totalPaid)}</span>
        </div>
        <div className="cat-kpi-card cat-kpi-card-highlight">
          <span className="cat-kpi-title">বকেয়া (Due Balance)</span>
          <span className="cat-kpi-value cat-text-red">
            {student.due > 0 ? taka(student.due) : 'পরিশোধিত ✅'}
          </span>
        </div>
      </div>

      <div className="cat-grid-2 cat-mt-4">
        <div className="cat-card">
          <div className="cat-card-header">
            <h3>💵 টাকা নিন ("টাকা নাও" ফরম)</h3>
          </div>
          <div className="cat-card-body">
            {paymentError && <Alert type="error">{paymentError}</Alert>}

            {student.due <= 0 ? (
              <div className="cat-empty-box">
                <span className="cat-big-icon">✅</span>
                <h4>কোনো বকেয়া (Due) নেই</h4>
                <p className="cat-text-muted">এই শিক্ষার্থীর সকল ফি পরিশোধিত হয়েছে। আর টাকা নেওয়া সম্ভব নয়।</p>
              </div>
            ) : (
              <form onSubmit={handleCollectPayment} className="cat-form">
                <div className="cat-form-group">
                  <label className="cat-label">জমা সংগ্রহের ব্রাঞ্চ:</label>
                  <select
                    className="cat-select"
                    value={effectivePaymentBranchId}
                    onChange={(e) => setPaymentBranchId(e.target.value)}
                    disabled={guardPayment.busy}
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        [{b.code}] {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="cat-form-group">
                  <label className="cat-label">জমা টাকার পরিমাণ (বকেয়া: {taka(student.due)}):</label>
                  <input
                    type="number"
                    className="cat-input cat-input-lg"
                    placeholder={`সর্বোচ্চ ${student.due}`}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    disabled={guardPayment.busy}
                  />
                </div>

                <div className="cat-form-group">
                  <label className="cat-label">টাকা নেওয়ার সময় (ঐচ্ছিক - ঢাকা সময়):</label>
                  <input
                    type="datetime-local"
                    className="cat-input"
                    value={receivedAtInput}
                    onChange={(e) => setReceivedAtInput(e.target.value)}
                    disabled={guardPayment.busy}
                  />
                  <div className="cat-flex-gap cat-mt-1">
                    <span className="cat-hint">ফাঁকা রাখলে বর্তমান সময় ধরা হবে (ভবিষ্যতের সময় গ্রহণযোগ্য নয়)</span>
                    <button
                      type="button"
                      className="cat-btn cat-btn-text cat-btn-xs"
                      onClick={() => setReceivedAtInput(dhakaNowInput())}
                    >
                      ⏱️ বর্তমান সময় দিন
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="cat-btn cat-btn-primary cat-btn-lg cat-w-full"
                  disabled={guardPayment.busy}
                >
                  {guardPayment.busy ? 'টাকা প্রসেস হচ্ছে...' : `💰 ${paymentAmount ? taka(Number(paymentAmount)) : ''} টাকা জমা নিন`}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="cat-card">
          <div className="cat-card-header">
            <h3>📑 ভর্তিকালীন কোর্স ফি স্ন্যাপশট</h3>
          </div>
          <div className="cat-card-body">
            <p className="cat-hint cat-mb-2">
              📌 ভর্তির সময় সংগৃহীত ফি স্ন্যাপশট (পরবর্তীতে মেইন কোর্সের ফি পরিবর্তন হলেও এটি অপরিবর্তিত থাকে)
            </p>
            <table className="cat-table">
              <thead>
                <tr>
                  <th>কোর্স</th>
                  <th>স্ন্যাপশট ফি</th>
                  <th>ছাড় (Share)</th>
                  <th>প্রদেয়</th>
                </tr>
              </thead>
              <tbody>
                {student.courses.map((c, i) => (
                  <tr key={i}>
                    <td><strong>{c.courseName}</strong></td>
                    <td>{taka(c.fee)}</td>
                    <td className="cat-text-muted">-{taka(c.discount)}</td>
                    <td><strong className="cat-text-yellow">{taka(c.payable)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="cat-card cat-mt-4">
        <div className="cat-card-header">
          <h3>🧾 পেমেন্ট ও রসিদ হিস্ট্রি</h3>
        </div>
        <div className="cat-card-body">
          {student.payments.length === 0 ? (
            <p className="cat-empty-text">এখনো কোনো পেমেন্ট জমা নেওয়া হয়নি।</p>
          ) : (
            <div className="cat-table-wrapper">
              <table className="cat-table">
                <thead>
                  <tr>
                    <th>রসিদ নম্বর</th>
                    <th>সংগ্রহকারী ব্রাঞ্চ</th>
                    <th>পরিমাণ</th>
                    <th>গ্রণের সময় (ঢাকা)</th>
                    <th>স্ট্যাটাস</th>
                    <th>অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody>
                  {student.payments.map((p) => (
                    <tr key={p.id} className={p.isReversed ? 'cat-row-muted' : ''}>
                      <td><span className="cat-code-badge">{p.receiptNo}</span></td>
                      <td>{p.branchName}</td>
                      <td>
                        <strong className={p.isReversed ? 'cat-strike' : 'cat-text-green'}>
                          {taka(p.amount)}
                        </strong>
                      </td>
                      <td>{fmtDhaka(p.receivedAt)}</td>
                      <td>
                        {p.isReversed ? (
                          <div>
                            <Badge type="red">রিভার্সড (বাতিল)</Badge>
                            <div className="cat-text-xs cat-text-muted cat-mt-1">
                              কারণ: {p.reversal?.reason} ({fmtDhaka(p.reversal?.reversedAt || '')})
                            </div>
                          </div>
                        ) : (
                          <Badge type="green">বৈধ (Active)</Badge>
                        )}
                      </td>
                      <td>
                        {!p.isReversed ? (
                          <button
                            type="button"
                            className="cat-btn cat-btn-danger-outline cat-btn-xs"
                            onClick={() => handleOpenReversalModal(p)}
                          >
                            🔄 Reverse (বাতিল)
                          </button>
                        ) : (
                          <span className="cat-text-muted cat-text-xs">ইতিপূর্বে রিভার্সড</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal
        title={`পেমেন্ট রিভার্স নিশ্চিতকরণ (রসিদ: ${reversalTarget?.receiptNo ?? ''})`}
        isOpen={!!reversalTarget}
        onClose={() => setReversalTarget(null)}
      >
        {reversalError && <Alert type="error">{reversalError}</Alert>}
        <form onSubmit={handleConfirmReversal} className="cat-form">
          <p className="cat-hint cat-mb-2">
            ⚠️ দ্রষ্টব্য: পেমেন্ট স্থায়ীভাবে বাতিল (Reverse) হবে এবং জমা টাকা শিক্ষার্থীর বকেয়া (Due)-তে ফেরত যোগ হবে। রসিদ নম্বর পুনরায় ব্যবহার করা যাবে না।
          </p>

          <div className="cat-form-group">
            <label className="cat-label">বাতিলকৃত টাকার পরিমাণ:</label>
            <input
              type="text"
              className="cat-input"
              value={reversalTarget ? taka(reversalTarget.amount) : ''}
              disabled
            />
          </div>

          <div className="cat-form-group">
            <label className="cat-label">রিভার্সালের কারণ (বাধ্যতামূলক):</label>
            <textarea
              className="cat-textarea"
              placeholder="যেমন: ভুল শিক্ষার্থীর একাউন্টে জমা হয়েছিল / ক্যাশিয়ারের ভুল..."
              value={reversalReason}
              onChange={(e) => setReversalReason(e.target.value)}
              disabled={guardReversal.busy}
              autoFocus
              rows={3}
            />
          </div>

          <div className="cat-modal-actions">
            <button
              type="button"
              className="cat-btn cat-btn-secondary"
              onClick={() => setReversalTarget(null)}
              disabled={guardReversal.busy}
            >
              বাতিল করুন
            </button>
            <button
              type="submit"
              className="cat-btn cat-btn-danger"
              disabled={guardReversal.busy}
            >
              {guardReversal.busy ? 'রিভার্স হচ্ছে...' : '🔥 নিশ্চিতভাবে রিভার্স করুন'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
