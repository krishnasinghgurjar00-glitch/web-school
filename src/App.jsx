import { BrowserRouter, Routes, Route } from "react-router-dom"
import Navbar from "./components/Navbar"
import Footer from "./components/Footer"
import FloatingActions from "./components/FloatingActions"
import Home from "./pages/Home"
import About from "./pages/About"
import Academics from "./pages/Academics"
import Contact from "./pages/Contact"
import AdmissionsPage from "./features/admissions/AdmissionsPage"
import NoticesPage from "./features/notices/NoticesPage"
import ResultsPage from "./features/results/ResultsPage"
import PortalPage from "./features/portal/PortalPage"

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
        <Navbar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/academics" element={<Academics />} />
            <Route path="/notices" element={<NoticesPage />} />
            <Route path="/admissions" element={<AdmissionsPage />} />
            <Route path="/results" element={<ResultsPage />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/portal" element={<PortalPage />} />
          </Routes>
        </main>
        <Footer />
        <FloatingActions />
      </div>
    </BrowserRouter>
  )
}