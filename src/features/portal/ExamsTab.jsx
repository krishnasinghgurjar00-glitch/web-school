import { useState } from "react"
import { Trash2 } from "lucide-react"
import { supabase } from "../../lib/supabase"
import { CLASS_OPTIONS, sortClassNames } from "../../lib/classes"
import { formatDateIN } from "../../lib/dateFormat"

export default function ExamsTab({ exams, onRefresh, onMessage }) {
  const [examName, setExamName] = useState("Mid-Term 2026")
  const [className, setClassName] = useState("Class 10")
  const [subjectsText, setSubjectsText] = useState("")
  const [examDate, setExamDate] = useState("")
  const [examTime, setExamTime] = useState("9:00 AM - 12:00 PM")
  const [room, setRoom] = useState("Room 1")
  const [maxMarks, setMaxMarks] = useState(100)

  async function handleCreate(e) {
    e.preventDefault()
    const subjects = subjectsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)

    if (subjects.length === 0) {
      onMessage("Kam se kam 1 subject likhein (comma se alag karein).")
      return
    }

    const rows = subjects.map((subject) => ({
      exam_name: examName.trim(),
      class_name: className,
      subject,
      exam_date: examDate || new Date().toISOString().slice(0, 10),
      exam_time: examTime,
      room,
      max_marks: Number(maxMarks) || 100,
    }))

    const { error } = await supabase.from("exam_schedules").insert(rows)
    if (error) {
      onMessage(error.message)
      return
    }
    setSubjectsText("")
    onRefresh()
    onMessage(`${subjects.length} subject(s) added to ${examName} (${className})!`)
  }

  async function deleteExam(id) {
    await supabase.from("exam_schedules").delete().eq("id", id)
    onRefresh()
    onMessage("Subject removed")
  }

  const groupedByClass = exams.reduce((acc, ex) => {
    const key = `${ex.exam_name} — ${ex.class_name}`
    if (!acc[key]) acc[key] = { exam_name: ex.exam_name, class_name: ex.class_name, items: [] }
    acc[key].items.push(ex)
    return acc
  }, {})

  const orderedGroups = Object.values(groupedByClass).sort((a, b) => {
    if (a.exam_name !== b.exam_name) return a.exam_name.localeCompare(b.exam_name)
    return sortClassNames([a.class_name, b.class_name])[0] === a.class_name ? -1 : 1
  })

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form onSubmit={handleCreate} className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm space-y-3 h-fit">
        <h2 className="font-bold text-lg text-slate-900">Create Exam & Add Class Subjects</h2>
        <p className="text-xs text-slate-500">
          Comma lagakar ek sath saare subjects add kar sakte ho — e.g. <code>Hindi, English, Maths, Science</code>
        </p>

        <input required placeholder="Exam Name (e.g. Mid-Term 2026)" value={examName} onChange={(e) => setExamName(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />

        <div className="grid grid-cols-2 gap-2">
          <select value={className} onChange={(e) => setClassName(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white">
            {CLASS_OPTIONS.map((c) => <option key={c}>{c}</option>)}
          </select>
          <input required type="number" min="1" placeholder="Max Marks" value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>

        <textarea required rows={2} placeholder="Subjects (comma separated): Hindi, English, Maths, Science"
          value={subjectsText} onChange={(e) => setSubjectsText(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />

        <div className="grid grid-cols-2 gap-2">
          <input required type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          <input required placeholder="Time (e.g. 9:00 AM - 12:00 PM)" value={examTime} onChange={(e) => setExamTime(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        </div>

        <input placeholder="Room No." value={room} onChange={(e) => setRoom(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />

        <button type="submit" className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800 transition">
          Save Exam Subjects
        </button>
      </form>

      <div className="space-y-4">
        <h2 className="font-bold text-slate-900">Scheduled Exams ({exams.length} subjects)</h2>
        {orderedGroups.length === 0 ? (
          <p className="text-sm text-slate-500">Koi exam scheduled nahi hai.</p>
        ) : (
          orderedGroups.map((grp) => (
            <div key={`${grp.exam_name}-${grp.class_name}`} className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <p className="font-bold text-sm text-slate-900">{grp.exam_name}</p>
                <span className="text-xs font-semibold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">
                  {grp.class_name} ({grp.items.length})
                </span>
              </div>
              {grp.items.map((ex) => (
                <div key={ex.id} className="flex items-center justify-between text-xs pt-1">
                  <span>
                    <strong className="text-slate-800">{ex.subject}</strong> • Max {ex.max_marks || 100} • {formatDateIN(ex.exam_date)} • {ex.exam_time}
                  </span>
                  <button onClick={() => deleteExam(ex.id)} className="p-1 text-slate-400 hover:text-red-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  )
}