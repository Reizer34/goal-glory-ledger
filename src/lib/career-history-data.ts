// Real title totals at 31 December 2018. The alternate timeline adds to these
// totals from 2019; it never rewrites the historical baseline.

export function normalizeHistoricalName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const CLUB_ALIASES: Record<string, string> = {
  bayernmunchen: "bayernmunich",
  parissaintgermain: "psg",
  tottenhamhotspur: "tottenham",
  newcastleunited: "newcastle",
  intermilan: "inter",
  acmilan: "milan",
  asroma: "roma",
  atleticomadrid: "atleticodemadrid",
  athleticbilbao: "athleticclub",
  athleticdebilbao: "athleticclub",
  betis: "realbetis",
  marsella: "olympiquedemarsella",
  marseille: "olympiquedemarsella",
  olympiquedemarseille: "olympiquedemarsella",
  olympiquelyonnais: "lyon",
  olympiquedelyon: "lyon",
  ucatolica: "universidadcatolica",
  udechile: "universidaddechile",
  velezsarsfield: "velez",
  atleticoparanaense: "athleticoparanaense",
  racingclub: "racing",
  vasco: "vascodagama",
  wolves: "wolverhampton",
  leeds: "leedsunited",
};

/** One key per club, so "PSG" and "Paris Saint-Germain" are never counted as two teams. */
export function canonicalClubKey(name: string): string {
  const normalized = normalizeHistoricalName(name);
  return CLUB_ALIASES[normalized] ?? normalized;
}

/**
 * Real champions by tournament, counted to 31 December 2018, as "Club:titles".
 * Universidad de Concepción is left out on purpose.
 */
