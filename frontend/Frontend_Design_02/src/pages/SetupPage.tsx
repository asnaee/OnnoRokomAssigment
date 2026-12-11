import { useState } from 'react';
import { createBranch, createProgram, updateCourseFee } from '../api/endpoints';
import { Alert } from '../components/Alert';
import { Modal } from '../components/Modal';
import { useBranch } from '../context/BranchContext';
import { useGuard } from '../hooks/useGuard';
import { useLoad } from '../hooks/useLoad';
import { listPrograms } from '../api/endpoints';
import { taka, parseWhole } from '../lib/format';
import { fmtDhaka } from '../lib/time';
import { errMsg } from '../api/client';

export function SetupPage() {
  const { branches, reload: reloadBranches } = useBranch();
  const { data: programs, reload: reloadPrograms, loading: loadingPrograms, error: errorPrograms } = useLoad(
    () => listPrograms(),
    []
  );

  const [branchName, setBranchName] = useState('');
  const [branchSuccess, setBranchSuccess] = useState<string | null>(null);
  const [branchError, setBranchError] = useState<string | null>(null);

  const [programName, setProgramName] = useState('');
  const [courses, setCourses] = useState<{ name: string; fee: string }[]>([
    { name: 'Frontend React', fee: '5000' },
    { name: 'Backend .NET', fee: '7000' },
  ]);
  const [programSuccess, setProgramSuccess] = useState<string | null>(null);
  const [programError, setProgramError] = useState<string | null>(null);

  const [editCourse, setEditCourse] = useState<{ id: string; name: string; fee: number } | null>(null);
  const [newFee, setNewFee] = useState('');
  const [feeSuccess, setFeeSuccess] = useState<string | null>(null);
  const [feeError, setFeeError] = useState<string | null>(null);

  const guardBranch = useGuard();
  const guardProgram = useGuard();
  const guardFee = useGuard();

  const handleCreateBranch = (e: React.FormEvent) => {
    e.preventDefault();
    setBranchSuccess(null);
    setBranchError(null);

    if (!branchName.trim()) {
      setBranchError('ব্রাঞ্চের নাম দেওয়া আবশ্যক।');
      return;
    }

    guardBranch.run(async () => {
      try {
        const b = await createBranch(branchName.trim());
        setBranchSuccess(`ব্রাঞ্চ "${b.name}" সফলভাবে তৈরি হয়েছে! (কোড: ${b.code})`);
        setBranchName('');
        reloadBranches();
      } catch (err) {
        setBranchError(errMsg(err));
      }
    });
  };

  const handleAddCourseRow = () => {
    setCourses([...courses, { name: '', fee: '0' }]);
  };

  const handleRemoveCourseRow = (index: number) => {
    if (courses.length <= 1) return;
    setCourses(courses.filter((_, i) => i !== index));
  };

  const handleCourseChange = (index: number, field: 'name' | 'fee', value: string) => {
    const updated = [...courses];
    updated[index][field] = value;
    setCourses(updated);
  };

  const handleCreateProgram = (e: React.FormEvent) => {
    e.preventDefault();
    setProgramSuccess(null);
    setProgramError(null);

    if (!programName.trim()) {
      setProgramError('প্রোগ্রামের নাম দেওয়া আবশ্যক।');
      return;
    }

    const validCourses: { name: string; fee: number }[] = [];
    for (let i = 0; i < courses.length; i++) {
      const c = courses[i];
      if (!c.name.trim()) {
        setProgramError(`কোর্স নং ${i + 1}-এর নাম দেওয়া হয়নি।`);
        return;
      }
      const feeNum = parseWhole(c.fee);
      if (feeNum === null) {
        setProgramError(`কোর্স "${c.name}"-এর ফি সঠিক পূর্ণ সংখ্যা হতে হবে।`);
        return;
      }
      validCourses.push({ name: c.name.trim(), fee: feeNum });
    }

    guardProgram.run(async () => {
      try {
        const p = await createProgram({ name: programName.trim(), courses: validCourses });
        setProgramSuccess(`প্রোগ্রাম "${p.name}" (${p.courses.length}টি কোর্সসহ) তৈরি হয়েছে!`);
        setProgramName('');
        setCourses([{ name: '', fee: '5000' }]);
        reloadPrograms();
      } catch (err) {
        setProgramError(errMsg(err));
      }
    });
  };

  const handleUpdateFeeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCourse) return;
    setFeeSuccess(null);
    setFeeError(null);

    const feeNum = parseWhole(newFee);
    if (feeNum === null) {
      setFeeError('ফি অবশ্যই ০ বা তার বেশি পূর্ণ সংখ্যা হতে হবে।');
      return;
    }

    guardFee.run(async () => {
      try {
        await updateCourseFee(editCourse.id, feeNum);
        setFeeSuccess(`কোর্স "${editCourse.name}"-এর ফি পরিবর্তন হয়ে ${taka(feeNum)} হয়েছে।`);
        setEditCourse(null);
        setNewFee('');
        reloadPrograms();
      } catch (err) {
        setFeeError(errMsg(err));
      }
    });
  };

  return (
    <div className="cat-page-container">
      <div className="cat-page-header">
        <h2>⚙️ সিস্টেম সেটআপ (অ্যাডমিন)</h2>
        <p className="cat-page-subtitle">নতুন ব্রাঞ্চ, প্রোগ্রাম ও কোর্স যুক্ত করুন এবং ফি আপডেট করুন</p>
      </div>

      {feeSuccess && <Alert type="success" onClose={() => setFeeSuccess(null)}>{feeSuccess}</Alert>}

      <div className="cat-grid-2">
        <div className="cat-card">
          <div className="cat-card-header">
            <h3>🏢 ব্রাঞ্চ তৈরি ও তালিকা</h3>
          </div>
          <div className="cat-card-body">
            {branchError && <Alert type="error">{branchError}</Alert>}
            {branchSuccess && <Alert type="success">{branchSuccess}</Alert>}

            <form onSubmit={handleCreateBranch} className="cat-form">
              <div className="cat-form-group">
                <label className="cat-label">ব্রাঞ্চের নাম:</label>
                <input
                  type="text"
                  className="cat-input"
                  placeholder="যেমন: Dhaka Main, Chattogram Central"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  disabled={guardBranch.busy}
                />
                <span className="cat-hint">ব্রাঞ্চ কোড (001, 002...) অটোমেটিক অ্যাসাইন হবে</span>
              </div>
              <button
                type="submit"
                className="cat-btn cat-btn-primary"
                disabled={guardBranch.busy}
              >
                {guardBranch.busy ? 'তৈরি হচ্ছে...' : '➕ ব্রাঞ্চ যোগ করুন'}
              </button>
            </form>

            <div className="cat-divider" />

            <h4>বিদ্যমান ব্রাঞ্চসমূহ ({branches.length})</h4>
            {branches.length === 0 ? (
              <p className="cat-empty-text">কোনো ব্রাঞ্চ নেই। উপরে ফরম থেকে নতুন ব্রাঞ্চ যোগ করুন।</p>
            ) : (
              <div className="cat-table-wrapper">
                <table className="cat-table">
                  <thead>
                    <tr>
                      <th>কোড</th>
                      <th>নাম</th>
                      <th>তৈরির সময় (ঢাকা)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {branches.map((b) => (
                      <tr key={b.id}>
                        <td><span className="cat-code-badge">{b.code}</span></td>
                        <td><strong>{b.name}</strong></td>
                        <td className="cat-text-muted">{fmtDhaka(b.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="cat-card">
          <div className="cat-card-header">
            <h3>📚 প্রোগ্রাম ও কোর্স তৈরি</h3>
          </div>
          <div className="cat-card-body">
            {programError && <Alert type="error">{programError}</Alert>}
            {programSuccess && <Alert type="success">{programSuccess}</Alert>}

            <form onSubmit={handleCreateProgram} className="cat-form">
              <div className="cat-form-group">
                <label className="cat-label">প্রোগ্রামের নাম:</label>
                <input
                  type="text"
                  className="cat-input"
                  placeholder="যেমন: Web Development - Spring 2027 Batch"
                  value={programName}
                  onChange={(e) => setProgramName(e.target.value)}
                  disabled={guardProgram.busy}
                />
              </div>

              <div className="cat-form-group">
                <label className="cat-label">কোর্স ও ফি তালিকা:</label>
                {courses.map((c, idx) => (
                  <div key={idx} className="cat-course-row">
                    <input
                      type="text"
                      className="cat-input"
                      placeholder={`কোর্স ${idx + 1}-এর নাম`}
                      value={c.name}
                      onChange={(e) => handleCourseChange(idx, 'name', e.target.value)}
                      disabled={guardProgram.busy}
                    />
                    <input
                      type="number"
                      className="cat-input cat-input-number"
                      placeholder="ফি (টাকা)"
                      value={c.fee}
                      onChange={(e) => handleCourseChange(idx, 'fee', e.target.value)}
                      disabled={guardProgram.busy}
                    />
                    {courses.length > 1 && (
                      <button
                        type="button"
                        className="cat-btn cat-btn-danger-icon"
                        onClick={() => handleRemoveCourseRow(idx)}
                        title="কোর্স সরান"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  className="cat-btn cat-btn-secondary cat-btn-sm"
                  onClick={handleAddCourseRow}
                  disabled={guardProgram.busy}
                >
                  ➕ আরো কোর্স যোগ করুন
                </button>
              </div>

              <button
                type="submit"
                className="cat-btn cat-btn-primary"
                disabled={guardProgram.busy}
              >
                {guardProgram.busy ? 'তৈরি হচ্ছে...' : '➕ প্রোগ্রাম তৈরি করুন'}
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="cat-card cat-mt-4">
        <div className="cat-card-header">
          <h3>📖 বর্তমান সকল প্রোগ্রাম ও কোর্স ফি</h3>
        </div>
        <div className="cat-card-body">
          {errorPrograms && <Alert type="error">{errorPrograms}</Alert>}
          {loadingPrograms ? (
            <p className="cat-loading-text">প্রোগ্রাম তালিকা লোড হচ্ছে...</p>
          ) : !programs || programs.length === 0 ? (
            <p className="cat-empty-text">কোনো প্রোগ্রাম যোগ করা হয়নি।</p>
          ) : (
            <div className="cat-program-grid">
              {programs.map((prog) => (
                <div key={prog.id} className="cat-program-card">
                  <div className="cat-program-card-header">
                    <h4>{prog.name}</h4>
                    <span className="cat-text-muted cat-text-sm">{fmtDhaka(prog.createdAt)}</span>
                  </div>
                  <table className="cat-table cat-table-sm">
                    <thead>
                      <tr>
                        <th>কোর্স নাম</th>
                        <th>বর্তমান ফি</th>
                        <th>অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody>
                      {prog.courses.map((c) => (
                        <tr key={c.id}>
                          <td>{c.name}</td>
                          <td><strong className="cat-text-yellow">{taka(c.fee)}</strong></td>
                          <td>
                            <button
                              type="button"
                              className="cat-btn cat-btn-outline cat-btn-xs"
                              onClick={() => {
                                setEditCourse({ id: c.id, name: c.name, fee: c.fee });
                                setNewFee(String(c.fee));
                                setFeeError(null);
                              }}
                            >
                              ✏️ ফি বদলান
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        title={`কোর্স ফি পরিবর্তন: ${editCourse?.name ?? ''}`}
        isOpen={!!editCourse}
        onClose={() => setEditCourse(null)}
      >
        {feeError && <Alert type="error">{feeError}</Alert>}
        <form onSubmit={handleUpdateFeeSubmit} className="cat-form">
          <p className="cat-hint cat-mb-2">
            ⚠️ দ্রষ্টব্য: ভর্তির পরে কোনো কোর্সের ফি বদলালে আগে ভর্তি হওয়া শিক্ষার্থীর ফি, ছাড়, মোট প্রদেয় বা Due বদলাবে না।
          </p>
          <div className="cat-form-group">
            <label className="cat-label">নতুন ফি (টাকা):</label>
            <input
              type="number"
              className="cat-input"
              value={newFee}
              onChange={(e) => setNewFee(e.target.value)}
              disabled={guardFee.busy}
              autoFocus
            />
          </div>
          <div className="cat-modal-actions">
            <button
              type="button"
              className="cat-btn cat-btn-secondary"
              onClick={() => setEditCourse(null)}
              disabled={guardFee.busy}
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="cat-btn cat-btn-primary"
              disabled={guardFee.busy}
            >
              {guardFee.busy ? 'সেভ হচ্ছে...' : '💾 সেভ করুন'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
