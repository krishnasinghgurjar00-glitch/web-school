import { schoolConfig } from "../lib/schoolConfig"

export default function About() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 space-y-10">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-slate-900">About {schoolConfig.name}</h1>
        <p className="mt-3 text-slate-600 max-w-2xl mx-auto">
          Hamara focus quality education ke saath parents ko real-time updates aur stress-free communication dena hai.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-xl bg-white p-6 border border-slate-200 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">Our Vision</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Har student ko modern learning environment dena aur chhote schools ko digital banakar time aur paperwork bachana.
          </p>
        </div>
        <div className="rounded-xl bg-white p-6 border border-slate-200 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">Principal&apos;s Message</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            &ldquo;Shiksha sirf kitabon tak seemit nahi hai. Discipline, values aur parents ke saath strong partnership se hi har bachha aage badhta hai.&rdquo;
          </p>
        </div>
      </div>
    </div>
  )
}