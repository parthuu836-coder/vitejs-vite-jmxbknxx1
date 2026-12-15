import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import {
  Users,
  Wallet,
  CalendarDays,
  ClipboardCheck,
  BarChart3,
  Settings,
  Plus,
  Search,
  GraduationCap,
  Menu,
  X,
  RefreshCw,
  IndianRupee,
  MessageCircle,
  Lock,
  Download,
} from 'lucide-react';
import './style.css';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const db =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const CLASSES = [
  ...Array.from({ length: 10 }, (_, i) => String(i + 1)),
  '11 Science',
  '11 Commerce',
  '12 Science',
  '12 Commerce',
];

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(d.getDate()).padStart(2, '0')}`;
};

const currentMonth = () => today().slice(0, 7);

const classLabel = (value) =>
  /^\d+$/.test(String(value)) ? `Class ${value}` : `Class ${value}`;

function App() {
  const [tab, setTab] = useState('Dashboard');
  const [user, setUser] = useState(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [students, setStudents] = useState([]);
  const [fees, setFees] = useState([]);
  const [exams, setExams] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [sessions, setSessions] = useState([]);

  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [showStudent, setShowStudent] = useState(false);
  const [showFee, setShowFee] = useState(false);
  const [showExam, setShowExam] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);

  const [attendanceClass, setAttendanceClass] = useState('1');
  const [attendanceDate, setAttendanceDate] = useState(today());
  const [attendanceMarks, setAttendanceMarks] = useState({});

  const [studentForm, setStudentForm] = useState({
    full_name: '',
    parent_name: '',
    parent_phone: '',
    standard: '1',
    school_name: '',
    monthly_fee: '',
    admission_date: today(),
  });

  const [feeForm, setFeeForm] = useState({
    student_id: '',
    amount: '',
    month: currentMonth(),
    payment_method: 'Cash',
    payment_date: today(),
  });

  const [examForm, setExamForm] = useState({
    exam_name: 'Unit Test',
    standard: '1',
    subject: '',
    exam_date: '',
    start_time: '',
    end_time: '',
    instructions: '',
  });

  useEffect(() => {
    if (!db) return;

    db.auth.getSession().then(({ data, error }) => {
      if (error) setNotice(error.message);
      setUser(data?.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  async function load() {
    if (!db || !user) return;

    setBusy(true);

    const [s, f, e, a, ss] = await Promise.all([
      db.from('students').select('*').order('created_at', { ascending: false }),
      db
        .from('fee_payments')
        .select('*, students(full_name)')
        .order('payment_date', { ascending: false }),
      db.from('exams').select('*').order('exam_date', { ascending: true }),
      db
        .from('attendance')
        .select('*')
        .order('attendance_date', { ascending: false })
        .limit(1000),
      db
        .from('attendance_sessions')
        .select('*')
        .order('attendance_date', { ascending: false })
        .limit(1000),
    ]);

    const error = s.error || f.error || e.error || a.error || ss.error;

    if (error) setNotice(error.message);

    setStudents(s.data || []);
    setFees(f.data || []);
    setExams(e.data || []);
    setAttendance(a.data || []);
    setSessions(ss.data || []);

    setBusy(false);
  }

  useEffect(() => {
    if (user) {
      load();
    } else {
      setStudents([]);
      setFees([]);
      setExams([]);
      setAttendance([]);
      setSessions([]);
    }
  }, [user]);

  const currentSession = sessions.find(
    (s) =>
      s.standard === attendanceClass && s.attendance_date === attendanceDate
  );

  const classStudents = students.filter((s) => s.standard === attendanceClass);

  const isAttendanceLocked = Boolean(currentSession?.locked_at);

  useEffect(() => {
    const studentIds = new Set(classStudents.map((s) => s.id));
    const marks = {};

    attendance
      .filter(
        (a) =>
          a.attendance_date === attendanceDate && studentIds.has(a.student_id)
      )
      .forEach((a) => {
        marks[a.student_id] = a.status;
      });

    setAttendanceMarks(marks);
  }, [attendanceClass, attendanceDate, attendance, students]);

  async function handleLogin(ev) {
    ev.preventDefault();

    if (!db) {
      setNotice('Supabase is not configured.');
      return;
    }

    setAuthLoading(true);
    setNotice('');

    const { error } = await db.auth.signInWithPassword({
      email: loginEmail,
      password: loginPassword,
    });

    setAuthLoading(false);

    if (error) setNotice(error.message);
  }

  async function handleLogout() {
    if (!db) return;

    const { error } = await db.auth.signOut();
    if (error) setNotice(error.message);
  }

  async function addStudent(ev) {
    ev.preventDefault();

    const { error } = await db.from('students').insert({
      ...studentForm,
      monthly_fee: Number(studentForm.monthly_fee || 0),
    });

    if (error) {
      setNotice(error.message);
      return;
    }

    setShowStudent(false);
    setStudentForm({
      full_name: '',
      parent_name: '',
      parent_phone: '',
      standard: '1',
      school_name: '',
      monthly_fee: '',
      admission_date: today(),
    });

    setNotice('Student added successfully.');
    load();
  }

  async function addFee(ev) {
    ev.preventDefault();

    const { error } = await db.from('fee_payments').insert({
      ...feeForm,
      amount: Number(feeForm.amount),
    });

    if (error) {
      setNotice(error.message);
      return;
    }

    setShowFee(false);
    setNotice('Payment recorded successfully.');
    load();
  }

  async function addExam(ev) {
    ev.preventDefault();

    const { error } = await db.from('exams').insert(examForm);

    if (error) {
      setNotice(error.message);
      return;
    }

    setShowExam(false);
    setNotice('Exam timetable entry added.');
    load();
  }

  function sendWhatsAppReminder(student) {
    const digits = String(student.parent_phone || '').replace(/\D/g, '');

    if (!digits) {
      setNotice('Parent mobile number is missing.');
      return;
    }

    const phone =
      digits.length === 10
        ? `91${digits}`
        : digits.startsWith('0') && digits.length === 11
        ? `91${digits.slice(1)}`
        : digits;

    const message = `Dear Parent,

