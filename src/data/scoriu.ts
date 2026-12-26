/**
 * Scoriu's question bank. Every list is closed and complete for the years named, so a right answer is never refused.
 * The points are the app's own judgement of how obscure an answer is; they are not measured from players.
 * Format per tier: answers split by ";", each "Name|alias|alias". The last word of a name is accepted too.
 */
import type { Sport } from './types';

export const TIERS = [100, 75, 50, 25, 10] as const;
export type Points = (typeof TIERS)[number];
export type Answer = { name: string; keys: string[]; points: Points };
export type Question = { sport: Sport; q: string; answers: Answer[] };

/** Lower case, no accents or punctuation. */
export const norm = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/[łŁ]/g, 'l').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

// last words that say nothing on their own
const COMMON = new Set(['city', 'united', 'milan', 'madrid', 'munich', 'bilbao', 'belgrade', 'split', 'star', 'club', 'jr', 'sr', 'germany']);

function make(sport: Sport, q: string, t100: string, t75: string, t50: string, t25: string, t10: string): Question {
  const answers = [t100, t75, t50, t25, t10].flatMap((tier, i) =>
    tier.split(';').map((x) => x.trim()).filter(Boolean).map((entry) => {
      const [name, ...alias] = entry.split('|');
      const full = norm(name);
      const last = full.split(' ').pop()!;
      const keys = [full, ...alias.map(norm), ...(COMMON.has(last) ? [] : [last])];
      return { name, keys: [...new Set(keys)], points: TIERS[i] };
    }),
  );
  return { sport, q, answers };
}

