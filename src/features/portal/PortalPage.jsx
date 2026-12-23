import { useEffect, useState } from "react"
import { LogOut, MessageCircle, Download, QrCode, CheckCircle2 } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { jsPDF } from "jspdf"
import { supabase } from "../../lib/supabase"
import { schoolConfig } from "../../lib/schoolConfig"
import {
  buildUpiLink,
  getAbsentAlertWhatsAppUrl,
  getAdmissionWhatsAppUrl,
  getFeeReminderWhatsAppUrl,
  getNoticeShareUrl,
} from "../../services/notifications"

const tabs = ["Admissions", "Notices", "Students & Results", "Attendance", "Fees"]

export default function PortalPage() {
  const [session, setSession] = useState(null)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [authError, setAuthError] = useState("")
  const [tab, setTab] = useState("Admissions")

  const [enquiries, setEnquiries] = useState([])
  const [students, setStudents] = useState([])
  const [fees, setFees] = useState([])
  const [attendance, setAttendance] = useState({})
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10))
  const [qrFee, setQrFee] = useState(null)

  const [noticeForm, setNoticeForm] = useState({ title: "", category: "Event", description: "" })
  const [noticeFile, setNoticeFile] = useState(null)
  const [studentForm, setStudentForm] = useState({ full_name: "", roll_number: "", dob: "", class_name: "Class 1", parent_name: "", parent_phone: "" })
  const [markForm, setMarkForm] = useState({ student_id: "", exam_name: "Mid-Term", subject: "", marks_obtained: "", max_marks: 100 })
  const [feeForm, setFeeForm] = useState({ student_id: "", term_name: "Term 1", amount: "", due_date: "" })
  const [msg, setMsg] = useState("")

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) loadAll()
  }, [session, attDate])

  async function loadAll() {
    const [{ data: eq }, { data: st }, { data: fe }, { data: at }] = await Promise.all([
      supabase.from("admission_enquiries").select("*").order("created_at", { ascending: false }),
      supabase.from("students").select("*").order("roll_number"),
      supabase.from("fees").select("*, students(*)").order("created_at", { ascending: false }),
      supabase.from("attendance_logs").select("*").eq("attendance_date", attDate),
    ])
    setEnquiries(eq || [])
    setStudents(st || [])
    setFees(fe || [])
    const map = {}
    ;(at || []).forEach((r) => { map[r.student_id] = r.status })
    setAttendance(map)
  }

  async function handleLogin(e) {
    e.preventDefault()
    setAuthError("")
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setAuthError(error.message)
  }

  function flash(text) {
    setMsg(text)
    setTimeout(() => setMsg(""), 3000)
  }

  async function updateEnquiryStatus(id, status) {
    await supabase.from("admission_enquiries").update({ status }).eq("id", id)
    loadAll()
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
      flash("Notice published live!")
    } else flash(error.message)
  }

  async function addStudent(e) {
    e.preventDefault()
    const { error } = await supabase.from("students").insert([studentForm])
    if (!error) {
      setStudentForm({ full_name: "", roll_number: "", dob: "", class_name: "Class 1", parent_name: "", parent_phone: "" })
      loadAll()
      flash("Student added!")
    } else flash(error.message)
  }

  async function addMarks(e) {
    e.preventDefault()
    const { error } = await supabase.from("results").insert([{
      ...markForm,
      marks_obtained: Number(markForm.marks_obtained),
      max_marks: Number(markForm.max_marks),
    }])
    if (!error) {
      setMarkForm({ ...markForm, subject: "", marks_obtained: "" })
      flash("Marks saved!")
    } else flash(error.message)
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
    } else flash(error.message)
  }

  async function markFeePaid(fee) {
    const receipt_no = fee.receipt_no || `RCP-${Date.now().toString().slice(-6)}`
    await supabase.from("fees").update({
      status: "Paid",
      paid_amount: fee.amount,
      receipt_no,
      paid_at: new Date().toISOString(),
    }).eq("id", fee.id)
    loadAll()
    flash("Fee marked Paid!")
  }

  function downloadFeeReceipt(fee) {
    const doc = new jsPDF()
    doc.setFontSize(18)
    doc.text(schoolConfig.name, 14, 20)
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

  if (!session) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <form onSubmit={handleLogin} className="rounded-2xl bg-white p-8 shadow-sm border border-slate-200 space-y-4">
          <h1 className="text-2xl font-bold text-slate-900 text-center">School Portal Login</h1>
          <p className="text-xs text-slate-500 text-center">Admin / Teacher account se login karein</p>
          {authError && <div className="rounded bg-red-50 text-red-700 text-xs p-2">{authError}</div>}
          <input required type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input required type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <button type="submit" className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">
            Sign In
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="text-xs text-slate-500">{session.user.email}</p>
        </div>
        <button onClick={() => supabase.auth.signOut()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-100">
          <LogOut className="h-3.5 w-3.5" /> Logout
        </button>
      </div>

      {msg && <div className="mb-4 rounded-lg bg-green-50 border border-green-200 px-4 py-2 text-sm text-green-800">{msg}</div>}

      <div className="flex flex-wrap gap-2 mb-6">
        {tabs.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === t ? "bg-slate-900 text-amber-400" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === "Admissions" && (
        <div className="space-y-3">
          {enquiries.length === 0 ? <p className="text-sm text-slate-500">Koi admission enquiry nahi hai.</p> : enquiries.map((eq) => (
            <div key={eq.id} className="rounded-xl bg-white p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-slate-900">{eq.student_name} <span className="text-xs font-mono text-amber-700 bg-amber-50 px-2 py-0.5 rounded">{eq.application_no}</span></p>
                <p className="text-xs text-slate-600">{eq.class_name} • Parent: {eq.parent_name} • {eq.phone}</p>
              </div>
              <div className="flex items-center gap-2">
                <select value={eq.status} onChange={(e) => updateEnquiryStatus(eq.id, e.target.value)}
                  className="rounded border border-slate-300 text-xs px-2 py-1.5 bg-white">
                  {["New", "Contacted", "Verified", "Admitted"].map((s) => <option key={s}>{s}</option>)}
                </select>
                <a href={getAdmissionWhatsAppUrl({ applicationNo: eq.application_no, studentName: eq.student_name, parentName: eq.parent_name, className: eq.class_name, phone: eq.phone })}
                  target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded bg-green-600 px-3 py-1.5 text-xs font-semibold text-white">
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "Notices" && (
        <form onSubmit={postNotice} className="max-w-xl rounded-xl bg-white p-6 border border-slate-200 space-y-3">
          <h2 className="font-bold text-lg">Post Instant Notice</h2>
          <input required placeholder="Notice Title" value={noticeForm.title} onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <select value={noticeForm.category} onChange={(e) => setNoticeForm({ ...noticeForm, category: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white">
            {["Exam", "Holiday", "Event", "Urgent"].map((c) => <option key={c}>{c}</option>)}
          </select>
          <textarea rows={3} placeholder="Details..." value={noticeForm.description} onChange={(e) => setNoticeForm({ ...noticeForm, description: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <div>
            <label className="text-xs text-slate-600">Attach PDF (Optional):</label>
            <input type="file" accept="application/pdf" onChange={(e) => setNoticeFile(e.target.files?.[0] || null)} className="block mt-1 text-xs" />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Publish Notice</button>
            {noticeForm.title && (
              <a href={getNoticeShareUrl(noticeForm)} target="_blank" rel="noreferrer"
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white inline-flex items-center gap-1">
                <MessageCircle className="h-4 w-4" /> Share on WhatsApp
              </a>
            )}
          </div>
        </form>
      )}

      {tab === "Students & Results" && (
        <div className="grid gap-6 md:grid-cols-2">
          <form onSubmit={addStudent} className="rounded-xl bg-white p-5 border border-slate-200 space-y-3">
            <h2 className="font-bold">Add Student</h2>
            <input required placeholder="Full Name" value={studentForm.full_name} onChange={(e) => setStudentForm({ ...studentForm, full_name: e.target.value })} className="w-full rounded border px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="Roll Number (e.g. 101)" value={studentForm.roll_number} onChange={(e) => setStudentForm({ ...studentForm, roll_number: e.target.value })} className="rounded border px-3 py-2 text-sm" />
              <input required type="date" value={studentForm.dob} onChange={(e) => setStudentForm({ ...studentForm, dob: e.target.value })} className="rounded border px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="Class" value={studentForm.class_name} onChange={(e) => setStudentForm({ ...studentForm, class_name: e.target.value })} className="rounded border px-3 py-2 text-sm" />
              <input required placeholder="Parent Name" value={studentForm.parent_name} onChange={(e) => setStudentForm({ ...studentForm, parent_name: e.target.value })} className="rounded border px-3 py-2 text-sm" />
            </div>
            <input required placeholder="Parent WhatsApp (10 digits)" value={studentForm.parent_phone} onChange={(e) => setStudentForm({ ...studentForm, parent_phone: e.target.value })} className="w-full rounded border px-3 py-2 text-sm" />
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Save Student</button>
          </form>

          <form onSubmit={addMarks} className="rounded-xl bg-white p-5 border border-slate-200 space-y-3">
            <h2 className="font-bold">Add Exam Marks</h2>
            <select required value={markForm.student_id} onChange={(e) => setMarkForm({ ...markForm, student_id: e.target.value })} className="w-full rounded border px-3 py-2 text-sm bg-white">
              <option value="">Select Student</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.roll_number} - {s.full_name}</option>)}
            </select>
            <input required placeholder="Exam Name (e.g. Mid-Term)" value={markForm.exam_name} onChange={(e) => setMarkForm({ ...markForm, exam_name: e.target.value })} className="w-full rounded border px-3 py-2 text-sm" />
            <input required placeholder="Subject (e.g. Maths)" value={markForm.subject} onChange={(e) => setMarkForm({ ...markForm, subject: e.target.value })} className="w-full rounded border px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input required type="number" placeholder="Marks Obtained" value={markForm.marks_obtained} onChange={(e) => setMarkForm({ ...markForm, marks_obtained: e.target.value })} className="rounded border px-3 py-2 text-sm" />
              <input required type="number" placeholder="Max Marks" value={markForm.max_marks} onChange={(e) => setMarkForm({ ...markForm, max_marks: e.target.value })} className="rounded border px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-900">Save Marks</button>
          </form>
        </div>
      )}

      {tab === "Attendance" && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium">Date:</label>
            <input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} className="rounded border bg-white px-3 py-1.5 text-sm" />
          </div>
          {students.map((s) => {
            const st = attendance[s.id]
            return (
              <div key={s.id} className="rounded-xl bg-white p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold">{s.full_name} <span className="text-xs text-slate-500">(Roll: {s.roll_number} • {s.class_name})</span></p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => markAttendance(s.id, "Present")}
                    className={`rounded px-3 py-1 text-xs font-semibold ${st === "Present" ? "bg-green-600 text-white" : "bg-slate-100 text-slate-700"}`}>Present</button>
                  <button onClick={() => markAttendance(s.id, "Absent")}
                    className={`rounded px-3 py-1 text-xs font-semibold ${st === "Absent" ? "bg-red-600 text-white" : "bg-slate-100 text-slate-700"}`}>Absent</button>
                  {st === "Absent" && (
                    <a href={getAbsentAlertWhatsAppUrl({ studentName: s.full_name, parentName: s.parent_name, className: s.class_name, date: attDate, phone: s.parent_phone })}
                      target="_blank" rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded bg-green-600 px-3 py-1 text-xs font-semibold text-white">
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
        <div className="space-y-6">
          <form onSubmit={addFee} className="rounded-xl bg-white p-5 border border-slate-200 grid gap-3 sm:grid-cols-5 items-end">
            <select required value={feeForm.student_id} onChange={(e) => setFeeForm({ ...feeForm, student_id: e.target.value })} className="rounded border px-3 py-2 text-sm bg-white">
              <option value="">Student</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.roll_number} - {s.full_name}</option>)}
            </select>
            <input required placeholder="Term (e.g. Term 1)" value={feeForm.term_name} onChange={(e) => setFeeForm({ ...feeForm, term_name: e.target.value })} className="rounded border px-3 py-2 text-sm" />
            <input required type="number" placeholder="Amount ₹" value={feeForm.amount} onChange={(e) => setFeeForm({ ...feeForm, amount: e.target.value })} className="rounded border px-3 py-2 text-sm" />
            <input required type="date" value={feeForm.due_date} onChange={(e) => setFeeForm({ ...feeForm, due_date: e.target.value })} className="rounded border px-3 py-2 text-sm" />
            <button type="submit" className="rounded-lg bg-slate-900 py-2 text-sm font-semibold text-white">Add Fee</button>
          </form>

          {fees.map((f) => (
            <div key={f.id} className="rounded-xl bg-white p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold">{f.students?.full_name} — ₹{f.amount} ({f.term_name})</p>
                <p className="text-xs text-slate-600">Due: {f.due_date} • Status: <span className={f.status === "Paid" ? "text-green-700 font-semibold" : "text-amber-700 font-semibold"}>{f.status}</span></p>
              </div>
              <div className="flex flex-wrap gap-2">
                {f.status !== "Paid" && (
                  <>
                    <button onClick={() => setQrFee(f)} className="inline-flex items-center gap-1 rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white">
                      <QrCode className="h-3.5 w-3.5" /> UPI QR
                    </button>
                    <a href={getFeeReminderWhatsAppUrl({ studentName: f.students?.full_name, parentName: f.students?.parent_name, termName: f.term_name, amount: f.amount, dueDate: f.due_date, phone: f.students?.parent_phone })}
                      target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded bg-green-600 px-3 py-1.5 text-xs font-semibold text-white">
                      <MessageCircle className="h-3.5 w-3.5" /> Reminder
                    </a>
                    <button onClick={() => markFeePaid(f)} className="inline-flex items-center gap-1 rounded bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-900">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark Paid
                    </button>
                  </>
                )}
                <button onClick={() => downloadFeeReceipt(f)} className="inline-flex items-center gap-1 rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold">
                  <Download className="h-3.5 w-3.5" /> Receipt PDF
                </button>
              </div>
            </div>
          ))}

          {qrFee && (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setQrFee(null)}>
              <div className="rounded-2xl bg-white p-6 text-center space-y-3 max-w-xs w-full" onClick={(e) => e.stopPropagation()}>
                <h3 className="font-bold text-slate-900">Scan & Pay ₹{qrFee.amount}</h3>
                <div className="flex justify-center p-2 bg-white">
                  <QRCodeSVG value={buildUpiLink({ amount: qrFee.amount, studentName: qrFee.students?.full_name || "Student", termName: qrFee.term_name })} size={180} />
                </div>
                <p className="text-xs text-slate-500">UPI ID: {schoolConfig.upiId}</p>
                <button onClick={() => setQrFee(null)} className="w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white">Close</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}