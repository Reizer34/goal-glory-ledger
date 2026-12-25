// Which continental tournament each national team plays.
import { normalizeHistoricalName } from "./career-history-data";

export type Continental = "eurocopa" | "copa_america";

const UEFA = new Set([
  "espana", "francia", "alemania", "inglaterra", "portugal", "italia", "paisesbajos", "holanda", "belgica",
  "croacia", "noruega", "polonia", "turquia", "dinamarca", "suecia", "suiza", "austria", "grecia", "serbia",
  "escocia", "gales", "irlanda", "ucrania", "rusia", "republicacheca", "hungria", "rumania", "eslovenia",
  "eslovaquia", "albania", "georgia",
  "espanol", "espanola", "frances", "francesa", "aleman", "alemana", "ingles", "inglesa", "portugues",
  "portuguesa", "italiano", "italiana",
]);
const CONMEBOL = new Set([
  "argentina", "brasil", "uruguay", "colombia", "chile", "peru", "ecuador", "paraguay", "bolivia", "venezuela",
  "argentino", "brasileno", "brasilena", "uruguayo", "uruguaya", "colombiano", "colombiana", "chileno",
  "chilena", "peruano", "peruana", "ecuatoriano", "ecuatoriana", "paraguayo", "paraguaya", "boliviano",
  "boliviana", "venezolano", "venezolana",
]);

/** null when the confederation has no tournament in the app. */
export function continentalOf(nationality: string | null | undefined): Continental | null {
  const key = normalizeHistoricalName(nationality ?? "");
  return UEFA.has(key) ? "eurocopa" : CONMEBOL.has(key) ? "copa_america" : null;
}

export const CONTINENTAL_GOALS_LABEL: Record<Continental, string> = {
  eurocopa: "Goles en Eurocopa",
  copa_america: "Goles en Copa América",
};