export const QUESTIONS: Question[] = [
  make('football', "A nation that has won the men's World Cup",
    'Uruguay', '', 'England;Spain', 'Italy;France', 'Brazil;Germany|West Germany;Argentina'),
  make('football', "A nation that has won the men's Euros",
    'Czechoslovakia|Czech', 'Soviet Union|USSR;Denmark', 'Netherlands|Holland;Greece', 'France;Portugal;Italy', 'Spain;Germany|West Germany'),
  make('football', 'A nation that hosted or co-hosted a World Cup from 1930 to 2026',
    'Switzerland;Chile;Sweden', 'Uruguay;Canada', 'Argentina;Japan;South Korea|Korea;Spain;England', 'Italy;France;Mexico;South Africa;Russia;Germany|West Germany', 'Qatar;Brazil;United States|USA|US|America'),
  make('football', 'A club that has won the European Cup or Champions League',
    'Steaua Bucharest|Steaua|FCSB;Feyenoord;Aston Villa;Red Star Belgrade|Red Star|Crvena Zvezda', 'Nottingham Forest|Forest;Hamburg|HSV;Celtic;PSV Eindhoven|PSV', 'Marseille|OM;Borussia Dortmund|Dortmund|BVB;Porto;Benfica', 'Ajax;Inter Milan|Inter|Internazionale;Juventus|Juve;Manchester City|Man City;Paris Saint-Germain|PSG|Paris;Chelsea', 'Real Madrid|Real;AC Milan|Milan;Liverpool;Bayern Munich|Bayern;Barcelona|Barca;Manchester United|Man United|Man Utd'),
  make('football', 'A club that has won the Premier League since 1992',
    'Blackburn Rovers|Blackburn', 'Leicester City|Leicester', 'Arsenal;Chelsea', 'Liverpool', 'Manchester United|Man United|Man Utd;Manchester City|Man City'),
  make('football', 'A club that has been champion of Spain',
    'Real Betis|Betis', 'Sevilla;Deportivo La Coruna|Deportivo|Depor', 'Real Sociedad|Sociedad;Valencia', 'Athletic Bilbao|Athletic Club|Athletic|Bilbao;Atletico Madrid|Atletico|Atleti', 'Real Madrid|Real;Barcelona|Barca'),
  make('football', 'A club that has been champion of Italy',
    'Pro Vercelli|Vercelli;Casale;Novese', 'Genoa;Bologna;Cagliari;Hellas Verona|Verona', 'Torino;Fiorentina;Sampdoria', 'Roma|AS Roma;Lazio', 'Juventus|Juve;Inter Milan|Inter|Internazionale;AC Milan|Milan;Napoli'),
  make('football', 'A club that has won the Bundesliga since 1963',
    'Eintracht Braunschweig|Braunschweig;1860 Munich|TSV 1860|1860', 'Nurnberg|Nuremberg;Kaiserslautern;Koln|Cologne|FC Koln|Koeln', 'Wolfsburg;Stuttgart;Hamburg|HSV;Werder Bremen|Werder|Bremen', 'Borussia Monchengladbach|Monchengladbach|Gladbach;Bayer Leverkusen|Leverkusen', 'Bayern Munich|Bayern;Borussia Dortmund|Dortmund|BVB'),
  make('football', 'A club that has been champion of Greece',
    'Larissa|AEL|Larisa', 'Aris|Aris Thessaloniki', 'PAOK', 'AEK|AEK Athens', 'Olympiacos|Olympiakos;Panathinaikos'),
  make('football', "A men's Ballon d'Or winner from 1956 to 2025",
    'Raymond Kopa;Omar Sivori;Josef Masopust;Denis Law;Florian Albert;Allan Simonsen;Igor Belanov', 'Stanley Matthews;Luis Suarez;Lev Yashin;Gianni Rivera;Gerd Muller;Oleg Blokhin;Matthias Sammer', 'Alfredo Di Stefano|Di Stefano;Eusebio;Bobby Charlton;George Best;Franz Beckenbauer;Kevin Keegan;Karl-Heinz Rummenigge;Paolo Rossi;Lothar Matthaus;Jean-Pierre Papin;Hristo Stoichkov;George Weah;Michael Owen;Pavel Nedved;Fabio Cannavaro', 'Johan Cruyff|Cruijff;Michel Platini;Ruud Gullit;Marco van Basten|Van Basten;Roberto Baggio;Ronaldo Nazario|Ronaldo|R9|Brazilian Ronaldo;Rivaldo;Luis Figo;Andriy Shevchenko|Sheva;Kaka;Rodri;Ousmane Dembele;Zinedine Zidane|Zizou;Ronaldinho', 'Lionel Messi|Leo Messi;Cristiano Ronaldo|CR7|Cristiano|Ronaldo;Luka Modric;Karim Benzema'),
  make('basketball', 'A franchise that has won an NBA title',
    'Baltimore Bullets', 'Atlanta Hawks|St Louis Hawks;Washington Wizards|Washington Bullets|Wizards;Sacramento Kings|Rochester Royals|Kings;Portland Trail Blazers|Trail Blazers|Blazers', 'Houston Rockets;Dallas Mavericks|Mavs;Toronto Raptors;Cleveland Cavaliers|Cavs;Oklahoma City Thunder|OKC|Thunder|Seattle SuperSonics|Sonics', 'Philadelphia 76ers|Sixers|76ers;Detroit Pistons;Milwaukee Bucks;Denver Nuggets;New York Knicks;Miami Heat;San Antonio Spurs', 'Boston Celtics;Los Angeles Lakers|LA Lakers;Golden State Warriors;Chicago Bulls'),
  make('basketball', 'An NBA regular season MVP',
    'Wes Unseld;Dave Cowens;Bob McAdoo', 'Bob Pettit;Bob Cousy;Willis Reed;Bill Walton;Oscar Robertson', 'Moses Malone;Julius Erving|Dr J;David Robinson;Charles Barkley;Karl Malone;Steve Nash;Derrick Rose;Joel Embiid;Bill Russell;Wilt Chamberlain|Wilt', 'Kareem Abdul-Jabbar|Kareem|Lew Alcindor|Abdul Jabbar;Hakeem Olajuwon;Allen Iverson;Tim Duncan;Kevin Garnett;Dirk Nowitzki;Russell Westbrook;James Harden;Larry Bird;Magic Johnson|Magic;Shaquille O Neal|Shaq|ONeal;Kevin Durant;Shai Gilgeous-Alexander|SGA|Shai', 'Michael Jordan;LeBron James|Lebron;Stephen Curry|Steph;Kobe Bryant|Kobe;Giannis Antetokounmpo|Giannis;Nikola Jokic'),
  make('basketball', 'A club that has been champion of Europe (EuroLeague or its forerunners)',
    'ASK Riga|Riga;Bosna|Bosna Sarajevo;Banco di Roma|Virtus Roma|Roma;Dinamo Tbilisi|Tbilisi;Cantu', 'Varese;Cibona|Cibona Zagreb;Limoges;Joventut Badalona|Joventut|Badalona;Jugoplastika|Split|Pop 84;Partizan|Partizan Belgrade', 'Zalgiris;Virtus Bologna|Kinder Bologna|Bologna;Olimpia Milano|Milan|Milano|Armani', 'Maccabi Tel Aviv|Maccabi;CSKA Moscow|CSKA;Anadolu Efes|Efes;Fenerbahce;Barcelona|Barca', 'Real Madrid;Panathinaikos;Olympiacos|Olympiakos'),
  make('f1', "A Formula 1 world drivers' champion from 1950 to 2025",
    'Mike Hawthorn;Phil Hill;Denny Hulme;John Surtees', 'Giuseppe Farina|Nino Farina;Alberto Ascari;Jack Brabham;Jochen Rindt;Alan Jones;Jody Scheckter;Keke Rosberg', 'Graham Hill;Jim Clark;Jackie Stewart;Emerson Fittipaldi;James Hunt;Mario Andretti;Nelson Piquet;Nigel Mansell;Damon Hill;Jacques Villeneuve;Juan Manuel Fangio', 'Niki Lauda;Alain Prost;Mika Hakkinen;Kimi Raikkonen|Kimi;Jenson Button;Nico Rosberg;Ayrton Senna;Lando Norris', 'Michael Schumacher;Lewis Hamilton;Max Verstappen;Sebastian Vettel;Fernando Alonso'),
  make('f1', "A Formula 1 constructors' champion from 1958 to 2025",
    'Vanwall', 'BRM;Matra;Cooper', 'Tyrrell;Brabham;Brawn|Brawn GP;Benetton', 'Lotus;Williams;Renault', 'Ferrari;McLaren;Red Bull;Mercedes'),
  make('motogp', 'A premier class motorcycle world champion (500cc or MotoGP) from 1949 to 2025',
    'Leslie Graham|Les Graham;Umberto Masetti;Libero Liberati;Gary Hocking;Marco Lucchinelli;Franco Uncini', 'Geoff Duke;John Surtees;Phil Read;Alex Criville;Kenny Roberts Jr', 'Mike Hailwood;Giacomo Agostini|Ago;Kenny Roberts|Kenny Roberts Sr;Freddie Spencer;Eddie Lawson;Wayne Gardner;Wayne Rainey;Kevin Schwantz;Barry Sheene', 'Mick Doohan;Nicky Hayden;Joan Mir;Fabio Quartararo;Jorge Martin;Casey Stoner', 'Valentino Rossi|Vale;Marc Marquez;Jorge Lorenzo;Francesco Bagnaia|Pecco'),
  make('tennis', "A men's Wimbledon singles champion from 1968 to 2025",
    'Jan Kodes;Richard Krajicek', 'Stan Smith;John Newcombe;Pat Cash;Michael Stich', 'Arthur Ashe;Rod Laver;Jimmy Connors;Stefan Edberg;Goran Ivanisevic;Lleyton Hewitt', 'Bjorn Borg;John McEnroe;Boris Becker;Andre Agassi;Pete Sampras;Andy Murray', 'Roger Federer;Rafael Nadal|Rafa;Novak Djokovic;Carlos Alcaraz;Jannik Sinner'),
  make('tennis', "A women's Wimbledon singles champion from 1968 to 2025",
    'Ann Jones;Conchita Martinez;Marion Bartoli', 'Evonne Goolagong|Cawley;Virginia Wade;Jana Novotna;Marketa Vondrousova;Barbora Krejcikova', 'Margaret Court;Lindsay Davenport;Amelie Mauresmo;Garbine Muguruza;Elena Rybakina;Ashleigh Barty|Ash Barty;Billie Jean King;Petra Kvitova', 'Chris Evert;Martina Hingis;Angelique Kerber;Simona Halep;Iga Swiatek', 'Martina Navratilova;Steffi Graf;Serena Williams|Serena;Venus Williams|Venus;Maria Sharapova'),
];

