export const CLASS_OPTIONS = [
  "Nursery",
  "LKG",
  "UKG",
  "Class 1",
  "Class 2",
  "Class 3",
  "Class 4",
  "Class 5",
  "Class 6",
  "Class 7",
  "Class 8",
  "Class 9",
  "Class 10",
  "Class 11",
  "Class 12",
]

export function getClassRank(name) {
  const idx = CLASS_OPTIONS.indexOf(name)
  return idx === -1 ? 999 : idx
}

export function sortClassNames(names) {
  return [...names].sort((a, b) => getClassRank(a) - getClassRank(b) || a.localeCompare(b))
}

export function sortStudentsByClassAndRoll(students) {
  return [...students].sort((a, b) => {
    const classDiff = getClassRank(a.class_name) - getClassRank(b.class_name)
    if (classDiff !== 0) return classDiff
    const rA = Number(a.roll_number)
    const rB = Number(b.roll_number)
    if (!Number.isNaN(rA) && !Number.isNaN(rB)) return rA - rB
    return String(a.roll_number).localeCompare(String(b.roll_number))
  })
}