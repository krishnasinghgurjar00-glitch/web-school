import { BookOpen, Bus, FlaskConical, Trophy } from "lucide-react"

const items = [
  { icon: BookOpen, title: "Classes Nursery to 12th", desc: "Concept-based learning, regular tests aur digital progress tracking." },
  { icon: FlaskConical, title: "Science & Computer Labs", desc: "Practical experiments, coding basics aur hands-on learning." },
  { icon: Trophy, title: "Sports & Activities", desc: "Cricket, athletics, debate aur annual cultural events." },
  { icon: Bus, title: "Safe Transport", desc: "Fixed routes, experienced drivers aur parent alert system." },
]

export default function Academics() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-3xl font-bold text-center text-slate-900">Academics & Facilities</h1>
      <div className="mt-8 grid gap-6 sm:grid-cols-2">
        {items.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="rounded-xl bg-white p-6 border border-slate-200 shadow-sm flex gap-4">
            <Icon className="h-8 w-8 shrink-0 text-amber-500" />
            <div>
              <h2 className="font-bold text-slate-900 text-lg">{title}</h2>
              <p className="mt-1 text-sm text-slate-600">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}