const HISTORY_BY_TROPHY: Record<string, string> = {
  premier: "Manchester United:20; Liverpool:18; Arsenal:13; Everton:9; Aston Villa:7; Sunderland:6; Chelsea:6; Manchester City:5; Newcastle:4; Sheffield Wednesday:4; Wolverhampton:3; Leeds United:3; Huddersfield:3; Blackburn:3; Preston:2; Tottenham:2; Derby County:2; Burnley:2; Portsmouth:2; Ipswich:1; Nottingham Forest:1; Sheffield United:1; West Bromwich:1; Leicester City:1",
  fa_cup: "Arsenal:13; Manchester United:12; Tottenham:8; Chelsea:8; Aston Villa:7; Liverpool:7; Blackburn:6; Newcastle:6; Everton:5; Manchester City:5; Wanderers:5; West Bromwich:5; Wolverhampton:4; Bolton:4; Sheffield United:4; Sheffield Wednesday:3; West Ham:3; Preston:2; Old Etonians:2; Portsmouth:2; Sunderland:2; Nottingham Forest:2; Bury:2; Oxford University:1; Royal Engineers:1; Clapham Rovers:1; Old Carthusians:1; Blackburn Olympic:1; Notts County:1; Barnsley:1; Bradford City:1; Cardiff City:1; Huddersfield:1; Charlton:1; Derby County:1; Blackpool:1; Leeds United:1; Southampton:1; Ipswich:1; Coventry City:1; Wimbledon:1; Wigan:1; Burnley:1",
  efl_cup: "Liverpool:8; Manchester City:5; Aston Villa:5; Chelsea:5; Manchester United:5; Tottenham:4; Nottingham Forest:4; Leicester City:3; Norwich:2; Birmingham:2; Arsenal:2; Wolverhampton:2; West Bromwich:1; Queens Park Rangers:1; Swindon:1; Stoke City:1; Oxford United:1; Luton:1; Sheffield Wednesday:1; Leeds United:1; Blackburn:1; Middlesbrough:1; Swansea:1",
  community_shield: "Manchester United:21; Arsenal:15; Liverpool:15; Everton:9; Tottenham:7; Manchester City:5; Chelsea:4; Wolverhampton:4; Leeds United:2; West Bromwich:2; Burnley:2; Leicester City:1; Newcastle:1",
  serie_a: "Juventus:34; Milan:18; Inter:18; Genoa:9; Torino:7; Bologna:7; Pro Vercelli:7; Roma:3; Napoli:2; Lazio:2; Fiorentina:2; Cagliari:1; Casale:1; Novese:1; Sampdoria:1; Hellas Verona:1",
  copa_italia: "Juventus:13; Roma:9; Inter:7; Lazio:6; Fiorentina:6; Torino:5; Napoli:5; Milan:5; Sampdoria:4; Parma:3; Bologna:2; Atalanta:1; Genoa:1; Venezia:1; Vado:1; Vicenza:1",
  supercopa_italia: "Juventus:7; Milan:7; Inter:5; Lazio:4; Roma:2; Napoli:2; Sampdoria:1; Fiorentina:1; Parma:1",
  laliga: "Real Madrid:33; Barcelona:25; Atlético de Madrid:10; Athletic Club:8; Valencia:6; Real Sociedad:2; Deportivo La Coruña:1; Sevilla:1; Real Betis:1",
  copa_rey: "Barcelona:30; Athletic Club:23; Real Madrid:19; Atlético de Madrid:10; Valencia:7; Zaragoza:6; Sevilla:5; Espanyol:4; Real Unión:3; Real Betis:2; Deportivo La Coruña:2; Real Sociedad:2; Mallorca:1; Arenas de Getxo:1",
  supercopa_espana: "Barcelona:13; Real Madrid:10; Deportivo La Coruña:3; Atlético de Madrid:2; Athletic Club:2; Zaragoza:1; Mallorca:1; Valencia:1; Real Sociedad:1; Sevilla:1",
  bundesliga: "Bayern Múnich:28; Núremberg:9; Borussia Dortmund:8; Schalke 04:7; Hamburgo:6; Stuttgart:5; Borussia Mönchengladbach:5; Kaiserslautern:4; Werder Bremen:4; Lokomotive Leipzig:3; Greuther Fürth:3; Colonia:3; Viktoria Berlín:2; Hertha Berlín:2; Hannover 96:2; Dresdner SC:2; Union 92 Berlín:1; Freiburger FC:1; Phönix Karlsruhe:1; Karlsruher FV:1; Holstein Kiel:1; Fortuna Düsseldorf:1; Rapid Viena:1; Rot-Weiss Essen:1; Eintracht Frankfurt:1; 1860 Múnich:1; Eintracht Braunschweig:1; VfR Mannheim:1; Wolfsburgo:1",
  dfb_pokal: "Bayern Múnich:18; Werder Bremen:6; Schalke 04:5; Eintracht Frankfurt:5; Colonia:4; Borussia Dortmund:4; Núremberg:4; Borussia Mönchengladbach:3; Stuttgart:3; Hamburgo:3; Fortuna Düsseldorf:2; 1860 Múnich:2; Karlsruher SC:2; Kaiserslautern:2; Dresdner SC:2; Lokomotive Leipzig:1; First Vienna:1; Rapid Viena:1; Rot-Weiss Essen:1; Schwarz-Weiss Essen:1; Kickers Offenbach:1; Bayer Uerdingen:1; Hannover 96:1; Bayer Leverkusen:1; Wolfsburgo:1",
  supercopa_alemania: "Bayern Múnich:7; Borussia Dortmund:5; Werder Bremen:3; Schalke 04:1; Kaiserslautern:1; Stuttgart:1; Wolfsburgo:1",
  ligue_1: "Saint-Étienne:10; Olympique de Marsella:9; Mónaco:8; Nantes:8; Lyon:7; Paris Saint-Germain:7; Girondins de Burdeos:6; Stade de Reims:6; Niza:4; Lille:3; Sochaux:2; Sète:2; Auxerre:1; Lens:1; Montpellier:1; Estrasburgo:1; Racing de París:1; Roubaix-Tourcoing:1; Olympique Lillois:1",
  copa_fracia: "Paris Saint-Germain:12; Olympique de Marsella:10; Saint-Étienne:6; Lille:6; Mónaco:5; Red Star:5; Racing de París:5; Lyon:5; Girondins de Burdeos:4; Auxerre:4; Estrasburgo:3; Niza:3; Nantes:3; Rennes:2; Sète:2; Sochaux:2; Sedan:2; CASG París:2; Montpellier:2; Metz:2; Guingamp:2; Stade de Reims:2; Olympique de París:1; Cannes:1; Roubaix:1; Excelsior Roubaix:1; AS Nancy:1; Bastia:1; Toulouse:1; Lorient:1; Le Havre:1; Club Français:1; Nancy-Lorraine:1",
  trofeo_campeones_fracia: "Lyon:8; Paris Saint-Germain:8; Saint-Étienne:5; Mónaco:4; Stade de Reims:4; Olympique de Marsella:3; Nantes:3; Girondins de Burdeos:3; Rennes:1",
  primera_chile: "Colo Colo:32; Universidad de Chile:18; Universidad Católica:13; Cobreloa:8; Unión Española:7; Audax Italiano:4; Everton de Viña del Mar:4; Magallanes:4; Santiago Wanderers:3; Palestino:2; Huachipato:2; Santiago Morning:1; Unión San Felipe:1; O'Higgins:1; Cobresal:1; Green Cross:1",
  copa_chile: "Colo Colo:11; Universidad de Chile:5; Universidad Católica:4; Palestino:3; Santiago Wanderers:3; Deportes Iquique:3; Unión Española:2; Cobreloa:1; Everton de Viña del Mar:1; Deportes La Serena:1; Cobresal:1; Unión San Felipe:1",
  supercopa_chile: "Colo Colo:2; Universidad Católica:1; Universidad de Chile:1; Unión Española:1; O'Higgins:1",
  brasileirao: "Palmeiras:10; Santos:8; Corinthians:7; São Paulo:6; Flamengo:5; Cruzeiro:4; Fluminense:4; Vasco da Gama:4; Internacional:3; Atlético Mineiro:2; Bahia:2; Botafogo:2; Grêmio:2; Guarani:1; Coritiba:1; Sport Recife:1; Athletico Paranaense:1",
  copa_brasil: "Cruzeiro:6; Grêmio:5; Flamengo:3; Corinthians:3; Palmeiras:3; Internacional:1; Criciúma:1; Juventude:1; Santo André:1; Paulista:1; Fluminense:1; Sport Recife:1; Santos:1; Vasco da Gama:1; Atlético Mineiro:1",
  supercopa_brasil: "Grêmio:1; Corinthians:1",
  liga_argentina: "River Plate:36; Boca Juniors:33; Racing:17; Independiente:16; San Lorenzo:15; Vélez:10; Alumni:10; Estudiantes:6; Newell's Old Boys:6; Huracán:5; Lomas Athletic:5; Rosario Central:4; Belgrano Athletic:3; Argentinos Juniors:3; Lanús:2; Ferro Carril Oeste:2; Porteño:2; Quilmes:2; Estudiantil Porteño:2; Gimnasia La Plata:1; Banfield:1; Arsenal de Sarandí:1; Chacarita Juniors:1; Lomas Academy:1; Dock Sud:1; Old Caledonians:1; Sportivo Barracas:1; St. Andrew's:1",
  copa_argentina: "Boca Juniors:3; River Plate:2; Arsenal de Sarandí:1; Huracán:1; Rosario Central:1",
  supercopa_argentina: "Arsenal de Sarandí:1; Vélez:1; Huracán:1; San Lorenzo:1; Lanús:1; River Plate:1",
  champions: "Real Madrid:13; Milan:7; Bayern Múnich:5; Barcelona:5; Liverpool:5; Ajax:4; Inter:3; Manchester United:3; Juventus:2; Benfica:2; Nottingham Forest:2; Porto:2; Celtic:1; Hamburgo:1; Steaua Bucarest:1; Olympique de Marsella:1; Borussia Dortmund:1; Chelsea:1; Feyenoord:1; Aston Villa:1; PSV Eindhoven:1; Estrella Roja:1",
  europa_league: "Sevilla:5; Juventus:3; Inter:3; Liverpool:3; Atlético de Madrid:3; Borussia Mönchengladbach:2; Tottenham:2; Feyenoord:2; IFK Göteborg:2; Real Madrid:2; Parma:2; Porto:2; PSV Eindhoven:1; Anderlecht:1; Ipswich:1; Eintracht Frankfurt:1; Bayer Leverkusen:1; Napoli:1; Bayern Múnich:1; Schalke 04:1; Ajax:1; Galatasaray:1; Valencia:1; Zenit:1; CSKA Moscú:1; Shakhtar Donetsk:1; Chelsea:1; Manchester United:1",
  recopa_europa: "Barcelona:4; Anderlecht:2; Chelsea:2; Dynamo de Kiev:2; Milan:2; Fiorentina:1; Atlético de Madrid:1; Tottenham:1; Sporting de Lisboa:1; West Ham:1; Borussia Dortmund:1; Bayern Múnich:1; Slovan Bratislava:1; Manchester City:1; Rangers:1; Magdeburgo:1; Hamburgo:1; Valencia:1; Dinamo Tbilisi:1; Aberdeen:1; Everton:1; Juventus:1; Ajax:1; Malinas:1; Sampdoria:1; Manchester United:1; Werder Bremen:1; Parma:1; Arsenal:1; Zaragoza:1; Paris Saint-Germain:1; Lazio:1",
  supercopa_uefa: "Barcelona:5; Milan:5; Real Madrid:4; Liverpool:3; Atlético de Madrid:3; Ajax:2; Anderlecht:2; Valencia:2; Juventus:2; Dynamo de Kiev:1; Nottingham Forest:1; Aston Villa:1; Aberdeen:1; Steaua Bucarest:1; Malinas:1; Manchester United:1; Parma:1; Lazio:1; Galatasaray:1; Chelsea:1; Porto:1; Zenit:1; Sevilla:1; Bayern Múnich:1",
  intertoto: "Stuttgart:3; Villarreal:2; Schalke 04:2; Hamburgo:2; Aston Villa:2; Juventus:1; Paris Saint-Germain:1; Newcastle:1; Lille:1; Bologna:1; Olympique de Marsella:1; Valencia:1; Málaga:1; Fulham:1; West Ham:1; Lens:1; Lyon:1; Perugia:1; Udinese:1",
  intercontinental: "Real Madrid:3; Milan:3; Peñarol:3; Nacional:3; Boca Juniors:3; Inter:2; Santos:2; Ajax:2; Porto:2; São Paulo:2; Bayern Múnich:2; Juventus:2; Independiente:2; Racing:1; Estudiantes:1; Feyenoord:1; Atlético de Madrid:1; Olimpia:1; Flamengo:1; Grêmio:1; River Plate:1; Manchester United:1; Vélez:1; Borussia Dortmund:1; Estrella Roja:1",
  mundial_clubes: "Real Madrid:4; Barcelona:3; Corinthians:2; São Paulo:1; Internacional:1; Milan:1; Manchester United:1; Inter:1; Bayern Múnich:1",
  libertadores: "Independiente:7; Boca Juniors:6; Peñarol:5; River Plate:4; Estudiantes:4; Olimpia:3; Nacional:3; São Paulo:3; Santos:3; Grêmio:3; Cruzeiro:2; Internacional:2; Atlético Nacional:2; Racing:1; Argentinos Juniors:1; Colo Colo:1; Vélez:1; Vasco da Gama:1; Flamengo:1; Palmeiras:1; Once Caldas:1; LDU Quito:1; Corinthians:1; Atlético Mineiro:1; San Lorenzo:1",
  sudamericana: "Boca Juniors:2; Independiente:2; San Lorenzo:1; Cienciano:1; Pachuca:1; Arsenal de Sarandí:1; Internacional:1; LDU Quito:1; Universidad de Chile:1; São Paulo:1; Lanús:1; River Plate:1; Santa Fe:1; Chapecoense:1; Athletico Paranaense:1",
  recopa_sudamericana: "Boca Juniors:4; River Plate:2; Olimpia:2; São Paulo:2; Internacional:2; LDU Quito:2; Grêmio:2; Nacional:1; Colo Colo:1; Vélez:1; Cienciano:1; Santos:1; Corinthians:1; Atlético Mineiro:1; Cruzeiro:1; Independiente:1; Atlético Nacional:1",
  supercopa_libertadores: "Cruzeiro:2; Independiente:2; Racing:1; Boca Juniors:1; Olimpia:1; São Paulo:1; Vélez:1; River Plate:1",
  copa_mercosur: "Palmeiras:1; Flamengo:1; Vasco da Gama:1; San Lorenzo:1",
  copa_conmebol: "Atlético Mineiro:2; Botafogo:1; São Paulo:1; Rosario Central:1; Lanús:1; Santos:1; Talleres:1",
};

