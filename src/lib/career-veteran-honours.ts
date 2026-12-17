/** Finite pre-2019 snapshot. Years denote the year of conquest (not season start).
 * Sources: messi.com/en/honours-and-achievements/;
 * olympics.com/en/news/neymar-career-in-numbers-trophies-records-medals-awards;
 * realmadrid.com/en-US/the-club/history/football-legends/{luka-modric,karim-benzema};
 * transfermarkt.com player achievements: 8198, 38253, 27992, 18922, 342229.
 * Kept separate from alternate-world results; never counts as the user's trophies.
 */
export const VETERAN_HONOURS: Record<string, Record<string, number[]>> = {
  messi: {
    laliga: [2005, 2006, 2009, 2010, 2011, 2013, 2015, 2016, 2018],
    copa_rey: [2009, 2012, 2015, 2016, 2017, 2018],
    supercopa_espana: [2005, 2006, 2009, 2010, 2011, 2013, 2016, 2018],
    supercopa_uefa: [2009, 2011, 2015], mundial_clubes: [2009, 2011, 2015],
    golden_boy: [2005], balon_oro_mundial: [2014], goleador_laliga: [2010, 2012, 2013, 2017, 2018],
    'Mundial Sub-20': [2005], 'Juegos Olímpicos': [2008],
    'Jugador Mundial FIFA': [2009], 'Mejor jugador de Europa UEFA': [2011, 2015],
  },
  cristiano: {
    premier: [2007, 2008, 2009], fa_cup: [2004], efl_cup: [2006, 2009], community_shield: [2007, 2008],
    laliga: [2012, 2017], copa_rey: [2011, 2014], supercopa_espana: [2012, 2017],
    supercopa_uefa: [2014, 2016, 2017], mundial_clubes: [2008, 2014, 2016, 2017],
    eurocopa: [2016], the_best: [2016, 2017], puskas: [2009],
    goleador_premier: [2008], goleador_laliga: [2011, 2014, 2015],
    'Supercopa de Portugal': [2002], 'Jugador Mundial FIFA': [2008],
    'Mejor jugador de Europa UEFA': [2014, 2016, 2017],
  },
  neymar: {
    libertadores: [2011], recopa_sudamericana: [2012], copa_brasil: [2010],
    laliga: [2015, 2016], copa_rey: [2015, 2016, 2017], supercopa_espana: [2013],
    mundial_clubes: [2015], ligue_1: [2018], copa_fracia: [2018], trofeo_campeones_fracia: [2018],
    confederaciones: [2013], puskas: [2011],
    'Campeonato Paulista': [2010, 2011, 2012], 'Copa de la Liga de Francia': [2018],
    'Juegos Olímpicos': [2016], 'Balón de Oro de la Copa Confederaciones': [2013],
    'Futbolista sudamericano del año': [2011, 2012],
  },
  lewandowski: {
    bundesliga: [2011, 2012, 2015, 2016, 2017, 2018], dfb_pokal: [2012, 2016],
    supercopa_alemania: [2013, 2016, 2017, 2018], goleador_bundesliga: [2014, 2016, 2018],
    'Liga de Polonia': [2010], 'Copa de Polonia': [2009], 'Supercopa de Polonia': [2009],
    'Goleador de la Liga de Polonia': [2010],
  },
  modric: {
    laliga: [2017], copa_rey: [2014], supercopa_espana: [2012, 2017],
    mundial_clubes: [2014, 2016, 2017, 2018], supercopa_uefa: [2014, 2016, 2017],
    the_best: [2018], balon_oro_mundial: [2018],
    'Liga de Croacia': [2006, 2007, 2008], 'Copa de Croacia': [2007, 2008],
    'Supercopa de Croacia': [2006], 'Mejor jugador de Europa UEFA': [2018],
  },
  benzema: {
    ligue_1: [2005, 2006, 2007, 2008], copa_fracia: [2008], trofeo_campeones_fracia: [2006, 2007],
    laliga: [2012, 2017], copa_rey: [2011, 2014], supercopa_espana: [2012, 2017],
    mundial_clubes: [2014, 2016, 2017, 2018], supercopa_uefa: [2014, 2016, 2017], goleador_ligue_1: [2008],
  },
  mbappe: {
    ligue_1: [2017, 2018], copa_fracia: [2018], trofeo_campeones_fracia: [2018], golden_boy: [2017],
    'Copa de la Liga de Francia': [2018], 'Mejor jugador joven del Mundial': [2018], 'Trofeo Kopa': [2018],
  },
  rodri: { supercopa_uefa: [2018] },
  vinicius: { mundial_clubes: [2018] },
  kane: { bota_oro_mundial: [2018], goleador_premier: [2016, 2017] },
};

export const VETERAN_DEBUTS: Record<string, number> = {
  messi: 2004, cristiano: 2002, neymar: 2009, lewandowski: 2006, modric: 2003,
  benzema: 2004, mbappe: 2015, haaland: 2016, rodri: 2015, vinicius: 2017, saka: 2018, kane: 2009,
};
