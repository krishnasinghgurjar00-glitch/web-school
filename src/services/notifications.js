import { schoolConfig } from "../lib/schoolConfig"
import { formatDateIN } from "../lib/dateFormat"

function formatIndianPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "")
  if (digits.length === 10) return `91${digits}`
  return digits
}

function applyTemplate(template, vars) {
  return String(template || "").replace(/\{(\w+)\}/g, (_m, k) => vars[k] ?? "")
}

export function buildWhatsAppUrl(phone, message) {
  return `https://wa.me/${formatIndianPhone(phone)}?text=${encodeURIComponent(message)}`
}

export function buildUpiLink({ amount, studentName, termName, school }) {
  const pa = school?.upi_id || school?.upiId || schoolConfig.upiId
  const pn = school?.name || schoolConfig.name
  const params = new URLSearchParams({
    pa,
    pn,
    am: String(amount),
    cu: "INR",
    tn: `${termName} - ${studentName}`,
  })
  return `upi://pay?${params.toString()}`
}

export function getAdmissionWhatsAppUrl({ applicationNo, studentName, parentName, className, phone, school }) {
  const tpl =
    school?.wa_admission_template ||
    "Namaste {parent_name} ji! {school_name} me {student_name} ({class_name}) ka admission form receive ho gaya hai. Application No: *{application_no}*."
  const msg = applyTemplate(tpl, {
    school_name: school?.name || schoolConfig.name,
    application_no: applicationNo,
    student_name: studentName,
    parent_name: parentName,
    class_name: className,
  })
  return buildWhatsAppUrl(phone, msg)
}

export function getFeeReminderWhatsAppUrl({ studentName, parentName, termName, amount, dueDate, phone, school }) {
  const upi_link = buildUpiLink({ amount, studentName, termName, school })
  const tpl =
    school?.wa_fee_template ||
    "Namaste {parent_name} ji, {school_name}: {student_name} ki {term_name} fee ₹{amount} pending hai (Due: {due_date}). Pay via UPI: {upi_link}"
  const msg = applyTemplate(tpl, {
    school_name: school?.name || schoolConfig.name,
    student_name: studentName,
    parent_name: parentName,
    term_name: termName,
    amount,
    due_date: formatDateIN(dueDate),
    upi_link,
  })
  return buildWhatsAppUrl(phone, msg)
}

export function getAbsentAlertWhatsAppUrl({ studentName, parentName, className, date, phone, school }) {
  const tpl =
    school?.wa_absent_template ||
    "Alert ({school_name}): Namaste {parent_name} ji, {student_name} ({class_name}) aaj ({date}) school me ABSENT hai. Kripya wajah batayein."
  const msg = applyTemplate(tpl, {
    school_name: school?.name || schoolConfig.name,
    student_name: studentName,
    parent_name: parentName,
    class_name: className,
    date: formatDateIN(date),
  })
  return buildWhatsAppUrl(phone, msg)
}

export function getNoticeShareUrl({ title, category, description, school }) {
  const tpl =
    school?.wa_notice_template ||
    "*{school_name} - {category} Notice*\n\n*{title}*\n{description}"
  const msg = applyTemplate(tpl, {
    school_name: school?.name || schoolConfig.name,
    category,
    title,
    description: description || "",
  })
  return `https://wa.me/?text=${encodeURIComponent(msg)}`
}