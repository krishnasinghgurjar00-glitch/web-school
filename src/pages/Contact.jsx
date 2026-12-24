import { Clock, Mail, MapPin, Phone, MessageCircle } from "lucide-react"
import { useSchool } from "../context/SchoolContext"

export default function Contact() {
  const { school } = useSchool()
  const waUrl = `https://wa.me/${school.whatsapp}?text=${encodeURIComponent(
    `Namaste! Mujhe ${school.name} ke bare me jaankari chahiye.`
  )}`

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 animate-fade-up">
      <h1 className="text-3xl font-extrabold text-center text-slate-900">Contact Us</h1>
      <p className="mt-2 text-center text-sm text-slate-600">Number ya Email par click karke seedha Call, WhatsApp ya Mail karein.</p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-5 text-sm">
          <div className="flex items-start gap-3">
            <MapPin className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">Address</p>
              <p className="text-slate-600">{school.address}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Phone className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">Phone / WhatsApp</p>
              <a href={`tel:${school.phone}`} className="text-blue-700 font-semibold hover:underline">
                {school.phone}
              </a>
              <div className="mt-2 flex flex-wrap gap-2">
                <a href={`tel:${school.phone}`} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700">
                  <Phone className="h-3.5 w-3.5" /> Direct Call
                </a>
                <a href={waUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700">
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Message
                </a>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Mail className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">Email</p>
              <a href={`mailto:${school.email}?subject=${encodeURIComponent(`Inquiry - ${school.name}`)}`} className="text-blue-700 font-semibold hover:underline">
                {school.email}
              </a>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900">School Timings</p>
              <p className="text-slate-600">{school.timings}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm min-h-[280px]">
          <iframe
            title="School Location Map"
            src={`https://www.google.com/maps?q=${encodeURIComponent(school.map_query || school.address)}&output=embed`}
            className="w-full h-full min-h-[280px] border-0"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  )
}