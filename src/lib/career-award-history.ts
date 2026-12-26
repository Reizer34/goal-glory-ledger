// Real historical tables up to 31 December 2018. Whatever happens from 2019 is added by the simulation.

export type Tally = Record<string, number>;

const once = (...names: string[]): Tally => Object.fromEntries(names.map((name) => [name, 1]));

/** Individual awards won per player up to 2018. */
export const AWARD_HISTORY_2018: Record<string, Tally> = {
  balon_oro: {
    "Lionel Messi": 5, "Cristiano Ronaldo": 5, "Johan Cruyff": 3, "Michel Platini": 3, "Marco van Basten": 3,
    "Alfredo Di Stéfano": 2, "Franz Beckenbauer": 2, "Kevin Keegan": 2, "Karl-Heinz Rummenigge": 2,
    "Ronaldo Nazário": 2,
    ...once("Eusébio", "Zinedine Zidane", "Ronaldinho", "Kaká", "Luka Modrić"),
  },
  botin_oro_europeo: {
    "Lionel Messi": 5, "Cristiano Ronaldo": 4, "Eusébio": 2, "Gerd Müller": 2, "Dudu Georgescu": 2,
    "Fernando Gomes": 2, "Ally McCoist": 2, "Mário Jardel": 2, "Thierry Henry": 2, "Diego Forlán": 2,
    "Luis Suárez": 2,
  },
  // FIFA World Player (1991–2015) and The Best (since 2016).
  the_best: {
    "Lionel Messi": 5, "Cristiano Ronaldo": 5, "Ronaldo Nazário": 3, "Zinedine Zidane": 3, "Ronaldinho": 2,
    ...once("Lothar Matthäus", "Marco van Basten", "Roberto Baggio", "Romário", "George Weah", "Rivaldo",
      "Luís Figo", "Fabio Cannavaro", "Kaká", "Luka Modrić"),
  },
  // UEFA Club Footballer of the Year (1998–2010) and Best Player in Europe (2011–2018).
  mejor_jugador_champions: {
    "Cristiano Ronaldo": 4, "Lionel Messi": 3,
    ...once("Andrés Iniesta", "Franck Ribéry", "Luka Modrić", "Ronaldo Nazário", "David Beckham",
      "Fernando Redondo", "Stefan Effenberg", "Zinedine Zidane", "Gianluigi Buffon", "Deco",
      "Steven Gerrard", "Ronaldinho", "Kaká", "Diego Milito"),
  },
  balon_oro_mundial: once(
    "Paolo Rossi", "Diego Maradona", "Salvatore Schillaci", "Romário", "Ronaldo Nazário", "Oliver Kahn",
    "Zinedine Zidane", "Diego Forlán", "Lionel Messi", "Luka Modrić",
  ),
  // Nobody has two, so the list shows the most recent winners.
  bota_oro_mundial: once(
    "Harry Kane", "James Rodríguez", "Thomas Müller", "Miroslav Klose", "Ronaldo Nazário", "Davor Šuker",
    "Oleg Salenko", "Hristo Stoichkov", "Salvatore Schillaci", "Gary Lineker",
  ),
  puskas: once(
    "Cristiano Ronaldo", "Hamit Altıntop", "Neymar", "Miroslav Stoch", "Zlatan Ibrahimović", "James Rodríguez",
    "Wendell Lira", "Mohd Faiz Subri", "Olivier Giroud", "Mohamed Salah",
  ),
  golden_boy: once(
    "Kylian Mbappé", "Matthijs de Ligt", "Renato Sanches", "Anthony Martial", "Raheem Sterling", "Paul Pogba",
    "Isco", "Mario Götze", "Mario Balotelli", "Alexandre Pato", "Anderson", "Sergio Agüero", "Cesc Fàbregas",
    "Lionel Messi", "Wayne Rooney", "Rafael van der Vaart",
  ),
  balon_oro_mundial_clubes: {
    "Lionel Messi": 2,
    ...once("Gareth Bale", "Luka Modrić", "Cristiano Ronaldo", "Luis Suárez", "Sergio Ramos", "Franck Ribéry",
      "Cássio", "Samuel Eto'o", "Wayne Rooney", "Kaká", "Deco", "Rogério Ceni"),
  },
  super_balon_oro: once("Alfredo Di Stéfano"),
};

