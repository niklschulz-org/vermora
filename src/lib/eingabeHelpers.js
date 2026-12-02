export const parseNum = (v) => Number(String(v).replace(",", "."));

export function jahreOptionen() {
  const jetzt = new Date().getFullYear();
  const jahre = [];
  for (let j = jetzt - 3; j <= jetzt + 1; j += 1) jahre.push(String(j).slice(2));
  return jahre;
}
