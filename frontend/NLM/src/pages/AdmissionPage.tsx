import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createStudent, listPrograms } from '../api/endpoints';
import type { StudentDetail } from '../api/types';
import { Alert } from '../components/Alert';
import { Badge } from '../components/Badge';
import { useBranch } from '../context/BranchContext';
import { useGuard } from '../hooks/useGuard';
import { useLoad } from '../hooks/useLoad';
import { taka } from '../lib/format';
import { errMsg } from '../api/client';

export function AdmissionPage() {
  const navigate = useNavigate();
  const { branch: activeBranch, branches } = useBranch();
  const { data: programs, loading: loadingPrograms, error: errorPrograms } = useLoad(
    () => listPrograms(),
    []
  );

  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [selectedProgramId, setSelectedProgramId] = useState('');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [discountPercent, setDiscountPercent] = useState('0');

  const [admissionError, setAdmissionError] = useState<string | null>(null);
  const [admissionResult, setAdmissionResult] = useState<StudentDetail | null>(null);

  const guardAdmission = useGuard();

  const effectiveBranchId = selectedBranchId || activeBranch?.id || '';
  const selectedProgram = programs?.find((p) => p.id === selectedProgramId);

  const handleProgramChange = (progId: string) => {
    setSelectedProgramId(progId);
    const prog = programs?.find((p) => p.id === progId);
    if (prog) {
      setSelectedCourseIds(prog.courses.map((c) => c.id));
    } else {
      setSelectedCourseIds([]);
    }
  };

  const handleCourseToggle = (courseId: string) => {
    if (selectedCourseIds.includes(courseId)) {
      setSelectedCourseIds(selectedCourseIds.filter((id) => id !== courseId));
    } else {
      setSelectedCourseIds([...selectedCourseIds, courseId]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAdmissionError(null);
    setAdmissionResult(null);

    if (!effectiveBranchId) {
      setAdmissionError('ভর্তির জন্য ব্রাঞ্চ বাছাই করুন।');
      return;
    }
    if (!name.trim()) {
      setAdmissionError('শিক্ষার্থীর নাম দেওয়া আবশ্যক।');
      return;
    }
    if (!mobile.trim()) {
      setAdmissionError('মোবাইল নম্বর দেওয়া আবশ্যক।');
      return;
    }
    if (!selectedProgramId) {
      setAdmissionError('প্রোগ্রাম বাছাই করা হয়নি।');
      return;
    }
    if (selectedCourseIds.length === 0) {
      setAdmissionError('কমপক্ষে একটি কোর্স বাছাই করতে হবে।');
      return;
    }

    const disc = parseFloat(discountPercent);
    if (isNaN(disc) || disc < 0 || disc > 100) {
      setAdmissionError('ডিসকাউন্ট ০% থেকে ১০০%-এর মধ্যে হতে হবে।');
      return;
    }

    guardAdmission.run(async () => {
      try {
        const student = await createStudent({
          name: name.trim(),
          mobile: mobile.trim(),
          branchId: effectiveBranchId,
          programId: selectedProgramId,
          courseIds: selectedCourseIds,
          discountPercent: disc,
        });

        setAdmissionResult(student);
        setName('');
        setMobile('');
        setDiscountPercent('0');
      } catch (err) {
        setAdmissionError(errMsg(err));
      }
    });
  };

  return (
    <div className="cat-page-container">
      <div className="cat-page-header">
        <h2>📝 নতুন শিক্ষার্থী ভর্তি ফরম</h2>
        <p className="cat-page-subtitle">শিক্ষার্থীর তথ্য, প্রোগ্রাম, কোর্স ও ডিসকাউন্ট দিয়ে ভর্তি নিশ্চিত করুন</p>
      </div>

      {admissionError && <Alert type="error">{admissionError}</Alert>}

      <div className="cat-grid-2">
        <div className="cat-card">
          <div className="cat-card-header">
            <h3>📋 ভর্তি তথ্য প্রদান</h3>
          </div>
          <div className="cat-card-body">
            <form onSubmit={handleSubmit} className="cat-form">
              <div className="cat-form-group">
                <label className="cat-label">ভর্তি ব্রাঞ্চ:</label>
                <select
                  className="cat-select"
                  value={effectiveBranchId}
                  onChange={(e) => setSelectedBranchId(e.target.value)}
                  disabled={guardAdmission.busy}
                >
                  <option value="">-- ব্রাঞ্চ বাছাই করুন --</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      [{b.code}] {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="cat-form-group">
                <label className="cat-label">শিক্ষার্থীর পুরো নাম:</label>
                <input
                  type="text"
                  className="cat-input"
                  placeholder="যেমন: মোঃ রহিম উদ্দিন"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={guardAdmission.busy}
                />
              </div>

              <div className="cat-form-group">
                <label className="cat-label">মোবাইল নম্বর:</label>
                <input
                  type="text"
                  className="cat-input"
                  placeholder="যেমন: 01711111111"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  disabled={guardAdmission.busy}
                />
                <span className="cat-hint">৭ থেকে ১৫ ডিজিট (যেমন: 01700000000)</span>
              </div>

              <div className="cat-form-group">
                <label className="cat-label">প্রোগ্রাম বাছাই করুন:</label>
                {loadingPrograms ? (
                  <p className="cat-loading-text">প্রোগ্রাম লোড হচ্ছে...</p>
                ) : errorPrograms ? (
                  <Alert type="error">{errorPrograms}</Alert>
                ) : !programs || programs.length === 0 ? (
                  <Alert type="warning">কোনো প্রোগ্রাম নেই! প্রথমে Setup পেজ থেকে প্রোগ্রাম তৈরি করুন।</Alert>
                ) : (
                  <select
                    className="cat-select"
                    value={selectedProgramId}
                    onChange={(e) => handleProgramChange(e.target.value)}
                    disabled={guardAdmission.busy}
                  >
                    <option value="">-- প্রোগ্রাম সিলেক্ট করুন --</option>
                    {programs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.courses.length}টি কোর্স)
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {selectedProgram && (
                <div className="cat-form-group">
                  <label className="cat-label">কোর্সসমূহ সিলেক্ট করুন:</label>
                  <div className="cat-checkbox-group">
                    {selectedProgram.courses.map((c) => {
                      const isChecked = selectedCourseIds.includes(c.id);
                      return (
                        <label key={c.id} className={`cat-checkbox-card ${isChecked ? 'checked' : ''}`}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleCourseToggle(c.id)}
                            disabled={guardAdmission.busy}
                          />
                          <span className="cat-checkbox-label">
                            {c.name} — <strong className="cat-text-yellow">{taka(c.fee)}</strong>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="cat-form-group">
                <label className="cat-label">ডিসকাউন্ট (%) (০ - ১০০):</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  className="cat-input"
                  placeholder="যেমন: 10 বা 12.5"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  disabled={guardAdmission.busy}
                />
                <span className="cat-hint">মোট ডিসকাউন্ট একবারের বেশি রাউন্ড হবে না এবং কোর্সে আনুপাতিক হারে ভাগ হবে</span>
              </div>

              <button
                type="submit"
                className="cat-btn cat-btn-primary cat-btn-lg cat-w-full"
                disabled={guardAdmission.busy}
              >
                {guardAdmission.busy ? 'ভর্তি প্রসেস হচ্ছে...' : '🎓 ভর্তি নিশ্চিত করুন'}
              </button>
            </form>
          </div>
        </div>

        <div>
          {admissionResult ? (
            <div className="cat-card cat-card-highlight">
              <div className="cat-card-header">
                <h3>🎉 ভর্তি সফল হয়েছে! (ভর্তি রশিদ)</h3>
              </div>
              <div className="cat-card-body">
                <div className="cat-summary-box">
                  <div className="cat-summary-item">
                    <span>শিক্ষার্থীর নাম:</span>
                    <strong>{admissionResult.name}</strong>
                  </div>
                  <div className="cat-summary-item">
                    <span>মোবাইল:</span>
                    <strong>{admissionResult.mobile}</strong>
                  </div>
                  <div className="cat-summary-item">
                    <span>ভর্তি ব্রাঞ্চ:</span>
                    <Badge type="yellow">{admissionResult.branchName}</Badge>
                  </div>
                  <div className="cat-summary-item">
                    <span>প্রোগ্রাম:</span>
                    <strong>{admissionResult.programName}</strong>
                  </div>
                </div>

                <div className="cat-divider" />

                <h4>কোর্সওয়াইজ ফি ও ডিসকাউন্ট ব্রেকডাউন</h4>
                <table className="cat-table cat-table-sm">
                  <thead>
                    <tr>
                      <th>কোর্স</th>
                      <th>মূল ফি</th>
                      <th>ছাড় (Share)</th>
                      <th>প্রদেয়</th>
                    </tr>
                  </thead>
                  <tbody>
                    {admissionResult.courses.map((c, i) => (
                      <tr key={i}>
                        <td>{c.courseName}</td>
                        <td>{taka(c.fee)}</td>
                        <td className="cat-text-muted">-{taka(c.discount)}</td>
                        <td><strong className="cat-text-yellow">{taka(c.payable)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th>মোট:</th>
                      <th>{taka(admissionResult.totalFee)}</th>
                      <th>-{taka(admissionResult.discountAmount)} ({admissionResult.discountPercent}%)</th>
                      <th><strong className="cat-text-yellow">{taka(admissionResult.totalPayable)}</strong></th>
                    </tr>
                  </tfoot>
                </table>

                <div className="cat-card-actions cat-mt-4">
                  <button
                    type="button"
                    className="cat-btn cat-btn-primary cat-w-full"
                    onClick={() => navigate(`/students/${admissionResult.id}`)}
                  >
                    💳 টাকা নিন (Student Details) →
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="cat-card cat-card-placeholder">
              <div className="cat-card-body cat-text-center">
                <span className="cat-big-icon">📝</span>
                <h4>ভর্তি স্লিপ দেখুন</h4>
                <p className="cat-text-muted">
                  বামদিকের ফর্মটি পূরণ করে ভর্তি নিশ্চিত করলে এখানে শিক্ষার্থী ও কোর্সের বিস্তারিত স্লিপ ও ডিসকাউন্ট হিসাব দেখা যাবে।
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
