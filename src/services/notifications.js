import { schoolConfig } from "../lib/schoolConfig"

function formatIndianPhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "")
  if (digits.length === 10) return `91${digits}`
  return digits
}

export function buildWhatsAppUrl(phone, message) {
  const cleanPhone = formatIndianPhone(phone)
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`
}

export function buildUpiLink({ amount, studentName, termName }) {
  const params = new URLSearchParams({
    pa: schoolConfig.upiId,
    pn: schoolConfig.name,
    am: String(amount),
    cu: "INR",
    tn: `${termName} - ${studentName}`,
  })
  return `upi://pay?${params.toString()}`
}

export function getAdmissionWhatsAppUrl({ applicationNo, studentName, parentName, className, phone }) {
  const msg = `Namaste ${parentName} ji! ${schoolConfig.name} me ${studentName} (${className}) ka online admission form receive ho gaya hai. Aapka Application Number hai: *${applicationNo}*. Hum jald aapse contact karenge.`
  return buildWhatsAppUrl(phone, msg)
}

export function getFeeReminderWhatsAppUrl({ studentName, parentName, termName, amount, dueDate, phone }) {
  const upi = buildUpiLink({ amount, studentName, termName })
  const msg = `Namaste ${parentName} ji, ${schoolConfig.name} ki taraf se reminder: ${studentName} ki ${termName} fee ₹${amount} pending hai (Due: ${dueDate}). Pay via UPI: ${upi}`
  return buildWhatsAppUrl(phone, msg)
}

export function getAbsentAlertWhatsAppUrl({ studentName, parentName, className, date, phone }) {
  const msg = `Urgent Alert (${schoolConfig.name}): Namaste ${parentName} ji, aapka bachha ${studentName} (${className}) aaj (${date}) school me ABSENT hai. Kripya wajah batane ke liye reply ya call karein.`
  return buildWhatsAppUrl(phone, msg)
}

export function getNoticeShareUrl({ title, category, description }) {
  const msg = `📢 *${schoolConfig.name} - ${category} Notice*\n\n*${title}*\n${description || ""}\n\nMore details website Notice Board par dekhein.`
  return `https://wa.me/?text=${encodeURIComponent(msg)}`
}