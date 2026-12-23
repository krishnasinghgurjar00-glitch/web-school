import { useEffect, useState } from "react"
import { Download, Search, Share2 } from "lucide-react"
import { supabase } from "../../lib/supabase"
import { getNoticeShareUrl } from "../../services/notifications"

const categories = ["All", "Exam", "Holiday", "Event", "Urgent"]

export default function NoticesPage() {
  const [notices, setNotices] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [cat, setCat] = useState("All")

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("notices")
        .select("*")
        .order("created_at", { ascending: false })
      setNotices(data || [])
      setLoading(false)
    }
    load()
  }, [])

  const filtered = notices.filter((n) => {
    const matchCat = cat === "All" || n.category === cat
    const matchText = n.title.toLowerCase().includes(search.toLowerCase()) ||
      (n.description || "").toLowerCase().includes(search.toLowerCase())
    return matchCat && matchText
  })

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-bold text-center text-slate-900">Notice Board & Circulars</h1>

      <div className="mt-6 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            placeholder="Search notice..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button key={c} onClick={() => setCat(c)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${cat === c ? "bg-slate-900 text-amber-400" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"}`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {loading ? (
          <p className="text-center text-slate-500 py-10">Loading notices...</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl bg-white p-8 text-center text-slate-500 border border-slate-200">
            Abhi koi notice nahi hai. Portal (Admin) se naya notice post karein.
          </div>
        ) : (
          filtered.map((n) => (
            <div key={n.id} className="rounded-xl bg-white p-5 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs mb-1">
                  <span className={`rounded px-2 py-0.5 font-semibold ${n.category === "Urgent" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>
                    {n.category}
                  </span>
                  <span className="text-slate-400">{new Date(n.created_at).toLocaleDateString("en-IN")}</span>
                </div>
                <h3 className="font-bold text-slate-900">{n.title}</h3>
                {n.description && <p className="mt-1 text-sm text-slate-600">{n.description}</p>}
              </div>
              <div className="flex gap-2 shrink-0">
                {n.pdf_url && (
                  <a href={n.pdf_url} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800">
                    <Download className="h-3.5 w-3.5" /> PDF
                  </a>
                )}
                <a href={getNoticeShareUrl(n)} target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700">
                  <Share2 className="h-3.5 w-3.5" /> Share
                </a>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}