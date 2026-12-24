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
  ChevronLeft,
  ChevronRight,
  Calendar,
  Camera,
  UserCheck,
} from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"
import { supabase } from "../../lib/supabase"
import { useSchool } from "../../context/SchoolContext"
import { formatDateIN, shiftDateISO } from "../../lib/dateFormat"
import {
  buildUpiLink,
  getAbsentAlertWhatsAppUrl,
  getAdmissionWhatsAppUrl,
  getFeeReminderWhatsAppUrl,
  getNoticeShareUrl,
} from "../../services/notifications"

const tabs = ["Admissions", "Notices", "Students & Results", "Exams", "Attendance", "Fees", "Settings"]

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

function makeSecurityCode(fee) {
  const raw = `${fee.receipt_no || "RCP"}|${fee.students?.roll_number || "0"}|${fee.amount}|${fee.term_name}`
  let h = 2166136261
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return `VER-${(h >>> 0).toString(16).toUpperCase().padStart(8, "0")}`
}

function loadImageAsDataUrl(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null)
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas")
        canvas.width = img.width
        canvas.height = img.height
        canvas.getContext("2d").drawImage(img, 0, 0)
        resolve(canvas.toDataURL("image/png"))
      } catch {
        resolve(null)
      }
    }
    img.onerror = () => resolve(null)
    img.src = url
  })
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
  const [exams, setExams] = useState([])
  const [fees, setFees] = useState([])
  const [attendance, setAttendance] = useState({})
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10))
  const [classFilter, setClassFilter] = useState("All")
  const [qrFee, setQrFee] = useState(null)
  const [admitModal, setAdmitModal] = useState(null)
  const [admitForm, setAdmitForm] = useState({ roll_number: "", dob: "", class_name: "" })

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
  const [examForm, setExamForm] = useState({
    exam_name: "Mid-Term",
    class_name: "Class 10",
    subject: "",
    exam_date: "",
    exam_time: "9:00 AM - 12:00 PM",
    room: "Room 1",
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
    authority_name: "Principal",
    logo_url: "",
    signature_url: "",
    wa_admission_template: "",
    wa_fee_template: "",
    wa_absent_template: "",
    wa_notice_template: "",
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
      authority_name: school.authority_name || "Principal",
      logo_url: school.logo_url || "",
      signature_url: school.signature_url || "",
      wa_admission_template:
        school.wa_admission_template ||
        "Namaste {parent_name} ji! {school_name} me {student_name} ({class_name}) ka admission form receive ho gaya hai. Application No: *{application_no}*.",
      wa_fee_template:
        school.wa_fee_template ||
        "Namaste {parent_name} ji, {school_name}: {student_name} ki {term_name} fee ₹{amount} pending hai (Due: {due_date}). Pay via UPI: {upi_link}",
      wa_absent_template:
        "Alert ({school_name}): Namaste {parent_name} ji, {student_name} ({class_name}) aaj ({date}) school me ABSENT hai. Kripya wajah batayein.",
      wa_notice_template:
        "*{school_name} - {category} Notice*\n\n*{title}*\n{description}",
    })
  }, [school])

  async function loadAll() {
    const [{ data: eq }, { data: no }, { data: st }, { data: ex }, { data: fe }, { data: at }] = await Promise.all([
      supabase.from("admission_enquiries").select("*").order("created_at", { ascending: false }),
      supabase.from("notices").select("*").order("created_at", { ascending: false }),
      supabase.from("students").select("*").order("class_name").order("roll_number"),
      supabase.from("exam_schedules").select("*").order("exam_date"),
      supabase.from("fees").select("*, students(*)").order("created_at", { ascending: false }),
      supabase.from("attendance_logs").select("*").eq("attendance_date", attDate),
    ])
    setEnquiries(eq || [])
    setNotices(no || [])
    setStudents(st || [])
    setExams(ex || [])
    setFees(fe || [])
    const map = {}
    ;(at || []).forEach((r) => {
      map[r.student_id] = r.status
    })
    setAttendance(map)
  }

  function flash(text) {
    setMsg(text)
    setTimeout(() => setMsg(""), 3500)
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

  function openAdmit(eq) {
    setAdmitModal(eq)
    setAdmitForm({ roll_number: "", dob: eq.dob || "", class_name: eq.class_name || "Class 1" })
  }

  async function confirmDirectAdmit(e) {
    e.preventDefault()
    if (!admitModal) return
    const { error: stErr } = await supabase.from("students").insert([
      {
        full_name: admitModal.student_name,
        roll_number: admitForm.roll_number.trim(),
        dob: admitForm.dob,
        class_name: admitForm.class_name,
        parent_name: admitModal.parent_name,
        parent_phone: admitModal.phone,
      },
    ])
    if (stErr) {
      flash(stErr.message)
      return
    }
    await supabase.from("admission_enquiries").update({ status: "Admitted" }).eq("id", admitModal.id)
    setAdmitModal(null)
    loadAll()
    flash(`${admitModal.student_name} admitted directly to ${admitForm.class_name}!`)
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
    } else flash(error.message)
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
        class_name: studentForm.class_name,
        parent_name: "",
        parent_phone: "",
      })
      loadAll()
      flash("Student saved!")
    } else flash(error.message)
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
    } else flash(error.message)
  }

  async function addExam(e) {
    e.preventDefault()
    const { error } = await supabase.from("exam_schedules").insert([examForm])
    if (!error) {
      setExamForm({ ...examForm, subject: "", exam_date: "" })
      loadAll()
      flash("Exam scheduled!")
    } else flash(error.message)
  }

  async function deleteExam(id) {
    await supabase.from("exam_schedules").delete().eq("id", id)
    loadAll()
    flash("Exam removed")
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
    await supabase
      .from("fees")
      .update({ status: "Paid", paid_amount: fee.amount, receipt_no, paid_at: new Date().toISOString() })
      .eq("id", fee.id)
    loadAll()
    flash("Fee marked Paid!")
  }

  async function deleteFee(id) {
    await supabase.from("fees").delete().eq("id", id)
    loadAll()
    flash("Fee deleted")
  }

  async function uploadAsset(file, field) {
    if (!file) return
    const fileName = `${field}_${Date.now()}_${file.name.replace(/\s+/g, "_")}`
    const { error: upErr } = await supabase.storage.from("school-assets").upload(fileName, file)
    if (upErr) {
      flash(upErr.message)
      return
    }
    const { data } = supabase.storage.from("school-assets").getPublicUrl(fileName)
    setSettingsForm((prev) => ({ ...prev, [field]: data.publicUrl }))
    flash(`${field === "signature_url" ? "Signature" : "Logo"} uploaded! Click Save Settings to apply.`)
  }

  async function saveSettings(e) {
    e.preventDefault()
    const { error } = await supabase
      .from("school_settings")
      .upsert({ slug: "default", ...settingsForm, updated_at: new Date().toISOString() }, { onConflict: "slug" })
    if (!error) {
      await refreshSchool()
      flash("School Settings, Signature & WhatsApp Templates saved live!")
    } else flash(error.message)
  }

  async function downloadFeeReceipt(fee) {
    const doc = new jsPDF()
    const receiptNo = fee.receipt_no || "PENDING"
    const secCode = makeSecurityCode(fee)
    const [logoData, sigData] = await Promise.all([
      loadImageAsDataUrl(school.logo_url),
      loadImageAsDataUrl(school.signature_url),
    ])

    // Header Banner
    doc.setFillColor(15, 23, 42)
    doc.rect(0, 0, 210, 36, "F")
    if (logoData) {
      doc.addImage(logoData, "PNG", 14, 7, 20, 20)
    }
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(17)
    doc.text(school.name, logoData ? 40 : 14, 17)
    doc.setFontSize(9)
    doc.setTextColor(203, 213, 225)
    doc.text(`${school.address}  |  Ph: ${school.phone}`, logoData ? 40 : 14, 25)
    doc.setTextColor(251, 191, 36)
    doc.setFontSize(10)
    doc.text("OFFICIAL FEE RECEIPT", 150, 17)
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(9)
    doc.text(`No: ${receiptNo}`, 150, 25)

    // Student & Receipt Meta
    doc.setTextColor(15, 23, 42)
    doc.setFontSize(10)
    doc.text(`Student Name: ${fee.students?.full_name || "-"}`, 14, 50)
    doc.text(`Roll Number: ${fee.students?.roll_number || "-"}`, 14, 57)
    doc.text(`Class: ${fee.students?.class_name || "-"}`, 14, 64)
    doc.text(`Parent: ${fee.students?.parent_name || "-"}`, 14, 71)

    doc.text(`Due Date: ${formatDateIN(fee.due_date)}`, 130, 50)
    doc.text(`Paid Date: ${fee.paid_at ? formatDateIN(fee.paid_at) : "Unpaid"}`, 130, 57)
    doc.text(`Status: ${fee.status.toUpperCase()}`, 130, 64)
    doc.text(`Security Code: ${secCode}`, 130, 71)

    // Fee Breakdown Table
    autoTable(doc, {
      startY: 82,
      head: [["Description / Term", "Amount (INR)", "Paid (INR)", "Status"]],
      body: [[fee.term_name, `Rs. ${fee.amount}`, `Rs. ${fee.status === "Paid" ? fee.amount : 0}`, fee.status]],
      headStyles: { fillColor: [15, 23, 42] },
    })

    const y = doc.lastAutoTable.finalY + 14

    // Security Watermark / Verification Box
    doc.setDrawColor(203, 213, 225)
    doc.setFillColor(248, 250, 252)
    doc.roundedRect(14, y, 110, 24, 2, 2, "FD")
    doc.setFontSize(8)
    doc.setTextColor(71, 85, 105)
    doc.text("VERIFICATION & SECURITY", 18, y + 7)
    doc.setFontSize(9)
    doc.setTextColor(15, 23, 42)
    doc.text(`Receipt ID: ${receiptNo}  •  Code: ${secCode}`, 18, y + 14)
    doc.setFontSize(7.5)
    doc.setTextColor(100, 116, 139)
    doc.text("Tamper-evident digital receipt. Match code with school records.", 18, y + 20)

    // Authorized Signature Block
    if (sigData) {
      doc.addImage(sigData, "PNG", 145, y - 2, 42, 16)
    }
    doc.setDrawColor(15, 23, 42)
    doc.line(140, y + 16, 194, y + 16)
    doc.setFontSize(9)
    doc.setTextColor(15, 23, 42)
    doc.text(school.authority_name || "Principal", 167, y + 22, { align: "center" })
    doc.setFontSize(7.5)
    doc.setTextColor(100, 116, 139)
    doc.text("Authorized Signatory", 167, y + 27, { align: "center" })

    // Stamp if Paid
    if (fee.status === "Paid") {
      doc.setDrawColor(22, 163, 74)
      doc.setTextColor(22, 163, 74)
      doc.setFontSize(14)
      doc.roundedRect(145, y + 36, 40, 12, 2, 2, "S")
      doc.text("PAID", 165, y + 44, { align: "center" })
    }

    doc.save(`Receipt_${fee.students?.roll_number || "fee"}_${receiptNo}.pdf`)
  }

  // Class-wise counts & grouping
  const classCounts = students.reduce((acc, s) => {
    acc[s.class_name] = (acc[s.class_name] || 0) + 1
    return acc
  }, {})
  const classNames = Object.keys(classCounts).sort()
  const filteredStudents = classFilter === "All" ? students : students.filter((s) => s.class_name === classFilter)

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
          <input required type="email" placeholder="School Email / ID" value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:outline-none" />
          <input required type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-amber-500 focus:outline-none" />
          <button type="submit" className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800 transition">Sign In</button>
        </form>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          {school.logo_url && <img src={school.logo_url} alt="Logo" className="h-11 w-11 rounded-xl object-cover border border-slate-200" />}
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">{school.name} — Admin</h1>
            <p className="text-xs text-slate-500">{session.user.email}</p>
          </div>
        </div>
        <button onClick={() => supabase.auth.signOut()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold hover:bg-slate-100 transition">
          <LogOut className="h-3.5 w-3.5" /> Logout
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-11 w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Users className="h-5 w-5" /></div>
          <div><p className="text-xs text-slate-500">Total Students</p><p className="text-2xl font-extrabold text-slate-900">{students.length}</p></div>
        </div>
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><UserPlus className="h-5 w-5" /></div>
          <div><p className="text-xs text-slate-500">New Enquiries</p><p className="text-2xl font-extrabold text-slate-900">{newEnquiriesCount}</p></div>
        </div>
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><CalendarCheck className="h-5 w-5" /></div>
          <div><p className="text-xs text-slate-500">Present ({formatDateIN(attDate)})</p><p className="text-2xl font-extrabold text-slate-900">{presentToday} / {students.length}</p></div>
        </div>
        <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="h-11 w-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center"><IndianRupee className="h-5 w-5" /></div>
          <div><p className="text-xs text-slate-500">Pending Fees</p><p className="text-2xl font-extrabold text-slate-900">₹{pendingAmount}</p></div>
        </div>
      </div>

      {msg && <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-medium text-emerald-800">{msg}</div>}

      <div className="flex flex-wrap gap-2 mb-6">
        {tabs.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition ${tab === t ? "bg-slate-900 text-amber-400 shadow" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"}`}>
            {t === "Settings" && <Settings className="h-3.5 w-3.5" />}
            {t === "Exams" && <Calendar className="h-3.5 w-3.5" />}
            {t}
          </button>
        ))}
      </div>

      {/* ADMISSIONS TAB */}
      {tab === "Admissions" && (
        <div className="space-y-3">
          {enquiries.length === 0 ? <p className="text-sm text-slate-500">Koi admission enquiry nahi hai.</p> : enquiries.map((eq) => (
            <div key={eq.id} className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-slate-900">
                  {eq.student_name}{" "}
                  <span className="text-xs font-mono text-amber-700 bg-amber-50 px-2 py-0.5 rounded">{eq.application_no}</span>
                </p>
                <p className="text-xs text-slate-600">
                  {eq.class_name} • Parent: {eq.parent_name} • {eq.phone} • {formatDateIN(eq.created_at)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {eq.status !== "Admitted" && (
                  <button onClick={() => openAdmit(eq)} className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700">
                    <UserCheck className="h-3.5 w-3.5" /> Admit Student
                  </button>
                )}
                <select value={eq.status} onChange={(e) => updateEnquiryStatus(eq.id, e.target.value)}
                  className="rounded-lg border border-slate-300 text-xs px-2 py-1.5 bg-white">
                  {["New", "Contacted", "Verified", "Admitted"].map((s) => <option key={s}>{s}</option>)}
                </select>
                <a href={getAdmissionWhatsAppUrl({ applicationNo: eq.application_no, studentName: eq.student_name, parentName: eq.parent_name, className: eq.class_name, phone: eq.phone, school })}
                  target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white">
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
                <button onClick={() => deleteEnquiry(eq.id)} className="rounded-lg p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* NOTICES TAB */}
      {tab === "Notices" && (
        <div className="grid gap-6 md:grid-cols-2">
          <form onSubmit={postNotice} className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-3 h-fit">
            <h2 className="font-bold text-lg">Post Instant Notice</h2>
            <input required placeholder="Notice Title" value={noticeForm.title} onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <select value={noticeForm.category} onChange={(e) => setNoticeForm({ ...noticeForm, category: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white">
              {["Exam", "Holiday", "Event", "Urgent"].map((c) => <option key={c}>{c}</option>)}
            </select>
            <textarea rows={3} placeholder="Details..." value={noticeForm.description} onChange={(e) => setNoticeForm({ ...noticeForm, description: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
            <input type="file" accept="application/pdf" onChange={(e) => setNoticeFile(e.target.files?.[0] || null)} className="block text-xs" />
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Publish Notice</button>
              {noticeForm.title && (
                <a href={getNoticeShareUrl({ ...noticeForm, school })} target="_blank" rel="noreferrer"
                  className="rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white inline-flex items-center gap-1">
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
                  <span className="text-[11px] font-semibold bg-amber-100 text-amber-800 px-2 py-0.5 rounded">{n.category}</span>
                  <span className="ml-2 text-[11px] text-slate-400">{formatDateIN(n.created_at)}</span>
                  <p className="font-bold text-sm mt-1">{n.title}</p>
                </div>
                <button onClick={() => deleteNotice(n.id)} className="rounded-lg p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STUDENTS & RESULTS TAB */}
      {tab === "Students & Results" && (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <form onSubmit={addStudent} className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm space-y-3">
              <h2 className="font-bold">Add Student</h2>
              <input required placeholder="Full Name" value={studentForm.full_name} onChange={(e) => setStudentForm({ ...studentForm, full_name: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="Roll Number" value={studentForm.roll_number} onChange={(e) => setStudentForm({ ...studentForm, roll_number: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
                <input required type="date" value={studentForm.dob} onChange={(e) => setStudentForm({ ...studentForm, dob: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="Class (e.g. Class 10)" value={studentForm.class_name} onChange={(e) => setStudentForm({ ...studentForm, class_name: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
                <input required placeholder="Parent Name" value={studentForm.parent_name} onChange={(e) => setStudentForm({ ...studentForm, parent_name: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
              </div>
              <input required placeholder="Parent WhatsApp (10 digits)" value={studentForm.parent_phone} onChange={(e) => setStudentForm({ ...studentForm, parent_phone: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
              <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Save Student</button>
            </form>

            <form onSubmit={addMarks} className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm space-y-3">
              <h2 className="font-bold">Add Exam Marks</h2>
              <select required value={markForm.student_id} onChange={(e) => setMarkForm({ ...markForm, student_id: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm bg-white">
                <option value="">Select Student</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.class_name} | Roll {s.roll_number} - {s.full_name}</option>)}
              </select>
              <input required placeholder="Exam Name (e.g. Mid-Term)" value={markForm.exam_name} onChange={(e) => setMarkForm({ ...markForm, exam_name: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
              <input required placeholder="Subject" value={markForm.subject} onChange={(e) => setMarkForm({ ...markForm, subject: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
              <div className="grid grid-cols-2 gap-2">
                <input required type="number" placeholder="Marks Obtained" value={markForm.marks_obtained} onChange={(e) => setMarkForm({ ...markForm, marks_obtained: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
                <input required type="number" placeholder="Max Marks" value={markForm.max_marks} onChange={(e) => setMarkForm({ ...markForm, max_marks: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
              </div>
              <button type="submit" className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-900">Save Marks</button>
            </form>
          </div>

          <div className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm">
            <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
              <h2 className="font-bold">Total Students: {students.length}</h2>
              <button onClick={() => exportToCsv("students.csv", ["Roll", "Name", "Class", "DOB", "Parent", "Phone"], filteredStudents.map((s) => [s.roll_number, s.full_name, s.class_name, formatDateIN(s.dob), s.parent_name, s.parent_phone]))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100">
                <FileSpreadsheet className="h-3.5 w-3.5" /> Export CSV
              </button>
            </div>

            {/* Class-wise Filter Pills with Counts */}
            <div className="flex flex-wrap gap-2 mb-4">
              <button onClick={() => setClassFilter("All")}
                className={`rounded-full px-3 py-1 text-xs font-semibold ${classFilter === "All" ? "bg-slate-900 text-amber-400" : "bg-slate-100 text-slate-700"}`}>
                All ({students.length})
              </button>
              {classNames.map((cn) => (
                <button key={cn} onClick={() => setClassFilter(cn)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${classFilter === cn ? "bg-slate-900 text-amber-400" : "bg-slate-100 text-slate-700"}`}>
                  {cn} ({classCounts[cn]})
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {filteredStudents.map((s) => (
                <div key={s.id} className="flex items-center justify-between border-t border-slate-100 pt-2 text-sm">
                  <span>
                    <strong>{s.roll_number}</strong> — {s.full_name}{" "}
                    <span className="text-xs text-slate-500">({s.class_name} • DOB: {formatDateIN(s.dob)} • {s.parent_phone})</span>
                  </span>
                  <button onClick={() => deleteStudent(s.id)} className="rounded-lg p-1 text-slate-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* EXAMS SCHEDULER TAB */}
      {tab === "Exams" && (
        <div className="grid gap-6 md:grid-cols-2">
          <form onSubmit={addExam} className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-3 h-fit">
            <h2 className="font-bold text-lg">Schedule New Exam</h2>
            <input required placeholder="Exam Name (e.g. Final Exam 2026)" value={examForm.exam_name} onChange={(e) => setExamForm({ ...examForm, exam_name: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="Class" value={examForm.class_name} onChange={(e) => setExamForm({ ...examForm, class_name: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
              <input required placeholder="Subject" value={examForm.subject} onChange={(e) => setExamForm({ ...examForm, subject: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input required type="date" value={examForm.exam_date} onChange={(e) => setExamForm({ ...examForm, exam_date: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
              <input required placeholder="Time (e.g. 9:00 AM - 12:00 PM)" value={examForm.exam_time} onChange={(e) => setExamForm({ ...examForm, exam_time: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
            </div>
            <input placeholder="Room No." value={examForm.room} onChange={(e) => setExamForm({ ...examForm, room: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
            <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Add to Exam Schedule</button>
          </form>

          <div className="space-y-3">
            <h2 className="font-bold text-slate-900">Upcoming Exams ({exams.length})</h2>
            {exams.length === 0 ? <p className="text-sm text-slate-500">Koi exam scheduled nahi hai.</p> : exams.map((ex) => (
              <div key={ex.id} className="rounded-xl bg-white p-4 border border-slate-200 flex justify-between items-center gap-3">
                <div>
                  <p className="font-bold text-sm">{ex.subject} <span className="text-xs bg-amber-100 text-amber-800 px-2 py-0.5 rounded ml-1">{ex.class_name}</span></p>
                  <p className="text-xs text-slate-600 mt-0.5">{ex.exam_name} • <strong>{formatDateIN(ex.exam_date)}</strong> • {ex.exam_time} • {ex.room}</p>
                </div>
                <button onClick={() => deleteExam(ex.id)} className="rounded-lg p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ATTENDANCE TAB (with Left/Right Day Arrows) */}
      {tab === "Attendance" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-1.5 shadow-sm">
              <button onClick={() => setAttDate((d) => shiftDateISO(d, -1))} className="p-1.5 rounded-lg hover:bg-slate-100" title="Previous Day">
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div className="px-2 text-center">
                <p className="text-sm font-bold text-slate-900">{formatDateIN(attDate)}</p>
                <input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} className="text-[11px] text-slate-500 cursor-pointer" />
              </div>
              <button onClick={() => setAttDate((d) => shiftDateISO(d, 1))} className="p-1.5 rounded-lg hover:bg-slate-100" title="Next Day">
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
            <button onClick={() => exportToCsv(`attendance_${attDate}.csv`, ["Roll", "Name", "Class", "Date", "Status"], filteredStudents.map((s) => [s.roll_number, s.full_name, s.class_name, formatDateIN(attDate), attendance[s.id] || "Not Marked"]))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-100">
              <FileSpreadsheet className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={() => setClassFilter("All")} className={`rounded-full px-3 py-1 text-xs font-semibold ${classFilter === "All" ? "bg-slate-900 text-amber-400" : "bg-white border text-slate-700"}`}>All ({students.length})</button>
            {classNames.map((cn) => (
              <button key={cn} onClick={() => setClassFilter(cn)} className={`rounded-full px-3 py-1 text-xs font-semibold ${classFilter === cn ? "bg-slate-900 text-amber-400" : "bg-white border text-slate-700"}`}>
                {cn} ({classCounts[cn]})
              </button>
            ))}
          </div>

          {filteredStudents.map((s) => {
            const st = attendance[s.id]
            return (
              <div key={s.id} className="rounded-2xl bg-white p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <p className="font-bold">{s.full_name} <span className="text-xs text-slate-500">(Roll: {s.roll_number} • {s.class_name})</span></p>
                <div className="flex items-center gap-2">
                  <button onClick={() => markAttendance(s.id, "Present")} className={`rounded-lg px-3 py-1 text-xs font-semibold ${st === "Present" ? "bg-green-600 text-white" : "bg-slate-100 text-slate-700"}`}>Present</button>
                  <button onClick={() => markAttendance(s.id, "Absent")} className={`rounded-lg px-3 py-1 text-xs font-semibold ${st === "Absent" ? "bg-red-600 text-white" : "bg-slate-100 text-slate-700"}`}>Absent</button>
                  {st === "Absent" && (
                    <a href={getAbsentAlertWhatsAppUrl({ studentName: s.full_name, parentName: s.parent_name, className: s.class_name, date: attDate, phone: s.parent_phone, school })}
                      target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1 text-xs font-semibold text-white">
                      <MessageCircle className="h-3.5 w-3.5" /> Absent Alert
                    </a>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* FEES TAB */}
      {tab === "Fees" && (
        <div className="space-y-4">
          <form onSubmit={addFee} className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm grid gap-3 sm:grid-cols-5 items-end">
            <select required value={feeForm.student_id} onChange={(e) => setFeeForm({ ...feeForm, student_id: e.target.value })} className="rounded-xl border px-3 py-2 text-sm bg-white">
              <option value="">Student</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.class_name} | {s.roll_number} - {s.full_name}</option>)}
            </select>
            <input required placeholder="Term" value={feeForm.term_name} onChange={(e) => setFeeForm({ ...feeForm, term_name: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
            <input required type="number" placeholder="Amount ₹" value={feeForm.amount} onChange={(e) => setFeeForm({ ...feeForm, amount: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
            <input required type="date" value={feeForm.due_date} onChange={(e) => setFeeForm({ ...feeForm, due_date: e.target.value })} className="rounded-xl border px-3 py-2 text-sm" />
            <button type="submit" className="rounded-xl bg-slate-900 py-2 text-sm font-semibold text-white">Add Fee</button>
          </form>

          <div className="flex justify-end">
            <button onClick={() => exportToCsv("fees_report.csv", ["Student", "Roll", "Term", "Amount", "Due Date", "Status", "Receipt No"], fees.map((f) => [f.students?.full_name, f.students?.roll_number, f.term_name, f.amount, formatDateIN(f.due_date), f.status, f.receipt_no || "-"]))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-100">
              <FileSpreadsheet className="h-3.5 w-3.5" /> Export Fees CSV
            </button>
          </div>

          {fees.map((f) => (
            <div key={f.id} className="rounded-2xl bg-white p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold">{f.students?.full_name} — ₹{f.amount} ({f.term_name})</p>
                <p className="text-xs text-slate-600">
                  Due: {formatDateIN(f.due_date)} • Status:{" "}
                  <span className={f.status === "Paid" ? "text-green-700 font-semibold" : "text-amber-700 font-semibold"}>{f.status}</span>
                  {f.receipt_no && <span className="ml-2 font-mono text-[11px] text-slate-500">{f.receipt_no}</span>}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {f.status !== "Paid" && (
                  <>
                    <button onClick={() => setQrFee(f)} className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"><QrCode className="h-3.5 w-3.5" /> UPI QR</button>
                    <a href={getFeeReminderWhatsAppUrl({ studentName: f.students?.full_name, parentName: f.students?.parent_name, termName: f.term_name, amount: f.amount, dueDate: f.due_date, phone: f.students?.parent_phone, school })}
                      target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white"><MessageCircle className="h-3.5 w-3.5" /> Reminder</a>
                    <button onClick={() => markFeePaid(f)} className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-900"><CheckCircle2 className="h-3.5 w-3.5" /> Mark Paid</button>
                  </>
                )}
                <button onClick={() => downloadFeeReceipt(f)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold"><Download className="h-3.5 w-3.5" /> Secure Receipt</button>
                <button onClick={() => deleteFee(f.id)} className="rounded-lg p-1.5 text-slate-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}

          {qrFee && (
            <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setQrFee(null)}>
              <div className="rounded-2xl bg-white p-6 text-center space-y-3 max-w-xs w-full" onClick={(e) => e.stopPropagation()}>
                <h3 className="font-bold text-slate-900">Scan & Pay ₹{qrFee.amount}</h3>
                <div className="flex justify-center p-2 bg-white">
                  <QRCodeSVG value={buildUpiLink({ amount: qrFee.amount, studentName: qrFee.students?.full_name || "Student", termName: qrFee.term_name, school })} size={180} />
                </div>
                <p className="text-xs text-slate-500">UPI ID: {school.upi_id || school.upiId}</p>
                <button onClick={() => setQrFee(null)} className="w-full rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white">Close</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SETTINGS TAB (Logo + Camera Signature + Authority + Editable WhatsApp Messages) */}
      {tab === "Settings" && (
        <form onSubmit={saveSettings} className="max-w-3xl rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">White-Label School Settings</h2>
            <p className="text-xs text-slate-500">School info, Logo, Receipt Signature (camera/upload), Authority name aur saare WhatsApp messages yahin se control karein.</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="text-xs font-medium text-slate-600">School Name</label><input required value={settingsForm.name} onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></div>
            <div><label className="text-xs font-medium text-slate-600">Tagline</label><input value={settingsForm.tagline} onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></div>
            <div><label className="text-xs font-medium text-slate-600">Phone</label><input value={settingsForm.phone} onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></div>
            <div><label className="text-xs font-medium text-slate-600">WhatsApp (91XXXXXXXXXX)</label><input value={settingsForm.whatsapp} onChange={(e) => setSettingsForm({ ...settingsForm, whatsapp: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></div>
            <div><label className="text-xs font-medium text-slate-600">Email</label><input value={settingsForm.email} onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></div>
            <div><label className="text-xs font-medium text-slate-600">UPI ID</label><input value={settingsForm.upi_id} onChange={(e) => setSettingsForm({ ...settingsForm, upi_id: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></div>
            <div><label className="text-xs font-medium text-slate-600">Full Address</label><input value={settingsForm.address} onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></div>
            <div><label className="text-xs font-medium text-slate-600">Map Location Query</label><input value={settingsForm.map_query} onChange={(e) => setSettingsForm({ ...settingsForm, map_query: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></div>
            <div><label className="text-xs font-medium text-slate-600">School Timings</label><input value={settingsForm.timings} onChange={(e) => setSettingsForm({ ...settingsForm, timings: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></div>
            <div><label className="text-xs font-medium text-slate-600">Receipt Authority Title (e.g. Principal)</label><input value={settingsForm.authority_name} onChange={(e) => setSettingsForm({ ...settingsForm, authority_name: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm" /></div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 border-t border-slate-200 pt-4">
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
              <label className="text-xs font-bold text-slate-800 block mb-2">School Logo</label>
              {settingsForm.logo_url && <img src={settingsForm.logo_url} alt="Logo Preview" className="h-14 w-14 rounded-lg object-cover mb-2 border" />}
              <input type="file" accept="image/*" onChange={(e) => uploadAsset(e.target.files?.[0], "logo_url")} className="text-xs block w-full" />
            </div>
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5 mb-2"><Camera className="h-3.5 w-3.5" /> Signature Photo (Camera / Upload)</label>
              {settingsForm.signature_url && <img src={settingsForm.signature_url} alt="Signature Preview" className="h-14 object-contain mb-2 bg-white border rounded-lg px-2" />}
              <input type="file" accept="image/*" capture="environment" onChange={(e) => uploadAsset(e.target.files?.[0], "signature_url")} className="text-xs block w-full" />
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4">
            <h3 className="text-sm font-bold text-slate-900">Editable WhatsApp Message Templates</h3>
            <p className="text-[11px] text-slate-500">Variables use karein: <code>{"{student_name}"}</code>, <code>{"{parent_name}"}</code>, <code>{"{class_name}"}</code>, <code>{"{application_no}"}</code>, <code>{"{amount}"}</code>, <code>{"{due_date}"}</code>, <code>{"{date}"}</code>, <code>{"{upi_link}"}</code></p>
            <div><label className="text-xs font-medium text-slate-600">Admission Confirmation Message</label><textarea rows={2} value={settingsForm.wa_admission_template} onChange={(e) => setSettingsForm({ ...settingsForm, wa_admission_template: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-xs" /></div>
            <div><label className="text-xs font-medium text-slate-600">Fee Reminder Message</label><textarea rows={2} value={settingsForm.wa_fee_template} onChange={(e) => setSettingsForm({ ...settingsForm, wa_fee_template: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-xs" /></div>
            <div><label className="text-xs font-medium text-slate-600">Absent Alert Message</label><textarea rows={2} value={settingsForm.wa_absent_template} onChange={(e) => setSettingsForm({ ...settingsForm, wa_absent_template: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-xs" /></div>
            <div><label className="text-xs font-medium text-slate-600">Notice Share Message</label><textarea rows={2} value={settingsForm.wa_notice_template} onChange={(e) => setSettingsForm({ ...settingsForm, wa_notice_template: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 text-xs" /></div>
          </div>

          <button type="submit" className="rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-slate-800 transition">Save All Settings Live</button>
        </form>
      )}

      {/* DIRECT ADMIT STUDENT MODAL */}
      {admitModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setAdmitModal(null)}>
          <form onSubmit={confirmDirectAdmit} className="rounded-2xl bg-white p-6 space-y-3 max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-lg text-slate-900">Direct Admit: {admitModal.student_name}</h3>
            <p className="text-xs text-slate-500">App No: {admitModal.application_no} • Parent: {admitModal.parent_name}</p>
            <input required placeholder="Assign Roll Number" value={admitForm.roll_number} onChange={(e) => setAdmitForm({ ...admitForm, roll_number: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
            <input required type="date" value={admitForm.dob} onChange={(e) => setAdmitForm({ ...admitForm, dob: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
            <input required placeholder="Class" value={admitForm.class_name} onChange={(e) => setAdmitForm({ ...admitForm, class_name: e.target.value })} className="w-full rounded-xl border px-3 py-2 text-sm" />
            <div className="flex gap-2 pt-2">
              <button type="submit" className="flex-1 rounded-xl bg-blue-600 py-2 text-sm font-bold text-white">Confirm Admit</button>
              <button type="button" onClick={() => setAdmitModal(null)} className="rounded-xl border px-4 py-2 text-sm">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}