import { useState } from "react"
import { Download, Search, Loader2 } from "lucide-react"
import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"
import { supabase } from "../../lib/supabase"
import { schoolConfig } from "../../lib/schoolConfig"

export default function ResultsPage() {
  const [rollNo, setRollNo] = useState("")
  const [dob, setDob] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [student, setStudent] = useState(null)
  const [marks, setMarks] = useState([])

  async function handleSearch(e) {
    e.preventDefault()
    setError("")
    setStudent(null)
    setMarks([])
    setLoading(true)

    const { data: st, error: stErr } = await supabase
      .from("students")
      .select("*")
      .eq("roll_number", rollNo.trim())
      .eq("dob", dob)
      .single()

    if (stErr || !st) {
      setLoading(false)
      setError("Student nahi mila. Roll Number aur Date of Birth dobara check karein.")
      return
    }

    const { data: res } = await supabase
      .from("results")
      .select("*")
      .eq("student_id", st.id)

    setStudent(st)
    setMarks(res || [])
    setLoading(false)
  }

  const totalObtained = marks.reduce((s, m) => s + Number(m.marks_obtained), 0)
  const totalMax = marks.reduce((s, m) => s + Number(m.max_marks), 0)
  const percent = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(2) : "0.00"

  function downloadPdf() {
    const doc = new jsPDF()
    doc.setFontSize(18)
    doc.text(schoolConfig.name, 14, 18)
    doc.setFontSize(12)
    doc.text("Student Report Card", 14, 26)
    doc.setFontSize(10)
    doc.text(`Name: ${student.full_name}`, 14, 36)
    doc.text(`Roll Number: ${student.roll_number}`, 14, 42)
    doc.text(`Class: ${student.class_name}`, 120, 36)
    doc.text(`Parent: ${student.parent_name}`, 120, 42)

    autoTable(doc, {
      startY: 50,
      head: [["Exam", "Subject", "Marks Obtained", "Max Marks"]],
      body: marks.map((m) => [m.exam_name, m.subject, m.marks_obtained, m.max_marks]),
    })

    const finalY = doc.lastAutoTable.finalY + 10
    doc.setFontSize(11)
    doc.text(`Total: ${totalObtained} / ${totalMax}  |  Percentage: ${percent}%`, 14, finalY)
    doc.save(`Report_Card_${student.roll_number}.pdf`)
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-center text-slate-900">Online Results</h1>
      <p className="mt-2 text-center text-sm text-slate-600">
        Roll Number aur Date of Birth daal kar apna Report Card PDF download karein.
      </p>

      <form onSubmit={handleSearch} className="mt-8 rounded-2xl bg-white p-6 border border-slate-200 shadow-sm grid gap-4 sm:grid-cols-3 items-end">
        <div>
          <label className="text-sm font-medium text-slate-700">Roll Number</label>
          <input required placeholder="e.g. 101" value={rollNo} onChange={(e) => setRollNo(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none" />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700">Date of Birth</label>
          <input required type="date" value={dob} onChange={(e) => setDob(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none" />
        </div>
        <button type="submit" disabled={loading}
          className="flex items-center justify-center gap-2 rounded-lg bg-slate-900 py-2.5 px-4 text-sm font-semibold text-white hover:bg-slate-800">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} Check Result
        </button>
      </form>

      {error && <div className="mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>}

      {student && (
        <div className="mt-8 rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
          <div className="flex flex-wrap justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{student.full_name}</h2>
              <p className="text-sm text-slate-600">Roll No: {student.roll_number} • {student.class_name}</p>
            </div>
            <button onClick={downloadPdf} disabled={marks.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-amber-300 disabled:opacity-50">
              <Download className="h-4 w-4" /> Download PDF
            </button>
          </div>

          {marks.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Is student ke marks abhi upload nahi hue hain.</p>
          ) : (
            <>
              <div className="overflow-x-auto mt-4">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-100 text-slate-700">
                    <tr>
                      <th className="p-3">Exam</th>
                      <th className="p-3">Subject</th>
                      <th className="p-3">Marks</th>
                      <th className="p-3">Max</th>
                    </tr>
                  </thead>
                  <tbody>
                    {marks.map((m) => (
                      <tr key={m.id} className="border-t border-slate-100">
                        <td className="p-3">{m.exam_name}</td>
                        <td className="p-3 font-medium">{m.subject}</td>
                        <td className="p-3 font-bold text-slate-900">{m.marks_obtained}</td>
                        <td className="p-3 text-slate-500">{m.max_marks}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex justify-between items-center rounded-lg bg-slate-50 p-4 text-sm font-semibold">
                <span>Total: {totalObtained} / {totalMax}</span>
                <span className="text-slate-900">Percentage: {percent}%</span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}