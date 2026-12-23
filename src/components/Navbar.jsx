import { useState } from "react"
import { Link, NavLink } from "react-router-dom"
import { GraduationCap, Menu, X } from "lucide-react"
import { schoolConfig } from "../lib/schoolConfig"

const links = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/academics", label: "Academics" },
  { to: "/notices", label: "Notices" },
  { to: "/admissions", label: "Admissions" },
  { to: "/results", label: "Results" },
  { to: "/contact", label: "Contact" },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 bg-slate-900 text-white shadow-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg">
          <GraduationCap className="h-7 w-7 text-amber-400" />
          <span className="truncate max-w-[200px] sm:max-w-none">{schoolConfig.name}</span>
        </Link>

        <nav className="hidden md:flex items-center gap-5 text-sm font-medium">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                isActive ? "text-amber-400" : "text-slate-200 hover:text-amber-300"
              }
            >
              {l.label}
            </NavLink>
          ))}
          <Link
            to="/portal"
            className="rounded-lg bg-amber-400 px-3.5 py-1.5 font-semibold text-slate-900 hover:bg-amber-300"
          >
            Portal
          </Link>
        </nav>

        <button className="md:hidden p-1" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-700 bg-slate-900 px-4 py-3 space-y-2">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              className="block py-1.5 text-slate-200 hover:text-amber-300"
            >
              {l.label}
            </Link>
          ))}
          <Link
            to="/portal"
            onClick={() => setOpen(false)}
            className="block w-fit rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-900"
          >
            Login Portal
          </Link>
        </div>
      )}
    </header>
  )
}