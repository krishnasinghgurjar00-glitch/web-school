import { useEffect, useState } from "react"
import {
  LogOut,
  MessageCircle,
  Download,
  QrCode,
  CheckCircle2,
  Trash2,
  Users,
  UserPlus,
  IndianRupee,
  CalendarCheck,
  FileSpreadsheet,
  Settings,
} from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { jsPDF } from "jspdf"
import { supabase } from "../../lib/supabase"
import { useSchool } from "../../context/SchoolContext"
import {
  getAbsentAlertWhatsAppUrl,
  getAdmissionWhatsAppUrl,
  getFeeReminderWhatsAppUrl,
  getNoticeShareUrl,
} from "../../services/notifications"

const tabs = ["Admissions", "Notices", "Students & Results", "Attendance", "Fees", "Settings"]

function exportToCsv(filename, headers, rows) {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`
  const csv = [headers.join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export default function PortalPage() {
  const { school, refreshSchool } = useSchool()
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [authError, setAuthError] = useState("")
  const [tab, setTab] = useState("Admissions")

  const [enquiries, setEnquiries] = useState([])
  const [notices, setNotices] = useState([])
  const [students, setStudents] = useState([])
  const [fees, setFees] = useState([])
  const [attendance, setAttendance] = useState({})
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10))
  const [qrFee, setQrFee] = useState(null)

  const [noticeForm, setNoticeForm] = useState({ title: "", category: "Event", description: "" })
  const [noticeFile, setNoticeFile] = useState(null)
  const [studentForm, setStudentForm] = useState({
    full_name: "",
    roll_number: "",
    dob: "",
    class_name: "Class 1",
    parent_name: "",
    parent_phone: "",
  })
  const [markForm, setMarkForm] = useState({
    student_id: "",
    exam_name: "Mid-Term",
    subject: "",
    marks_obtained: "",
    max_marks: 100,
  })
  const [feeForm, setFeeForm] = useState({ student_id: "", term_name: "Term 1", amount: "", due_date: "" })
  const [settingsForm, setSettingsForm] = useState({
    name: "",
    tagline: "",
    phone: "",
    whatsapp: "",
    email: "",
    address: "",
    map_query: "",
    timings: "",
    upi_id: "",
  })
  const [msg, setMsg] = useState("")

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) loadAll()
  }, [session, attDate])

  useEffect(() => {
    setSettingsForm({
      name: school.name || "",
      tagline: school.tagline || "",
      phone: school.phone || "",
      whatsapp: school.whatsapp || "",
      email: school.email || "",
      address: school.address || "",
      map_query: school.map_query || "",
      timings: school.timings || "",
      upi_id: school.upi_id || school.upiId || "",
    })
  }, [school])

  async function loadAll() {
    const [{ data: eq }, { data: no }, { data: st }, { data: fe }, { data: at }] = await Promise.all([
      supabase.from("admission_enquiries").select("*").order("created_at", { ascending: false }),
      supabase.from("notices").select("*").order("created_at", { ascending: false }),
      supabase.from("students").select("*").order("roll_number"),
      supabase.from("fees").select("*, students(*)").order("created_at", { ascending: false }),
      supabase.from("attendance_logs").select("*").eq("attendance_date", attDate),
    ])
    setEnquiries(eq || [])
    setNotices(no || [])
    setStudents(st || [])
    setFees(fe || [])
    const map = {}
    ;(at || []).forEach((r) => {
      map[r.student_id] = r.status
    })
    setAttendance(map)
  }

  function flash(text) {
    setMsg(text)
    setTimeout(() => setMsg(""), 3000)
  }

  async function handleLogin(e) {
    e.preventDefault()
    setAuthError("")
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setAuthError(error.message)
  }

  async function updateEnquiryStatus(id, status) {
    await supabase.from("admission_enquiries").update({ status }).eq("id", id)
    loadAll()
  }

  async function deleteEnquiry(id) {
    await supabase.from("admission_enquiries").delete().eq("id", id)
    loadAll()
    flash("Enquiry deleted")
  }

  async function postNotice(e) {
    e.preventDefault()
    let pdf_url = null
    if (noticeFile) {
      const fileName = `${Date.now()}_${noticeFile.name.replace(/\s+/g, "_")}`
      const { error: upErr } = await supabase.storage.from("notices-pdfs").upload(fileName, noticeFile)
      if (!upErr) {
        const { data } = supabase.storage.from("notices-pdfs").getPublicUrl(fileName)
        pdf_url = data.publicUrl
      }
    }
    const { error } = await supabase.from("notices").insert([{ ...noticeForm, pdf_url }])
    if (!error) {
      setNoticeForm({ title: "", category: "Event", description: "" })
      setNoticeFile(null)
      loadAll()
      flash("Notice published live!")
    } else {
      flash(error.message)
    }
  }

  async function deleteNotice(id) {
    await supabase.from("notices").delete().eq("id", id)
    loadAll()
    flash("Notice deleted")
  }

  async function addStudent(e) {
    e.preventDefault()
    const { error } = await supabase.from("students").insert([studentForm])
    if (!error) {
      setStudentForm({
        full_name: "",
        roll_number: "",
        dob: "",
        class_name: "Class 1",
        parent_name: "",
        parent_phone: "",
      })
      loadAll()
      flash("Student saved!")
    } else {
      flash(error.message)
    }
  }

  async function deleteStudent(id) {
    await supabase.from("students").delete().eq("id", id)
    loadAll()
    flash("Student deleted")
  }

  async function addMarks(e) {
    e.preventDefault()
    const { error } = await supabase.from("results").insert([
      {
        ...markForm,
        marks_obtained: Number(markForm.marks_obtained),
        max_marks: Number(markForm.max_marks),
      },
    ])
    if (!error) {
      setMarkForm({ ...markForm, subject: "", marks_obtained: "" })
      flash("Marks saved!")
    } else {
      flash(error.message)
    }
  }

  async function markAttendance(studentId, status) {
    await supabase.from("attendance_logs").upsert(
      { student_id: studentId, attendance_date: attDate, status },
      { onConflict: "student_id,attendance_date" }
    )
    setAttendance((p) => ({ ...p, [studentId]: status }))
  }

  async function addFee(e) {
    e.preventDefault()
    const { error } = await supabase.from("fees").insert([{ ...feeForm, amount: Number(feeForm.amount) }])
    if (!error) {
      setFeeForm({ student_id: "", term_name: "Term 1", amount: "", due_date: "" })
      loadAll()
      flash("Fee record added!")
    } else {
      flash(error.message)
    }
  }

  async function markFeePaid(fee) {
    const receipt_no = fee.receipt_no || `RCP-${Date.now().toString().slice(-6)}`
    await supabase
      .from("fees")
      .update({
        status: "Paid",
        paid_amount: fee.amount,
        receipt_no,
        paid_at: new Date().toISOString(),
      })
      .eq("id", fee.id)
    loadAll()
    flash("Fee marked Paid!")
  }

  async function deleteFee(id) {
    await supabase.from("fees").delete().eq("id", id)
    loadAll()
    flash("Fee deleted")
  }

  async function saveSettings(e) {
    e.preventDefault()
    const { error } = await supabase
      .from("school_settings")
      .upsert({ slug: "default", ...settingsForm, updated_at: new Date().toISOString() }, { onConflict: "slug" })
    if (!error) {
      await refreshSchool()
      flash("School branding updated live everywhere!")
    } else {
      flash(error.message)
    }
  }

  function getLiveUpiLink(fee) {
    const pa = school.upi_id || school.upiId || "schoolfees@upi"
    const params = new URLSearchParams({
      pa,
      pn: school.name,
      am: String(fee.amount),
      cu: "INR",
      tn: `${fee.term_name} - ${fee.students?.full_name || "Student"}`,
    })
    return `upi://pay?${params.toString()}`
  }

  function downloadFeeReceipt(fee) {
    const doc = new jsPDF()
    doc.setFontSize(18)
    doc.text(school.name, 14, 20)
    doc.setFontSize(12)
    doc.text("Digital Fee Receipt", 14, 30)
    doc.setFontSize(10)
    doc.text(`Receipt No: ${fee.receipt_no || "PENDING"}`, 14, 42)
    doc.text(`Student: ${fee.students?.full_name || ""} (Roll: ${fee.students?.roll_number || ""})`, 14, 50)
    doc.text(`Class: ${fee.students?.class_name || ""}`, 14, 58)
    doc.text(`Term: ${fee.term_name}`, 14, 66)
    doc.text(`Amount: Rs. ${fee.amount}`, 14, 74)
    doc.text(`Status: ${fee.status}`, 14, 82)
    doc.save(`Receipt_${fee.students?.roll_number || "fee"}_${fee.term_name}.pdf`)
  }

  const pendingAmount = fees.filter((f) => f.status !== "Paid").reduce((s, f) => s + Number(f.amount || 0), 0)
  const newEnquiriesCount = enquiries.filter((e) => e.status === "New").length
  const presentToday = Object.values(attendance).filter((v) => v === "Present").length

  if (!session) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 animate-fade-up">
        <form onSubmit={handleLogin} className="rounded-2xl bg-white p-8 shadow-sm border border-slate-200 space-y-4">
          <h1 className="text-2xl font-extrabold text-slate-900 text-center">School Portal Login</h1>
          <p className="text-xs text-slate-500 text-center">Admin / Teacher School ID & Password se login karein</p>
          {authError && <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs p-2.5">{authError}</div>}
          <input
            required
            type="email"
            placeholder="School Email / ID"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:outline-none"
          />
          <input
            required
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:outline-none"
          />
          <button type="submit" className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800 transition">
            Sign In
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{school.name} — Admin</h1>
          <p className="text-xs text-slate-500">{session.user.email}</p>
        </div>
        <button
          onClick={() => supabase.auth.signOut()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold hover:bg-slate-100 transition"
        >
          <LogOut className="h-3.5 w-3.5" /> Logout
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-11 w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Students</p>
            <p className="text-2xl font-extrabold text-slate-900">{students.length}</p>
          </div>
        </div>
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">New Enquiries</p>
            <p className="text-2xl font-extrabold text-slate-900">{newEnquiriesCount}</p>
          </div>
        </div>
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Present ({attDate})</p>
            <p className="text-2xl font-extrabold text-slate-900">{presentToday} / {students.length}</p>
          </div>
        </div>
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-11 w-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <IndianRupee className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Pending Fees</p>
            <p className="text-2xl font-extrabold text-slate-900">₹{pendingAmount}</p>
          </div>
        </div>
      </div>

      {msg && (
        <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {msg}
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-6">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === t
                ? "bg-slate-900 text-amber-400 shadow"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            {t === "Settings" && <Settings className="h-3.5 w-3.5" />}
            {t}
          </button>
        ))}
      </div>

      {tab === "Admissions" && (
        <div className="space-y-3">
          {enquiries.length === 0 ? (
            <p className="text-sm text-slate-500">Koi admission enquiry nahi hai.</p>
          ) : (
            enquiries.map((eq) => (
              <div
                key={eq.id}
                className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {eq.student_name}{" "}
                    <span className="text-xs font-mono text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                      {eq.application_no}
                    </span>
                  </p>
                  <p className="text-xs text-slate-600">
                    {eq.class_name} • Parent: {eq.parent_name} • {eq.phone}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={eq.status}
                    onChange={(e) => updateEnquiryStatus(eq.id, e.target.value)}
                    className="rounded-lg border border-slate-300 text-xs px-2 py-1.5 bg-white"
                  >
                    {["New", "Contacted", "Verified", "Admitted"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <a
                    href={getAdmissionWhatsAppUrl({
                      applicationNo: eq.application_no,
                      studentName: eq.student_name,
                      parentName: eq.parent_name,
                      className: eq.class_name,
                      phone: eq.phone,
                    })}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                  </a>
                  <button
                    onClick={() => deleteEnquiry(eq.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "Notices" && (
        <div className="grid gap-6 md:grid-cols-2">
          <form onSubmit={postNotice} className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-3 h-fit">
            <h2 className="font-bold text-lg">Post Instant Notice</h2>
            <input
              required
              placeholder="Notice Title"
              value={noticeForm.title}
              onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={noticeForm.category}
              onChange={(e) => setNoticeForm({ ...noticeForm, category: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {["Exam", "Holiday", "Event", "Urgent"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <textarea
              rows={3}
              placeholder="Details..."
              value={noticeForm.description}
              onChange={(e) => setNoticeForm({ ...noticeForm, description: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setNoticeFile(e.target.files?.[0] || null)}
              className="block text-xs"
            />
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                Publish Notice
              </button>
              {noticeForm.title && (
                <a
                  href={getNoticeShareUrl(noticeForm)}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white inline-flex items-center gap-1"
                >
                  <MessageCircle className="h-4 w-4" /> Share
                </a>
              )}
            </div>
          </form>

          <div className="space-y-3">
            <h2 className="font-bold text-slate-900">Published Notices ({notices.length})</h2>
            {notices.map((n) => (
              <div key={n.id} className="rounded-xl bg-white p-4 border border-slate-200 flex justify-between items-start gap-3">
                <div>
                  <span className="text-[11px] font-semibold bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
                    {n.category}
                  </span>
                  <p className="font-bold text-sm mt-1">{n.title}</p>
                </div>
                <button
                  onClick={() => deleteNotice(n.id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "Students & Results" && (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <form onSubmit={addStudent} className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm space-y-3">
              <h2 className="font-bold">Add Student</h2>
              <input
                required
                placeholder="Full Name"
                value={studentForm.full_name}
                onChange={(e) => setStudentForm({ ...studentForm, full_name: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Roll Number"
                  value={studentForm.roll_number}
                  onChange={(e) => setStudentForm({ ...studentForm, roll_number: e.target.value })}
                  className="rounded-xl border px-3 py-2 text-sm"
                />
                <input
                  required
                  type="date"
                  value={studentForm.dob}
                  onChange={(e) => setStudentForm({ ...studentForm, dob: e.target.value })}
                  className="rounded-xl border px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  placeholder="Class"
                  value={studentForm.class_name}
                  onChange={(e) => setStudentForm({ ...studentForm, class_name: e.target.value })}
                  className="rounded-xl border px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Parent Name"
                  value={studentForm.parent_name}
                  onChange={(e) => setStudentForm({ ...studentForm, parent_name: e.target.value })}
                  className="rounded-xl border px-3 py-2 text-sm"
                />
              </div>
              <input
                required
                placeholder="Parent WhatsApp (10 digits)"
                value={studentForm.parent_phone}
                onChange={(e) => setStudentForm({ ...studentForm, parent_phone: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
              <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                Save Student
              </button>
            </form>

            <form onSubmit={addMarks} className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm space-y-3">
              <h2 className="font-bold">Add Exam Marks</h2>
              <select
                required
                value={markForm.student_id}
                onChange={(e) => setMarkForm({ ...markForm, student_id: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm bg-white"
              >
                <option value="">Select Student</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.roll_number} - {s.full_name}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Exam Name (e.g. Mid-Term)"
                value={markForm.exam_name}
                onChange={(e) => setMarkForm({ ...markForm, exam_name: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Subject"
                value={markForm.subject}
                onChange={(e) => setMarkForm({ ...markForm, subject: e.target.value })}
                className="w-full rounded-xl border px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="number"
                  placeholder="Marks Obtained"
                  value={markForm.marks_obtained}
                  onChange={(e) => setMarkForm({ ...markForm, marks_obtained: e.target.value })}
                  className="rounded-xl border px-3 py-2 text-sm"
                />
                <input
                  required
                  type="number"
                  placeholder="Max Marks"
                  value={markForm.max_marks}
                  onChange={(e) => setMarkForm({ ...markForm, max_marks: e.target.value })}
                  className="rounded-xl border px-3 py-2 text-sm"
                />
              </div>
              <button type="submit" className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-900">
                Save Marks
              </button>
            </form>
          </div>

          <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm">
            <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
              <h2 className="font-bold">Students List ({students.length})</h2>
              <button
                onClick={() =>
                  exportToCsv(
                    "students.csv",
                    ["Roll", "Name", "Class", "DOB", "Parent", "Phone"],
                    students.map((s) => [s.roll_number, s.full_name, s.class_name, s.dob, s.parent_name, s.parent_phone])
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> Export CSV
              </button>
            </div>
            <div className="space-y-2">
              {students.map((s) => (
                <div key={s.id} className="flex items-center justify-between border-t border-slate-100 pt-2 text-sm">
                  <span>
                    <strong>{s.roll_number}</strong> — {s.full_name}{" "}
                    <span className="text-xs text-slate-500">({s.class_name} • {s.parent_phone})</span>
                  </span>
                  <button onClick={() => deleteStudent(s.id)} className="rounded-lg p-1 text-slate-400 hover:text-red-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "Attendance" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium">Date:</label>
              <input
                type="date"
                value={attDate}
                onChange={(e) => setAttDate(e.target.value)}
                className="rounded-xl border bg-white px-3 py-1.5 text-sm"
              />
            </div>
            <button
              onClick={() =>
                exportToCsv(
                  `attendance_${attDate}.csv`,
                  ["Roll", "Name", "Class", "Status"],
                  students.map((s) => [s.roll_number, s.full_name, s.class_name, attendance[s.id] || "Not Marked"])
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-100"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
          {students.map((s) => {
            const st = attendance[s.id]
            return (
              <div key={s.id} className="rounded-2xl bg-white p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <p className="font-bold">
                  {s.full_name} <span className="text-xs text-slate-500">(Roll: {s.roll_number} • {s.class_name})</span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => markAttendance(s.id, "Present")}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${st === "Present" ? "bg-green-600 text-white" : "bg-slate-100 text-slate-700"}`}
                  >
                    Present
                  </button>
                  <button
                    onClick={() => markAttendance(s.id, "Absent")}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold ${st === "Absent" ? "bg-red-600 text-white" : "bg-slate-100 text-slate-700"}`}
                  >
                    Absent
                  </button>
                  {st === "Absent" && (
                    <a
                      href={getAbsentAlertWhatsAppUrl({
                        studentName: s.full_name,
                        parentName: s.parent_name,
                        className: s.class_name,
                        date: attDate,
                        phone: s.parent_phone,
                      })}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1 text-xs font-semibold text-white"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> Absent Alert
                    </a>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {tab === "Fees" && (
        <div className="space-y-4">
          <form onSubmit={addFee} className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm grid gap-3 sm:grid-cols-5 items-end">
            <select
              required
              value={feeForm.student_id}
              onChange={(e) => setFeeForm({ ...feeForm, student_id: e.target.value })}
              className="rounded-xl border px-3 py-2 text-sm bg-white"
            >
              <option value="">Student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.roll_number} - {s.full_name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Term"
              value={feeForm.term_name}
              onChange={(e) => setFeeForm({ ...feeForm, term_name: e.target.value })}
              className="rounded-xl border px-3 py-2 text-sm"
            />
            <input
              required
              type="number"
              placeholder="Amount ₹"
              value={feeForm.amount}
              onChange={(e) => setFeeForm({ ...feeForm, amount: e.target.value })}
              className="rounded-xl border px-3 py-2 text-sm"
            />
            <input
              required
              type="date"
              value={feeForm.due_date}
              onChange={(e) => setFeeForm({ ...feeForm, due_date: e.target.value })}
              className="rounded-xl border px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-xl bg-slate-900 py-2 text-sm font-semibold text-white">
              Add Fee
            </button>
          </form>

          <div className="flex justify-end">
            <button
              onClick={() =>
                exportToCsv(
                  "fees_report.csv",
                  ["Student", "Roll", "Term", "Amount", "Due Date", "Status"],
                  fees.map((f) => [f.students?.full_name, f.students?.roll_number, f.term_name, f.amount, f.due_date, f.status])
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-100"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" /> Export Fees CSV
            </button>
          </div>

          {fees.map((f) => (
            <div key={f.id} className="rounded-2xl bg-white p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold">
                  {f.students?.full_name} — ₹{f.amount} ({f.term_name})
                </p>
                <p className="text-xs text-slate-600">
                  Due: {f.due_date} • Status:{" "}
                  <span className={f.status === "Paid" ? "text-green-700 font-semibold" : "text-amber-700 font-semibold"}>
                    {f.status}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {f.status !== "Paid" && (
                  <>
                    <button
                      onClick={() => setQrFee(f)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <QrCode className="h-3.5 w-3.5" /> UPI QR
                    </button>
                    <a
                      href={getFeeReminderWhatsAppUrl({
                        studentName: f.students?.full_name,
                        parentName: f.students?.parent_name,
                        termName: f.term_name,
                        amount: f.amount,
                        dueDate: f.due_date,
                        phone: f.students?.parent_phone,
                      })}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> Reminder
                    </a>
                    <button
                      onClick={() => markFeePaid(f)}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-900"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Paid
                    </button>
                  </>
                )}
                <button
                  onClick={() => downloadFeeReceipt(f)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold"
                >
                  <Download className="h-3.5 w-3.5" /> Receipt
                </button>
                <button onClick={() => deleteFee(f.id)} className="rounded-lg p-1.5 text-slate-400 hover:text-red-600">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}

          {qrFee && (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setQrFee(null)}>
              <div className="rounded-2xl bg-white p-6 text-center space-y-3 max-w-xs w-full" onClick={(e) => e.stopPropagation()}>
                <h3 className="font-bold text-slate-900">Scan & Pay ₹{qrFee.amount}</h3>
                <div className="flex justify-center p-2 bg-white">
                  <QRCodeSVG value={getLiveUpiLink(qrFee)} size={180} />
                </div>
                <p className="text-xs text-slate-500">UPI ID: {school.upi_id || school.upiId}</p>
                <button onClick={() => setQrFee(null)} className="w-full rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white">
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "Settings" && (
        <form onSubmit={saveSettings} className="max-w-2xl rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-900">White-Label School Settings</h2>
          <p className="text-xs text-slate-500">
            Yahan se koi bhi school bina code touch kiye apna naam, address, map location, WhatsApp aur UPI ID update kar sakta hai.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-600">School Name</label>
              <input
                required
                value={settingsForm.name}
                onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Tagline</label>
              <input
                value={settingsForm.tagline}
                onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Phone</label>
              <input
                value={settingsForm.phone}
                onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">WhatsApp (91XXXXXXXXXX)</label>
              <input
                value={settingsForm.whatsapp}
                onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value })}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Email</label>
              <input
                value={settingsForm.email}
                onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">UPI ID</label>
              <input
                value={settingsForm.upi_id}
                onChange={(e) => setSettingsForm({ ...settingsForm, upi_id: e.target.value })}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Full Address</label>
            <input
              value={settingsForm.address}
              onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
              className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-600">Google Map Location Query</label>
              <input
                placeholder="e.g. Ujjain, Madhya Pradesh"
                value={settingsForm.map_query}
                onChange={(e) => setSettingsForm({ ...settingsForm, map_query: e.target.value })}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">School Timings</label>
              <input
                value={settingsForm.timings}
                onChange={(e) => setSettingsForm({ ...settingsForm, timings: e.target.value })}
                className="mt-1 w-full rounded-xl border px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button type="submit" className="rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-slate-800 transition">
            Save School Settings Live
          </button>
        </form>
      )}
    </div>
  )
}