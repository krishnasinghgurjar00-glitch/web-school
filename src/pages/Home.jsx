import { Link } from "react-router-dom"
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  FileText,
  GraduationCap,
  MessageCircle,
  QrCode,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react"
import { schoolConfig } from "../lib/schoolConfig"

const stats = [
  { value: "100%", label: "Paperless Admissions" },
  { value: "1-Click", label: "WhatsApp Alerts" },
  { value: "Instant", label: "PDF Report Cards" },
  { value: "UPI Ready", label: "Digital Fee Receipts" },
]

const features = [
  {
    icon: MessageCircle,
    title: "Online Admission + WhatsApp",
    desc: "Form submit hote hi unique Application Number (APP-2026-0001) aur instant WhatsApp confirmation.",
    to: "/admissions",
    color: "bg-emerald-50 text-emerald-700",
  },
  {
    icon: QrCode,
    title: "UPI Fee Reminders & Receipts",
    desc: "Scan-to-pay UPI QR code, 1-click pending fee reminders aur downloadable PDF digital receipt.",
    to: "/portal",
    color: "bg-amber-50 text-amber-700",
  },
  {
    icon: Bell,
    title: "Instant Notice Board",
    desc: "Holidays, exam datesheets aur urgent circulars PDF ke sath turant live aur WhatsApp-share ready.",
    to: "/notices",
    color: "bg-blue-50 text-blue-700",
  },
  {
    icon: FileText,
    title: "Online Results & PDF",
    desc: "Roll number aur DOB daalte hi marksheet screen par aur 1 click me clean PDF Report Card download.",
    to: "/results",
    color: "bg-indigo-50 text-indigo-700",
  },
]

const steps = [
  { num: "01", title: "Submit Form or Check Info", desc: "Parents mobile se admission, notices ya results seedha access karte hain." },
  { num: "02", title: "Instant Digital Action", desc: "System auto Application ID, PDF report card, ya UPI QR generate kar deta hai." },
  { num: "03", title: "Zero Paperwork Updates", desc: "School staff 1-click WhatsApp alert bhej kar parents ko updated rakhta hai." },
]

export default function Home() {
  return (
    <div className="overflow-hidden">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(251,191,36,0.18),transparent_45%)]" />
        <div className="relative mx-auto max-w-6xl px-4 py-16 md:py-24 grid gap-10 lg:grid-cols-2 items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold text-amber-300">
              <Sparkles className="h-3.5 w-3.5" /> Admissions Open 2026–27
            </span>
            <h1 className="mt-5 text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
              {schoolConfig.name}
            </h1>
            <p className="mt-4 text-base md:text-lg text-slate-300 leading-relaxed max-w-xl">
              {schoolConfig.tagline}. Less paperwork, fewer phone calls — ek smart digital campus jo parents aur school staff dono ka kaam aasaan banata hai.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/admissions"
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-400/20 hover:bg-amber-300 transition"
              >
                Apply Online <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/results"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur hover:bg-white/10 transition"
              >
                Check Result
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> Mobile-Friendly</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-amber-400" /> Secure HTTPS Portal</span>
              <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-blue-400" /> Parent & Admin Ready</span>
            </div>
          </div>

          {/* Right Highlight Card */}
          <div className="rounded-3xl border border-white/10 bg-white/5 p-6 md:p-8 backdrop-blur-md shadow-2xl">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400 text-slate-950">
                <GraduationCap className="h-7 w-7" />
              </div>
              <div>
                <p className="font-bold text-white">Smart School Portal</p>
                <p className="text-xs text-slate-400">All essential tools in one place</p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {stats.map((s) => (
                <div key={s.label} className="rounded-2xl bg-slate-900/70 border border-white/10 p-4">
                  <p className="text-xl font-extrabold text-amber-400">{s.value}</p>
                  <p className="mt-1 text-xs text-slate-300">{s.label}</p>
                </div>
              ))}
            </div>
            <Link
              to="/portal"
              className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-white text-slate-900 py-3 text-sm font-bold hover:bg-slate-100 transition"
            >
              Open Admin / School Portal <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Bento Features Section */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-600">Built for Real Schools</p>
          <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
            Sirf Information Nahi — Kaam Karne Wali Website
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {features.map(({ icon: Icon, title, desc, to, color }) => (
            <Link
              key={title}
              to={to}
              className="group rounded-2xl bg-white p-6 border border-slate-200 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition flex gap-4 items-start"
            >
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${color}`}>
                <Icon className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-lg text-slate-900 group-hover:text-amber-600 transition flex items-center justify-between">
                  {title}
                  <ArrowRight className="h-4 w-4 opacity-40 group-hover:opacity-100 group-hover:translate-x-1 transition" />
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3-Step Workflow Strip */}
      <section className="bg-white border-y border-slate-200">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="text-2xl font-extrabold text-center text-slate-900">Kaise Kaam Karta Hai?</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.num} className="rounded-2xl bg-slate-50 border border-slate-200 p-6">
                <span className="text-3xl font-extrabold text-amber-500/80">{s.num}</span>
                <h3 className="mt-2 font-bold text-slate-900">{s.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Banner */}
      <section className="mx-auto max-w-6xl px-4 pt-14">
        <div className="rounded-3xl bg-gradient-to-r from-slate-900 to-blue-950 p-8 md:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl">
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold">Admission ya Query ke liye Seedha Judein</h2>
            <p className="mt-2 text-sm text-slate-300">{schoolConfig.timings} • {schoolConfig.address}</p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/admissions" className="rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-amber-300 transition">
              Apply Now
            </Link>
            <Link to="/contact" className="rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 transition">
              Contact School
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}