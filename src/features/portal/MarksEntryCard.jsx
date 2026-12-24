import { useMemo, useState } from "react"
import { supabase } from "../../lib/supabase"
import { sortClassNames, sortStudentsByClassAndRoll } from "../../lib/classes"

export default function MarksEntryCard({ students, exams, onSaved }) {
  const [selectedExam, setSelectedExam] = useState("")
  const [selectedClass, setSelectedClass] = useState("")
  const [studentQuery, setStudentQuery] = useState("")
  const [selectedStudentId, setSelectedStudentId] = useState("")
  const [selectedSubject, setSelectedSubject] = useState("")
  const [marksObtained, setMarksObtained] = useState("")
  const [maxMarks, setMaxMarks] = useState(100)
  const [saving, setSaving] = useState(false)

  // Only Admin-created exams
  const examNames = useMemo(
    () => [...new Set(exams.map((e) => e.exam_name))],
    [exams]
  )

  // Classes configured inside selected exam
  const examClasses = useMemo(
    () => sortClassNames([...new Set(exams.filter((e) => e.exam_name === selectedExam).map((e) => e.class_name))]),
    [exams, selectedExam]
  )

  // Subjects configured inside selected exam + class
  const examSubjects = useMemo(
    () => exams.filter((e) => e.exam_name === selectedExam && e.class_name === selectedClass),
    [exams, selectedExam, selectedClass]
  )

  // Students inside selected class, filtered by optional search query
  const classStudents = useMemo(() => {
    const inClass = sortStudentsByClassAndRoll(students.filter((s) => s.class_name === selectedClass))
    const q = studentQuery.trim().toLowerCase()
    if (!q) return inClass
    return inClass.filter(
      (s) =>
        s.full_name.toLowerCase().includes(q) ||
        String(s.roll_number).toLowerCase().includes(q)
    )
  }, [students, selectedClass, studentQuery])

  function handleExamChange(val) {
    setSelectedExam(val)
    setSelectedClass("")
    setSelectedStudentId("")
    setStudentQuery("")
    setSelectedSubject("")
  }

  function handleClassChange(val) {
    setSelectedClass(val)
    setSelectedStudentId("")
    setStudentQuery("")
    setSelectedSubject("")
  }

  function handleSubjectChange(subj) {
    setSelectedSubject(subj)
    const found = examSubjects.find((e) => e.subject === subj)
    if (found?.max_marks) setMaxMarks(found.max_marks)
  }

  async function handleSave(e) {
    e.preventDefault()
    if (!selectedExam || !selectedClass || !selectedStudentId || !selectedSubject) {
      onSaved?.("Exam, Class, Student aur Subject sab select karein.")
      return
    }
    setSaving(true)
    const { error } = await supabase.from("results").insert([
      {
        student_id: selectedStudentId,
        exam_name: selectedExam,
        subject: selectedSubject,
        marks_obtained: Number(marksObtained),
        max_marks: Number(maxMarks) || 100,
      },
    ])
    setSaving(false)
    if (error) {
      onSaved?.(error.message)
      return
    }
    // Keep Exam & Class selected so teacher can rapidly enter next subject or student!
    setMarksObtained("")
    onSaved?.("Marks saved! Ab agla subject ya student select karein.")
  }

  return (
    <form onSubmit={handleSave} className="rounded-2xl bg-white p-5 border border-slate-200 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-slate-900">Add Exam Marks</h2>
        <span className="text-[11px] text-slate-500">Exam → Class → Student → Subject</span>
      </div>

      {/* 1. Exam */}
      <select required value={selectedExam} onChange={(e) => handleExamChange(e.target.value)}
        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white">
        <option value="">1. Select Exam (Admin Created)</option>
        {examNames.map((name) => (
          <option key={name} value={name}>{name}</option>
        ))}
      </select>
      {examNames.length === 0 && (
        <p className="text-[11px] text-amber-700 bg-amber-50 rounded-lg px-2.5 py-1.5">
          Pehle <strong>Exams</strong> tab me jakar Exam aur uske subjects banayein.
        </p>
      )}

      {/* 2. Class */}
      <select required disabled={!selectedExam} value={selectedClass} onChange={(e) => handleClassChange(e.target.value)}
        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100">
        <option value="">2. Select Class</option>
        {examClasses.map((c) => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>

      {/* 3. Search/Type + Select Student */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          disabled={!selectedClass}
          placeholder="Type student name or roll..."
          value={studentQuery}
          onChange={(e) => setStudentQuery(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
        />
        <select required disabled={!selectedClass} value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100">
          <option value="">3. Select Student ({classStudents.length})</option>
          {classStudents.map((s) => (
            <option key={s.id} value={s.id}>Roll {s.roll_number} — {s.full_name}</option>
          ))}
        </select>
      </div>

      {/* 4. Subject (Admin configured for this Exam + Class) */}
      <select required disabled={!selectedClass} value={selectedSubject} onChange={(e) => handleSubjectChange(e.target.value)}
        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100">
        <option value="">4. Select Subject ({examSubjects.length})</option>
        {examSubjects.map((ex) => (
          <option key={ex.id} value={ex.subject}>{ex.subject} (Max: {ex.max_marks || 100})</option>
        ))}
      </select>

      {/* 5. Marks */}
      <div className="grid grid-cols-2 gap-2">
        <input required type="number" min="0" max={maxMarks} placeholder="Marks Obtained" value={marksObtained} onChange={(e) => setMarksObtained(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
        <input required type="number" min="1" placeholder="Max Marks" value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm" />
      </div>

      <button type="submit" disabled={saving}
        className="w-full rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-slate-900 hover:bg-amber-300 transition disabled:opacity-60">
        {saving ? "Saving..." : "Save Marks"}
      </button>
    </form>
  )
}