/** Registered clubs that had not won any of these tournaments by 2018. */
const CLUBS_WITHOUT_TITLES = ["Crystal Palace", "RB Leipzig"];

const DISPLAY: Record<string, string> = {};
const TOTALS: Record<string, Record<string, number>> = {};
for (const [trophyKey, list] of Object.entries(HISTORY_BY_TROPHY)) {
  for (const entry of list.split("; ")) {
    const cut = entry.lastIndexOf(":");
    const name = entry.slice(0, cut);
    const key = canonicalClubKey(name);
    DISPLAY[key] ??= name;
    (TOTALS[key] ??= {})[trophyKey] = Number(entry.slice(cut + 1));
  }
}
for (const name of CLUBS_WITHOUT_TITLES) {
  DISPLAY[canonicalClubKey(name)] = name;
  TOTALS[canonicalClubKey(name)] ??= {};
}

export const CLUB_TITLE_TOTALS_2018: Record<string, Record<string, number>> = TOTALS;
/** Display name of every club with a real baseline. */
export const BASELINE_CLUB_NAMES: Record<string, string> = DISPLAY;

/** Real national-team titles at 31 December 2018 (senior tournaments, Olympic gold and youth tournaments). */
export const NATIONAL_TEAM_TITLE_TOTALS_2018: Record<string, Record<string, number>> = {
  uruguay: { mundial: 2, copa_america: 15, oro_olimpico: 2, sudamericano_sub20: 8 },
  argentina: { mundial: 2, copa_america: 14, copa_confederaciones: 1, finalissima: 1, oro_olimpico: 2, mundial_sub20: 6, sudamericano_sub20: 5 },
  brasil: { mundial: 5, copa_america: 8, copa_confederaciones: 4, oro_olimpico: 1, mundial_sub17: 3, mundial_sub20: 5, sudamericano_sub20: 11 },
  italia: { mundial: 4, eurocopa: 1, oro_olimpico: 1 },
  alemania: { mundial: 4, eurocopa: 3, copa_confederaciones: 1, mundial_sub20: 1 },
  francia: { mundial: 2, eurocopa: 2, copa_confederaciones: 2, finalissima: 1, oro_olimpico: 1, mundial_sub17: 1, mundial_sub20: 1 },
  espana: { mundial: 1, eurocopa: 3, oro_olimpico: 1, mundial_sub20: 1 },
  inglaterra: { mundial: 1, mundial_sub17: 1, mundial_sub20: 1 },
  paraguay: { copa_america: 2, sudamericano_sub20: 1 },
  peru: { copa_america: 2 },
  chile: { copa_america: 2 },
  colombia: { copa_america: 1, sudamericano_sub20: 3 },
  bolivia: { copa_america: 1 },
  portugal: { eurocopa: 1, mundial_sub20: 2 },
  paisesbajos: { eurocopa: 1 },
  dinamarca: { eurocopa: 1, copa_confederaciones: 1 },
  grecia: { eurocopa: 1 },
  urss: { eurocopa: 1, oro_olimpico: 2, mundial_sub17: 1, mundial_sub20: 1 },
  checoslovaquia: { eurocopa: 1, oro_olimpico: 1 },
  mexico: { copa_confederaciones: 1, oro_olimpico: 1, mundial_sub17: 2 },
  hungria: { oro_olimpico: 3 },
  granbretana: { oro_olimpico: 3 },
  yugoslavia: { oro_olimpico: 1, mundial_sub20: 1 },
  polonia: { oro_olimpico: 1 },
  alemaniaoriental: { oro_olimpico: 1 },
  suecia: { oro_olimpico: 1 },
  belgica: { oro_olimpico: 1 },
  canada: { oro_olimpico: 1 },
  nigeria: { oro_olimpico: 1, mundial_sub17: 5 },
  camerun: { oro_olimpico: 1 },
  ghana: { mundial_sub17: 2, mundial_sub20: 1 },
  arabiasaudita: { mundial_sub17: 1 },
  suiza: { mundial_sub17: 1 },
  serbia: { mundial_sub20: 1 },
};

export const NATIONAL_TEAM_NAMES: string[] = [
  "Uruguay", "Argentina", "Brasil", "Italia", "Alemania", "Francia", "España", "Inglaterra", "Paraguay", "Perú",
  "Chile", "Colombia", "Bolivia", "Portugal", "Países Bajos", "Dinamarca", "Grecia", "URSS", "Checoslovaquia",
  "México", "Hungría", "Gran Bretaña", "Yugoslavia", "Polonia", "Alemania Oriental", "Suecia", "Bélgica",
  "Canadá", "Nigeria", "Camerún", "Ghana", "Arabia Saudita", "Suiza", "Serbia",
];

/** Teams that no longer play, left out of the yearly ranking. */
export const DEFUNCT_NATIONAL_TEAMS = new Set(["urss", "checoslovaquia", "granbretana", "yugoslavia", "alemaniaoriental"]);

export function nationalTeamDisplayName(nationality: string): string {
  return isChileanName(nationality) ? "Chile" : nationality.trim();
}

function isChileanName(value: string): boolean {
  const normalized = normalizeHistoricalName(value);
  return normalized === "chile" || normalized === "chileno" || normalized === "chilena";
}
