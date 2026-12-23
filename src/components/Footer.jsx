import { Link } from "react-router-dom"
import { schoolConfig } from "../lib/schoolConfig"

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-16">
      <div className="mx-auto max-w-6xl px-4 py-10 grid gap-8 md:grid-cols-3">
        <div>
          <h3 className="text-white font-bold text-lg">{schoolConfig.name}</h3>
          <p className="mt-2 text-sm text-slate-400">{schoolConfig.tagline}</p>
          <p className="mt-2 text-sm">{schoolConfig.timings}</p>
        </div>
        <div>
          <h4 className="text-white font-semibold mb-2">Quick Links</h4>
          <ul className="space-y-1.5 text-sm">
            <li><Link to="/admissions" className="hover:text-amber-400">Online Admission</Link></li>
            <li><Link to="/notices" className="hover:text-amber-400">Notice Board</Link></li>
            <li><Link to="/results" className="hover:text-amber-400">Online Results</Link></li>
            <li><Link to="/portal" className="hover:text-amber-400">Student / Admin Portal</Link></li>
          </ul>
        </div>
        <div className="text-sm space-y-1.5">
          <h4 className="text-white font-semibold mb-2">Contact</h4>
          <p>{schoolConfig.address}</p>
          <p>Phone: {schoolConfig.phone}</p>
          <p>Email: {schoolConfig.email}</p>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {schoolConfig.name}. All rights reserved.
      </div>
    </footer>
  )
}