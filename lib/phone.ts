/** +998712000000 -> +998 71 200 00 00 */
export function formatPhone(e164: string) {
  const m = e164.match(/^\+998(\d{2})(\d{3})(\d{2})(\d{2})$/)
  return m ? `+998 ${m[1]} ${m[2]} ${m[3]} ${m[4]}` : e164
}