/** Tournament scorers who are not players of the simulation (those carry their own totals). */
export const SCORER_HISTORY_2018: Record<"mundial" | "eurocopa" | "copa_america", Tally> = {
  mundial: {
    "Miroslav Klose": 16, "Ronaldo Nazário": 15, "Gerd Müller": 14, "Just Fontaine": 13, "Pelé": 12,
    "Sándor Kocsis": 11, "Jürgen Klinsmann": 11, "Helmut Rahn": 10, "Gary Lineker": 10, "Gabriel Batistuta": 10,
    "Teófilo Cubillas": 10, "Thomas Müller": 10, "Grzegorz Lato": 10,
  },
  eurocopa: {
    "Michel Platini": 9, "Alan Shearer": 7, "Ruud van Nistelrooy": 6, "Patrick Kluivert": 6, "Wayne Rooney": 6,
    "Thierry Henry": 6, "Antoine Griezmann": 6, "Nuno Gomes": 6, "Zlatan Ibrahimović": 6, "Álvaro Morata": 3,
    "Romelu Lukaku": 2,
  },
  copa_america: {
    "Norberto Méndez": 17, "Zizinho": 17, "Severino Varela": 15, "Teodoro Fernández": 15, "Héctor Scarone": 13,
    "Ademir": 13, "Jair Rosa Pinto": 13, "Gabriel Batistuta": 13, "Ángel Romano": 12, "Paolo Guerrero": 11,
    "Eduardo Vargas": 10,
  },
};

/** Real goals those same players added after 2018. */
export const SCORER_HISTORY_LATER: Partial<Record<"mundial" | "eurocopa" | "copa_america", Record<number, Tally>>> = {
  eurocopa: { 2021: { "Álvaro Morata": 3, "Romelu Lukaku": 4, "Antoine Griezmann": 1 }, 2024: { "Álvaro Morata": 1 } },
  copa_america: { 2019: { "Paolo Guerrero": 3, "Eduardo Vargas": 2 }, 2021: { "Eduardo Vargas": 2 } },
};

export function scorersAsOf(tournament: "mundial" | "eurocopa" | "copa_america", year: number): Tally {
  const tally = { ...SCORER_HISTORY_2018[tournament] };
  for (const [edition, goals] of Object.entries(SCORER_HISTORY_LATER[tournament] ?? {})) {
    if (Number(edition) > year) continue;
    for (const [name, value] of Object.entries(goals)) tally[name] = (tally[name] ?? 0) + value;
  }
  return tally;
}

/** Most club goals in one season, all competitions, up to 2018. Figures vary slightly by source. */
export const SEASON_GOALS_HISTORY: { name: string; value: number; season: string }[] = [
  { name: "Lionel Messi", value: 73, season: "2011/12" },
  { name: "Gerd Müller", value: 67, season: "1972/73" },
  { name: "Ferenc Deák", value: 66, season: "1945/46" },
  { name: "Dixie Dean", value: 63, season: "1927/28" },
  { name: "Cristiano Ronaldo", value: 61, season: "2014/15" },
  { name: "Luis Suárez", value: 59, season: "2015/16" },
  { name: "Mário Jardel", value: 55, season: "2001/02" },
  { name: "Zlatan Ibrahimović", value: 50, season: "2015/16" },
  { name: "Eusébio", value: 50, season: "1967/68" },
  { name: "Ronaldo Nazário", value: 47, season: "1996/97" },
];

/** Official career goals of retired greats. Sources disagree on several of them. */
export const CAREER_GOALS_HISTORY: Tally = {
  "Josef Bican": 805, "Romário": 772, "Pelé": 767, "Puskás": 746, "Gerd Müller": 735,
  "Eusébio": 623, "Alfredo Di Stéfano": 512,
};

/** European Cup / Champions League winners' medals up to 2018. */
export const CHAMPIONS_HISTORY: Tally = {
  "Paco Gento": 6, "Alfredo Di Stéfano": 5, "Paolo Maldini": 5, "Alessandro Costacurta": 5, "José María Zárraga": 5,
  "Sergio Ramos": 4, "Toni Kroos": 4, "Dani Carvajal": 4, "Clarence Seedorf": 4, "Gareth Bale": 4,
  "Marcelo": 4, "Casemiro": 4, "Isco": 4, "Nacho": 4, "Raphaël Varane": 4,
};

/** Those still playing add a medal only if Real Madrid also wins that year in this career. */
export const CHAMPIONS_LATER: Record<number, string[]> = {
  2022: ["Toni Kroos", "Dani Carvajal", "Gareth Bale", "Marcelo", "Casemiro", "Isco", "Nacho"],
  2024: ["Toni Kroos", "Dani Carvajal", "Nacho"],
};

export const WORLD_CUP_TITLES_HISTORY: Tally = {
  "Pelé": 3, "Garrincha": 2, "Didi": 2, "Vavá": 2, "Nílton Santos": 2, "Djalma Santos": 2, "Gilmar": 2,
  "Cafu": 2, "Ronaldo Nazário": 2, "Giuseppe Meazza": 2, "Giovanni Ferrari": 2, "Daniel Passarella": 2,
};
