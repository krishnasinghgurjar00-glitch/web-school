import { useState } from "react"
import { CheckCircle2, MessageCircle, Loader2 } from "lucide-react"
import { supabase } from "../../lib/supabase"
import { getAdmissionWhatsAppUrl } from "../../services/notifications"

const classes = ["Nursery", "LKG", "UKG", "Class 1", "Class 2", "Class 3", "Class 4", "Class 5", "Class 6", "Class 7", "Class 8", "Class 9", "Class 10", "Class 11", "Class 12"]

export default function AdmissionsPage() {
  const [form, setForm] = useState({
    student_name: "",
    parent_name: "",
    class_name: "Class 1",
    phone: "",
    email: "",
    message: "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [submitted, setSubmitted] = useState(null)

  async function handleSubmit(e) {
    e.preventDefault()
    setError("")
    if (!/^\d{10}$/.test(form.phone.replace(/\D/g, ""))) {
      setError("Kripya sahi 10-digit mobile number daalein.")
      return
    }
    setLoading(true)
    const { data, error: dbErr } = await supabase
      .from("admission_enquiries")
      .insert([form])
      .select()
      .single()
    setLoading(false)

    if (dbErr) {
      setError(dbErr.message)
      return
    }
    setSubmitted(data)
  }

  if (submitted) {
    const waUrl = getAdmissionWhatsAppUrl({
      applicationNo: submitted.application_no,
      studentName: submitted.student_name,
      parentName: submitted.parent_name,
      className: submitted.class_name,
      phone: submitted.phone,
    })

    return (
      <div className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-2xl bg-white p-8 shadow-sm border border-slate-200 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-green-500" />
          <h2 className="mt-4 text-2xl font-bold text-slate-900">Admission Form Submitted!</h2>
          <p className="mt-2 text-sm text-slate-600">Aapka unique Application Number:</p>
          <div className="mt-3 rounded-lg bg-amber-50 border border-amber-300 py-3 px-4 text-2xl font-extrabold text-slate-900 tracking-wider">
            {submitted.application_no}
          </div>
          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-green-600 px-6 py-3 font-semibold text-white hover:bg-green-700"
          >
            <MessageCircle className="h-5 w-5" /> Send Confirmation on WhatsApp
          </a>
          <button
            onClick={() => {
              setSubmitted(null)
              setForm({ student_name: "", parent_name: "", class_name: "Class 1", phone: "", email: "", message: "" })
            }}
            className="mt-4 block w-full text-sm text-slate-500 hover:text-slate-800"
          >
            Submit another form
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-bold text-center text-slate-900">Online Admission Form</h1>
      <p className="mt-2 text-center text-sm text-slate-600">
        Form submit karte hi instant Application Number aur WhatsApp confirmation milega.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 rounded-2xl bg-white p-6 md:p-8 shadow-sm border border-slate-200 space-y-4">
        {error && <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-2 text-sm text-red-700">{error}</div>}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium text-slate-700">Student Name *</label>
            <input required value={form.student_name} onChange={(e) => setForm({ ...form, student_name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">Parent Name *</label>
            <input required value={form.parent_name} onChange={(e) => setForm({ ...form, parent_name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium text-slate-700">Class Applying For *</label>
            <select value={form.class_name} onChange={(e) => setForm({ ...form, class_name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-amber-500 focus:outline-none">
              {classes.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700">WhatsApp / Mobile Number *</label>
            <input required type="tel" placeholder="10-digit number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none" />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Email (Optional)</label>
          <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none" />
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700">Message / Query (Optional)</label>
          <textarea rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none" />
        </div>

        <button type="submit" disabled={loading}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-slate-900 py-3 font-semibold text-white hover:bg-slate-800 disabled:opacity-60">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Submitting..." : "Submit Admission Form"}
        </button>
      </form>
    </div>
  )
}