/** One typo in a longer word, two in a very long one. */
function close(a: string, b: string) {
  const max = b.length >= 10 ? 2 : b.length >= 5 ? 1 : 0;
  if (Math.abs(a.length - b.length) > max) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length] <= max;
}

export type Verdict = { kind: 'goal'; answer: Answer } | { kind: 'unclear' } | { kind: 'wrong' };

export function judge(question: Question, typed: string): Verdict {
  const t = norm(typed);
  if (!t) return { kind: 'wrong' };
  // a full name beats a shared surname
  const byName = question.answers.filter((a) => a.keys[0] === t);
  const exact = byName.length ? byName : question.answers.filter((a) => a.keys.includes(t));
  const found = exact.length ? exact : question.answers.filter((a) => a.keys.some((k) => close(t, k)));
  if (found.length === 1) return { kind: 'goal', answer: found[0] };
  return { kind: found.length ? 'unclear' : 'wrong' };
}

/** `n` questions in random order, taking the sports in turn so one sport cannot fill the game. */
export function draw(n: number): Question[] {
  const shuffle = <T>(a: T[]) => a.map((x) => [Math.random(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const piles = shuffle([...new Set(QUESTIONS.map((q) => q.sport))]).map((s) => shuffle(QUESTIONS.filter((q) => q.sport === s)));
  const out: Question[] = [];
  while (out.length < n && piles.some((p) => p.length)) for (const p of piles) if (p.length && out.length < n) out.push(p.pop()!);
  return shuffle(out);
}
