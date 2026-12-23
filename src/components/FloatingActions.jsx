import { Phone, MessageCircle } from "lucide-react"
import { schoolConfig } from "../lib/schoolConfig"

export default function FloatingActions() {
  const waUrl = `https://wa.me/${schoolConfig.whatsapp}?text=${encodeURIComponent(
    `Namaste! Mujhe ${schoolConfig.name} ke bare me jaankari chahiye.`
  )}`

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-3">
      <a
        href={`tel:${schoolConfig.phone}`}
        className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white shadow-lg hover:bg-blue-700"
        title="Call School"
      >
        <Phone className="h-5 w-5" />
      </a>
      <a
        href={waUrl}
        target="_blank"
        rel="noreferrer"
        className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500 text-white shadow-lg hover:bg-green-600"
        title="WhatsApp School"
      >
        <MessageCircle className="h-6 w-6" />
      </a>
    </div>
  )
}