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
  // Best player in Europe (UEFA, since 2011): there was no Champions League MVP before 2019.
  mejor_jugador_champions: {
    "Cristiano Ronaldo": 3, "Lionel Messi": 2, ...once("Andrés Iniesta", "Franck Ribéry", "Luka Modrić"),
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
