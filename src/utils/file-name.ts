/** Turns a scenario name into a safe, readable file name: "Add a new employee" -> "add-a-new-employee". */
export function toFileName(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
