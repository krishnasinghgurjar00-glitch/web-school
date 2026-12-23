import { createContext, useContext, useEffect, useState } from "react"
import { supabase } from "../lib/supabase"
import { schoolConfig } from "../lib/schoolConfig"

const SchoolContext = createContext(null)

export function SchoolProvider({ children }) {
  const [school, setSchool] = useState({ ...schoolConfig, map_query: "Indore, Madhya Pradesh", upi_id: schoolConfig.upiId })

  async function refreshSchool() {
    const { data } = await supabase.from("school_settings").select("*").eq("slug", "default").maybeSingle()
    if (data) setSchool({ ...schoolConfig, ...data, upiId: data.upi_id || schoolConfig.upiId })
  }

  useEffect(() => {
    refreshSchool()
  }, [])

  return (
    <SchoolContext.Provider value={{ school, refreshSchool }}>
      {children}
    </SchoolContext.Provider>
  )
}

export function useSchool() {
  return useContext(SchoolContext)
}