This is a friendly fee reminder from Sejal Tuition Class.

Student Name: ${student.full_name}
Class: ${classLabel(student.standard)}
Monthly Tuition Fee: ${money(student.monthly_fee)}

Kindly clear the tuition fee at your convenience.

Thank you,
Sejal Tuition Class`;

    const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function updateAttendanceMark(studentId, status) {
    if (isAttendanceLocked) return;

    setAttendanceMarks((previous) => ({
      ...previous,
      [studentId]: status,
    }));
  }

  async function saveAndLockAttendance() {
    if (!db) return;

    if (isAttendanceLocked) {
      setNotice('This attendance session is already locked.');
      return;
    }

    if (!classStudents.length) {
      setNotice('There are no students in this class.');
      return;
    }

    const unmarked = classStudents.filter(
      (student) => !attendanceMarks[student.id]
    );

    if (unmarked.length) {
      setNotice(
        `Please mark attendance for all students. ${unmarked.length} student(s) are not marked.`
      );
      return;
    }

    setBusy(true);
    setNotice('');

    try {
      let session = currentSession;

      // Find an existing session or create one.
      if (!session) {
        const { data, error } = await db
          .from('attendance_sessions')
          .insert({
            standard: attendanceClass,
            attendance_date: attendanceDate,
          })
          .select()
          .single();

        if (error) throw error;
        session = data;
      }

      if (session.locked_at) {
        throw new Error('This attendance session is already locked.');
      }

      // Save each student's attendance.
      for (const student of classStudents) {
        const { error } = await db.from('attendance').upsert(
          {
            student_id: student.id,
            attendance_date: attendanceDate,
            status: attendanceMarks[student.id],
            session_id: session.id,
          },
          {
            onConflict: 'student_id,attendance_date',
          }
        );

        if (error) throw error;
      }

      // Lock the session after all attendance records are saved.
      const { data: locked, error: lockError } = await db
        .from('attendance_sessions')
        .update({ locked_at: new Date().toISOString() })
        .eq('id', session.id)
        .is('locked_at', null)
        .select()
        .maybeSingle();

      if (lockError) throw lockError;

      if (!locked) {
        throw new Error(
          'Could not confirm the attendance lock. Refresh and check the session.'
        );
      }

      setNotice(
        `${classLabel(
          attendanceClass
        )} attendance saved and locked successfully.`
      );

      await load();
    } catch (error) {
      setNotice(
        `Attendance could not be fully saved and locked: ${error.message}`
      );
    } finally {
      setBusy(false);
    }
  }

  const paidTotal = fees.reduce(
    (total, item) => total + Number(item.amount || 0),
    0
  );

  const pendingTotal = students.reduce((total, student) => {
    const paid = fees
      .filter(
        (fee) => fee.student_id === student.id && fee.month === currentMonth()
      )
      .reduce((sum, fee) => sum + Number(fee.amount || 0), 0);

    return total + Math.max(0, Number(student.monthly_fee || 0) - paid);
  }, 0);

  const filtered = students.filter((s) =>
    `${s.full_name} ${s.parent_name || ''} ${s.standard || ''}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  const presentCount = classStudents.filter(
    (s) => attendanceMarks[s.id] === 'Present'
  ).length;

  const absentCount = classStudents.filter(
    (s) => attendanceMarks[s.id] === 'Absent'
  ).length;

  const nav = [
    ['Dashboard', BarChart3],
    ['Students', Users],
    ['Fees', Wallet],
    ['Exams', CalendarDays],
    ['Attendance', ClipboardCheck],
    ['Reports', BarChart3],
    ['Settings', Settings],
  ];

  if (!db) {
    return (
      <div className="panel pad">
        Supabase is not configured. Check your Vercel environment variables.
      </div>
    );
  }

  if (!user) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 20,
        }}
      >
        <form
          onSubmit={handleLogin}
          style={{
            background: 'white',
            padding: 28,
            borderRadius: 16,
            width: '100%',
            maxWidth: 380,
            boxShadow: '0 4px 20px #0002',
          }}
        >
          <h1>Sejal Tuition Class</h1>
          <p>Admin Login</p>

          <input
            type="email"
            placeholder="Email address"
            value={loginEmail}
            onChange={(e) => setLoginEmail(e.target.value)}
            required
            style={{ width: '100%', padding: 12, marginBottom: 12 }}
          />

          <input
            type="password"
            placeholder="Password"
            value={loginPassword}
            onChange={(e) => setLoginPassword(e.target.value)}
            required
            style={{ width: '100%', padding: 12, marginBottom: 12 }}
          />

          <button type="submit" disabled={authLoading}>
            {authLoading ? 'Signing in...' : 'Sign in'}
          </button>

          {notice && <p>{notice}</p>}
        </form>
      </div>
    );
  }

  return (
    <div className="shell">
      <aside className={`sidebar ${mobileNav ? 'open' : ''}`}>
        <div className="brand">
          <div className="brandmark">
            <GraduationCap size={23} />
          </div>
          <div>
            <b>Sejal Tuition Class</b>
            <small>Management portal</small>
          </div>
          <button className="closeNav" onClick={() => setMobileNav(false)}>
            <X />
          </button>
        </div>

        <div className="navlabel">WORKSPACE</div>

        {nav.map(([name, Icon]) => (
          <button
            key={name}
            className={`navitem ${tab === name ? 'active' : ''}`}
            onClick={() => {
              setTab(name);
              setMobileNav(false);
            }}
          >
            <Icon size={18} />
            {name}
          </button>
        ))}

        <div className="sidebarbottom">
          <span className="dot online"></span>
          Cloud connection configured
          <small>Secure tuition workspace</small>
        </div>
      </aside>

      {mobileNav && (
        <div className="scrim" onClick={() => setMobileNav(false)} />
      )}

      <main className="main">
        <header className="topbar">
          <button className="hamb" onClick={() => setMobileNav(true)}>
            <Menu />
          </button>

          <div>
            <span className="crumb">SEJAL TUITION CLASS</span>
            <h1>{tab}</h1>
          </div>

          <div className="topactions">
            <button className="secondary" onClick={handleLogout}>
              Log out
            </button>
            <button className="iconbtn" onClick={load} title="Refresh">
              <RefreshCw size={18} />
            </button>
            <div className="avatar">S</div>
          </div>
        </header>

        {notice && (
          <div className="notice" role="status">
            {notice}
            <button onClick={() => setNotice('')}>×</button>
          </div>
        )}

        {busy && <p className="muted">Loading data...</p>}

        {tab === 'Dashboard' && (
          <section>
            <div className="welcome">
              <div>
                <span className="eyebrow">OVERVIEW</span>
                <h2>Good day, Admin</h2>
                <p>Here’s what’s happening at your tuition class.</p>
              </div>
              <button className="primary" onClick={() => setShowStudent(true)}>
                <Plus size={17} /> Add student
              </button>
            </div>

            <div className="stats">
              <Stat
                icon={Users}
                label="Total students"
                value={students.length}
                tint="blue"
              />
              <Stat
                icon={Wallet}
                label="Fees collected"
                value={money(paidTotal)}
                tint="green"
              />
              <Stat
                icon={IndianRupee}
                label="Estimated pending"
                value={money(pendingTotal)}
                tint="orange"
              />
              <Stat
                icon={CalendarDays}
                label="Upcoming exams"
                value={exams.filter((e) => e.exam_date >= today()).length}
                tint="purple"
              />
            </div>

            <div className="twoCol">
              <div className="panel">
                <div className="panelhead">
                  <div>
                    <h3>Recent students</h3>
                    <p>Your latest admissions</p>
                  </div>
                  <button
                    className="textbtn"
                    onClick={() => setTab('Students')}
                  >
                    View all
                  </button>
                </div>
                <StudentTable rows={students.slice(0, 5)} />
              </div>

              <div className="panel">
                <div className="panelhead">
                  <div>
                    <h3>Upcoming exams</h3>
                    <p>Next scheduled papers</p>
                  </div>
                  <button className="textbtn" onClick={() => setTab('Exams')}>
                    View all
                  </button>
                </div>

                {exams.slice(0, 5).map((e) => (
                  <div className="examrow" key={e.id}>
                    <div className="datebox">
                      <b>{new Date(`${e.exam_date}T00:00:00`).getDate()}</b>
                      <small>
                        {new Date(`${e.exam_date}T00:00:00`).toLocaleString(
                          'en',
                          { month: 'short' }
                        )}
                      </small>
                    </div>
                    <div>
                      <b>{e.subject}</b>
                      <small>
                        {e.exam_name} · {classLabel(e.standard)}
                      </small>
                    </div>
                  </div>
                ))}

                {!exams.length && (
                  <Empty text="No exam timetable entries yet." />
                )}
              </div>
            </div>
          </section>
        )}

        {tab === 'Students' && (
          <section>
            <div className="sectiontop">
              <div>
                <h2>Students</h2>
                <p>Manage student and parent information.</p>
              </div>
              <button className="primary" onClick={() => setShowStudent(true)}>
                <Plus size={17} /> Add student
              </button>
            </div>

            <div className="panel">
              <div className="toolbar">
                <div className="search">
                  <Search size={17} />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search name, parent or class..."
                  />
                </div>
                <span className="muted">{filtered.length} students</span>
              </div>
              <StudentTable
                rows={filtered}
                detailed
                onWhatsApp={sendWhatsAppReminder}
              />
            </div>
          </section>
        )}

        {tab === 'Fees' && (
          <section>
            <div className="sectiontop">
              <div>
                <h2>Fee management</h2>
                <p>Record payments and review fee activity.</p>
              </div>
              <button className="primary" onClick={() => setShowFee(true)}>
                <Plus size={17} /> Record payment
              </button>
            </div>

            <div className="stats">
              <Stat
                icon={Wallet}
                label="Total recorded"
                value={money(paidTotal)}
                tint="green"
              />
              <Stat
                icon={Users}
                label="Payment records"
                value={fees.length}
                tint="blue"
              />
              <Stat
                icon={IndianRupee}
                label="Estimated pending"
                value={money(pendingTotal)}
                tint="orange"
              />
            </div>

            <div className="panel">
              <div className="panelhead">
                <div>
                  <h3>Payment history</h3>
                  <p>Recorded fee transactions</p>
                </div>
              </div>
              <div className="tablewrap">
                <table>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Month</th>
                      <th>Payment date</th>
                      <th>Method</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fees.map((f) => (
                      <tr key={f.id}>
                        <td>{f.students?.full_name || 'Student'}</td>
                        <td>{f.month}</td>
                        <td>{f.payment_date}</td>
                        <td>{f.payment_method}</td>
                        <td className="amount">{money(f.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!fees.length && <Empty text="No payments recorded yet." />}
              </div>
            </div>
          </section>
        )}

        {tab === 'Exams' && (
          <section>
            <div className="sectiontop">
              <div>
                <h2>Examination timetable</h2>
                <p>Create subject-wise exam schedules.</p>
              </div>
              <button className="primary" onClick={() => setShowExam(true)}>
                <Plus size={17} /> Add exam
              </button>
            </div>

            <div className="panel">
              <div className="tablewrap">
                <table>
                  <thead>
                    <tr>
                      <th>Exam</th>
                      <th>Class</th>
                      <th>Subject</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Instructions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exams.map((e) => (
                      <tr key={e.id}>
                        <td>{e.exam_name}</td>
                        <td>{classLabel(e.standard)}</td>
                        <td>{e.subject}</td>
                        <td>{e.exam_date}</td>
                        <td>
                          {e.start_time}–{e.end_time}
                        </td>
                        <td>{e.instructions || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!exams.length && <Empty text="No exams scheduled." />}
              </div>
            </div>
          </section>
        )}

        {tab === 'Attendance' && (
          <section>
            <div className="sectiontop">
              <div>
                <h2>Attendance</h2>
                <p>Choose a class and date, then mark every student.</p>
              </div>
              <span className="pill">
                {isAttendanceLocked ? 'Locked' : 'Not locked'}
              </span>
            </div>

            <div className="panel pad">
              <div className="formgrid">
                <label>
                  Select class
                  <select
                    value={attendanceClass}
                    disabled={isAttendanceLocked}
                    onChange={(e) => setAttendanceClass(e.target.value)}
                  >
                    {CLASSES.map((c) => (
                      <option key={c} value={c}>
                        {classLabel(c)}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Attendance date
                  <input
                    type="date"
                    value={attendanceDate}
                    disabled={isAttendanceLocked}
                    onChange={(e) => setAttendanceDate(e.target.value)}
                  />
                </label>
              </div>

              <div className="stats">
                <Stat
                  icon={Users}
                  label="Students"
                  value={classStudents.length}
                  tint="blue"
                />
                <Stat
                  icon={ClipboardCheck}
                  label="Present"
                  value={presentCount}
                  tint="green"
                />
                <Stat
                  icon={X}
                  label="Absent"
                  value={absentCount}
                  tint="orange"
                />
              </div>

              {isAttendanceLocked && (
                <p className="warningtext">
                  <Lock size={15} /> This class attendance has been saved and
                  locked. It cannot be edited.
                </p>
              )}

              {!classStudents.length ? (
                <Empty text="No students found in this class. Add students first." />
              ) : (
                <div className="tablewrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Student</th>
                        <th>Attendance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classStudents.map((student) => (
                        <tr key={student.id}>
                          <td>
                            <div className="studentcell">
                              <span className="studentavatar">
                                {(student.full_name || '?')[0]}
                              </span>
                              <b>{student.full_name}</b>
                            </div>
                          </td>
                          <td>
                            <button
                              className={`tiny greenbtn ${
                                attendanceMarks[student.id] === 'Present'
                                  ? 'selected'
                                  : ''
                              }`}
                              disabled={isAttendanceLocked}
                              onClick={() =>
                                updateAttendanceMark(student.id, 'Present')
                              }
                            >
                              Present
                            </button>{' '}
                            <button
                              className={`tiny redbtn ${
                                attendanceMarks[student.id] === 'Absent'
                                  ? 'selected'
                                  : ''
                              }`}
                              disabled={isAttendanceLocked}
                              onClick={() =>
                                updateAttendanceMark(student.id, 'Absent')
                              }
                            >
                              Absent
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div style={{ marginTop: 18 }}>
                <button
                  className="primary"
                  disabled={busy || isAttendanceLocked || !classStudents.length}
                  onClick={saveAndLockAttendance}
                >
                  <Lock size={16} />
                  {isAttendanceLocked
                    ? 'Attendance Locked'
                    : 'Save & Lock Attendance'}
                </button>
              </div>
            </div>
          </section>
        )}

        {tab === 'Reports' && (
          <section>
            <div className="sectiontop">
              <div>
                <h2>Reports</h2>
                <p>Quick summaries of your tuition class.</p>
              </div>
            </div>

            <div className="stats">
              <Stat
                icon={Users}
                label="Students"
                value={students.length}
                tint="blue"
              />
              <Stat
                icon={Wallet}
                label="Fees collected"
                value={money(paidTotal)}
                tint="green"
              />
              <Stat
                icon={CalendarDays}
                label="Exam entries"
                value={exams.length}
                tint="purple"
              />
              <Stat
                icon={ClipboardCheck}
                label="Attendance entries"
                value={attendance.length}
                tint="orange"
              />
            </div>

            <div className="panel pad">
              <h3>Data export</h3>
              <p className="muted">
                Download spreadsheet-friendly CSV reports.
              </p>
              <button
                className="secondary"
                onClick={() => downloadCSV('students.csv', students)}
              >
                <Download size={15} /> Export students CSV
              </button>{' '}
              <button
                className="secondary"
                onClick={() => downloadCSV('fee-payments.csv', fees)}
              >
                <Download size={15} /> Export fees CSV
              </button>{' '}
              <button
                className="secondary"
                onClick={() => downloadCSV('exams.csv', exams)}
              >
                <Download size={15} /> Export exams CSV
              </button>{' '}
              <button
                className="secondary"
                onClick={() => downloadCSV('attendance.csv', attendance)}
              >
                <Download size={15} /> Export attendance CSV
              </button>
            </div>
          </section>
        )}

        {tab === 'Settings' && (
          <section>
            <div className="sectiontop">
              <div>
                <h2>Settings</h2>
                <p>Application configuration.</p>
              </div>
            </div>

            <div className="panel pad">
              <h3>Cloud database</h3>
              <p className="muted">
                Supabase hosted database and authentication.
              </p>
              <p>
                Connection: <b>Configured</b>
              </p>

              <h3 className="spaced">WhatsApp Notifications</h3>
              <p className="muted">
                Fee reminders open in WhatsApp with a pre-filled message. Review
                the message and press Send in WhatsApp.
              </p>

              <h3 className="spaced">Attendance protection</h3>
              <p className="muted">
                Attendance sessions are locked after saving. Database protection
                prevents changes to attendance records in locked sessions.
              </p>
            </div>
          </section>
        )}

        <footer>
          © {new Date().getFullYear()} Sejal Tuition Class
          <span>Built for simple, organized tuition management</span>
        </footer>
      </main>

      {showStudent && (
        <Modal title="Add new student" close={() => setShowStudent(false)}>
          <form onSubmit={addStudent} className="formgrid">
            {field(
              'Student full name',
              'full_name',
              studentForm,
              setStudentForm,
              true
            )}
            {field(
              'Parent / guardian name',
              'parent_name',
              studentForm,
              setStudentForm
            )}
            {field(
              'Parent mobile number',
              'parent_phone',
              studentForm,
              setStudentForm,
              true,
              'tel'
            )}

            <label>
              Standard / class
              <select
                required
                value={studentForm.standard}
                onChange={(e) =>
                  setStudentForm({ ...studentForm, standard: e.target.value })
                }
              >
                {CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {classLabel(c)}
                  </option>
                ))}
              </select>
            </label>

            {field('School name', 'school_name', studentForm, setStudentForm)}
            {field(
              'Monthly tuition fee (₹)',
              'monthly_fee',
              studentForm,
              setStudentForm,
              true,
              'number'
            )}
            {field(
              'Admission date',
              'admission_date',
              studentForm,
              setStudentForm,
              false,
              'date'
            )}

            <button className="primary full">Save student</button>
          </form>
        </Modal>
      )}

      {showFee && (
        <Modal title="Record fee payment" close={() => setShowFee(false)}>
          <form onSubmit={addFee} className="formgrid">
            <label className="wide">
              Student
              <select
                required
                value={feeForm.student_id}
                onChange={(e) =>
                  setFeeForm({ ...feeForm, student_id: e.target.value })
                }
              >
                <option value="">Select student</option>
                {students.map((s) => (
                  <option value={s.id} key={s.id}>
                    {s.full_name}
                  </option>
                ))}
              </select>
            </label>

            {field('Amount (₹)', 'amount', feeForm, setFeeForm, true, 'number')}
            {field('Fee month (YYYY-MM)', 'month', feeForm, setFeeForm, true)}
            {field(
              'Payment date',
              'payment_date',
              feeForm,
              setFeeForm,
              true,
              'date'
            )}

            <label>
              Payment method
              <select
                value={feeForm.payment_method}
                onChange={(e) =>
                  setFeeForm({ ...feeForm, payment_method: e.target.value })
                }
              >
                <option>Cash</option>
                <option>UPI</option>
                <option>Bank Transfer</option>
              </select>
            </label>

            <button className="primary full">Save payment</button>
          </form>
        </Modal>
      )}

      {showExam && (
        <Modal
          title="Add exam timetable entry"
          close={() => setShowExam(false)}
        >
          <form onSubmit={addExam} className="formgrid">
            <label>
              Exam name
              <input
                required
                value={examForm.exam_name}
                onChange={(e) =>
                  setExamForm({ ...examForm, exam_name: e.target.value })
                }
              />
            </label>

            <label>
              Standard / class
              <select
                required
                value={examForm.standard}
                onChange={(e) =>
                  setExamForm({ ...examForm, standard: e.target.value })
                }
              >
                {CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {classLabel(c)}
                  </option>
                ))}
              </select>
            </label>

            {field('Subject', 'subject', examForm, setExamForm, true)}
            {field(
              'Exam date',
              'exam_date',
              examForm,
              setExamForm,
              true,
              'date'
            )}
            {field(
              'Start time',
              'start_time',
              examForm,
              setExamForm,
              true,
              'time'
            )}
            {field('End time', 'end_time', examForm, setExamForm, true, 'time')}

            <label className="wide">
              Instructions
              <textarea
                value={examForm.instructions}
                onChange={(e) =>
                  setExamForm({ ...examForm, instructions: e.target.value })
                }
              />
            </label>

            <button className="primary full">Save timetable entry</button>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value, tint }) {
  return (
    <div className="stat">
      <div className={`staticon ${tint}`}>
        <Icon size={19} />
      </div>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

function StudentTable({ rows, detailed = false, onWhatsApp }) {
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            <th>Student</th>
            <th>Class</th>
            {detailed && (
              <>
                <th>Parent</th>
                <th>Mobile</th>
                <th>Monthly fee</th>
                <th>Actions</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.id}>
              <td>
                <div className="studentcell">
                  <span className="studentavatar">
                    {(s.full_name || '?')[0]}
                  </span>
                  <b>{s.full_name}</b>
                </div>
              </td>
              <td>{classLabel(s.standard || '')}</td>

              {detailed && (
                <>
                  <td>{s.parent_name || '—'}</td>
                  <td>{s.parent_phone || '—'}</td>
                  <td>{money(s.monthly_fee)}</td>
                  <td>
                    <button className="smsbtn" onClick={() => onWhatsApp?.(s)}>
                      <MessageCircle size={14} />
                      WhatsApp Reminder
                    </button>
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>

      {!rows.length && (
        <Empty text="No students found. Add a student to get started." />
      )}
    </div>
  );
}

function Empty({ text }) {
  return <div className="empty">{text}</div>;
}

function Modal({ title, close, children }) {
  return (
    <div
      className="modalback"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div className="modal">
        <div className="modalhead">
          <h3>{title}</h3>
          <button onClick={close}>
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function field(label, key, obj, set, required = false, type = 'text') {
  return (
    <label>
      {label}
      <input
        type={type}
        required={required}
        value={obj[key] ?? ''}
        onChange={(e) => set({ ...obj, [key]: e.target.value })}
      />
    </label>
  );
}

function money(n) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(n || 0));
}

function downloadCSV(name, rows) {
  if (!rows?.length) {
    alert('No data to export yet.');
    return;
  }

  const cols = Object.keys(rows[0]);

  const csv = [
    cols.join(','),
    ...rows.map((row) =>
      cols
        .map((col) => `"${String(row[col] ?? '').replaceAll('"', '""')}"`)
        .join(',')
    ),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');

  a.href = url;
  a.download = name;
  a.click();

  URL.revokeObjectURL(url);
}

createRoot(document.getElementById('root')).render(<App />);
