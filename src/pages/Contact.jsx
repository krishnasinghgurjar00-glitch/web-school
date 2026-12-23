import { Clock, Mail, MapPin, Phone } from "lucide-react"
import { schoolConfig } from "../lib/schoolConfig"

export default function Contact() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-3xl font-bold text-center text-slate-900">Contact Us</h1>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl bg-white p-6 border border-slate-200 shadow-sm space-y-4 text-sm">
          <div className="flex items-start gap-3">
            <MapPin className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">Address</p>
              <p className="text-slate-600">{schoolConfig.address}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Phone className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">Phone / WhatsApp</p>
              <p className="text-slate-600">{schoolConfig.phone}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">Email</p>
              <p className="text-slate-600">{schoolConfig.email}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">School Timings</p>
              <p className="text-slate-600">{schoolConfig.timings}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl overflow-hidden border border-slate-200 shadow-sm min-h-[260px]">
          <iframe
            title="School Location Map"
            src="https://www.google.com/maps?q=Indore,+Madhya+Pradesh&output=embed"
            className="w-full h-full min-h-[260px] border-0"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  )
}