/**
 * Scorium's question bank. Every list is closed and complete for the years named, so a right answer is never refused.
 * The points are the app's own judgement of how obscure an answer is; they are not measured from players.
 * Format per tier: answers split by ";", each "Name|alias|alias". The last word of a name is accepted too.
 */
import { PROMPTS, worth } from './prompts';
import type { Sport } from './types';

export const TIERS = [100, 75, 50, 25, 10] as const;
export type Points = (typeof TIERS)[number]; // the rarity band an answer is filed in
export type Answer = { name: string; keys: string[]; points: number };
export type Question = { id?: string; sport: Sport; q: string; answers: Answer[] };

/** Lower case, no accents or punctuation. */
export const norm = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/[łŁ]/g, 'l').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

// Names that are never a misspelling of one another. They are matched as written, and a country is not known by its last word.
const EXACT = new Set(('iran;iraq;austria;australia;slovakia;slovenia;niger;nigeria;gambia;zambia;mali;malta;malawi;ireland;northern ireland;republic of ireland;iceland;guinea;guinea bissau;equatorial guinea;'
  + 'papua new guinea;ghana;guyana;paraguay;uruguay;germany;germano;mauritania;mauritius;oman;romania;jordan;latvia;lithuania;serbia;syria;sweden;switzerland;swaziland;congo;dr congo;togo;tonga;north korea;south korea;'
  + 'dominica;dominican republic;sudan;south sudan;chile;china;india;indonesia;'
  + 'internacional;atlanta;atalanta;weverton;everton;bremer;rivera;viola;aris;northampton;northampton town;southampton;brighton;brentford;boston;bolton;inter miami;inter milan').split(';'));

// last words that say nothing on their own
const COMMON = new Set(['city', 'united', 'milan', 'madrid', 'munich', 'bilbao', 'belgrade', 'split', 'star', 'club', 'jr', 'sr', 'germany', 'rovers', 'town', 'county', 'wanderers', 'athletic', 'hotspur', 'albion', 'rangers', 'wednesday', 'stadium', 'stadion', 'estadio', 'stade', 'arena', 'park', 'field', 'circuit', 'ring', 'republic', 'states', 'korea', 'africa', 'zealand', 'arabia', 'city', 'janeiro', 'york']);

function make(sport: Sport, q: string, t100: string, t75: string, t50: string, t25: string, t10: string): Question {
  const answers = [t100, t75, t50, t25, t10].flatMap((tier, i) =>
    tier.split(';').map((x) => x.trim()).filter(Boolean).map((entry) => {
      const [name, ...alias] = entry.split('|');
      const full = norm(name);
      const last = full.split(' ').pop()!;
      const keys = [full, ...alias.map(norm), ...(COMMON.has(last) || EXACT.has(full) ? [] : [last])];
      return { name, keys: [...new Set(keys)], points: TIERS[i] };
    }),
  );
  return { sport, q, answers };
}

const CLASSIC: Question[] = [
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
  make('football', 'A club that has won the UEFA Cup or Europa League from 1990 to 2025',
    'CSKA Moscow|CSKA;Shakhtar Donetsk|Shakhtar;Zenit|Zenit St Petersburg;Villarreal', 'Schalke|Schalke 04;Parma;Galatasaray;Feyenoord;Atalanta', 'Valencia;Eintracht Frankfurt|Frankfurt|Eintracht;Ajax;Tottenham|Spurs', 'Juventus|Juve;Porto;Atletico Madrid|Atletico|Atleti;Bayern Munich|Bayern', 'Sevilla;Chelsea;Liverpool;Inter Milan|Inter;Manchester United|Man United|Man Utd'),
  make('football', 'A club that has won the Copa Libertadores',
    'Argentinos Juniors;Once Caldas;LDU Quito|LDU;Velez Sarsfield|Velez', 'Vasco da Gama|Vasco;Colo-Colo|Colo Colo;Botafogo;Atletico Nacional;San Lorenzo', 'Olimpia;Nacional;Cruzeiro;Internacional;Atletico Mineiro;Corinthians;Fluminense;Racing Club|Racing', 'Independiente;Estudiantes;Penarol;Gremio;Sao Paulo;Santos;Palmeiras', 'Boca Juniors|Boca;River Plate|River;Flamengo'),
  make('football', 'A club that has won the FA Cup from 1990 to 2025',
    'Wigan Athletic|Wigan;Portsmouth', 'Crystal Palace|Palace;Everton;Leicester City|Leicester', 'Tottenham|Spurs', 'Liverpool;Manchester City|Man City', 'Arsenal;Chelsea;Manchester United|Man United|Man Utd'),
  make('football', "A nation that has won the men's Copa America",
    'Bolivia', 'Paraguay;Peru', 'Colombia;Chile', '', 'Brazil;Argentina;Uruguay'),
  make('football', 'A nation that has won the Africa Cup of Nations',
    'Sudan;Ethiopia', 'DR Congo;Congo;Zambia', 'Tunisia;Algeria;South Africa', 'Morocco;Ghana;Ivory Coast|Cote d Ivoire', 'Egypt;Cameroon;Nigeria;Senegal'),
];

/*
 * Winners year by year. "Name*3" is three years running, "-" a year with no winner. Each history is turned
 * into many questions (periods, repeat winners, one-time winners), all with complete answer lists.
 */
type Series = { id: string; sport: Sport; ask: string; from: number; to: number; base: number; winners: string; when?: number[] }; // `when` for events not held every year

const SERIES: Series[] = [
  { id: 'wc', sport: 'football', ask: "A nation that won the men's World Cup", when: [1930, 1934, 1938, 1950, 1954, 1958, 1962, 1966, 1970, 1974, 1978, 1982, 1986, 1990, 1994, 1998, 2002, 2006, 2010, 2014, 2018, 2022], base: 0, from: 1930, to: 2022, winners: 'Uruguay,Italy*2,Uruguay,Germany,Brazil*2,England,Brazil,Germany,Argentina,Italy,Argentina,Germany,Brazil,France,Brazil,Italy,Spain,Germany,France,Argentina' },
  { id: 'euro', sport: 'football', ask: "A nation that won the men's Euros", when: [1960, 1964, 1968, 1972, 1976, 1980, 1984, 1988, 1992, 1996, 2000, 2004, 2008, 2012, 2016, 2020, 2024], base: 1, from: 1960, to: 2024, winners: 'Soviet Union,Spain,Italy,Germany,Czechoslovakia,Germany,France,Netherlands,Denmark,Germany,France,Greece,Spain*2,Portugal,Italy,Spain' },
  { id: 'ucl', sport: 'football', ask: 'A club that lifted the European Cup or Champions League (year of the final)', base: 3, from: 1956, to: 2025, winners: 'Real Madrid*5,Benfica*2,AC Milan,Inter Milan*2,Real Madrid,Celtic,Manchester United,AC Milan,Feyenoord,Ajax*3,Bayern Munich*3,Liverpool*2,Nottingham Forest*2,Liverpool,Aston Villa,Hamburg,Liverpool,Juventus,Steaua Bucharest,Porto,PSV Eindhoven,AC Milan*2,Red Star Belgrade,Barcelona,Marseille,AC Milan,Ajax,Juventus,Borussia Dortmund,Real Madrid,Manchester United,Real Madrid,Bayern Munich,Real Madrid,AC Milan,Porto,Liverpool,Barcelona,AC Milan,Manchester United,Barcelona,Inter Milan,Barcelona,Chelsea,Bayern Munich,Real Madrid,Barcelona,Real Madrid*3,Liverpool,Bayern Munich,Chelsea,Real Madrid,Manchester City,Real Madrid,Paris Saint-Germain' },
  { id: 'pl', sport: 'football', ask: 'A Premier League champion (year the season ended)', base: 4, from: 1993, to: 2025, winners: 'Manchester United*2,Blackburn Rovers,Manchester United*2,Arsenal,Manchester United*3,Arsenal,Manchester United,Arsenal,Chelsea*2,Manchester United*3,Chelsea,Manchester United,Manchester City,Manchester United,Manchester City,Chelsea,Leicester City,Chelsea,Manchester City*2,Liverpool,Manchester City*4,Liverpool' },
  { id: 'bdo', sport: 'football', ask: "A men's Ballon d'Or winner", base: 9, from: 1956, to: 2025, winners: 'Stanley Matthews,Alfredo Di Stefano,Raymond Kopa,Alfredo Di Stefano,Luis Suarez,Omar Sivori,Josef Masopust,Lev Yashin,Denis Law,Eusebio,Bobby Charlton,Florian Albert,George Best,Gianni Rivera,Gerd Muller,Johan Cruyff,Franz Beckenbauer,Johan Cruyff*2,Oleg Blokhin,Franz Beckenbauer,Allan Simonsen,Kevin Keegan*2,Karl-Heinz Rummenigge*2,Paolo Rossi,Michel Platini*3,Igor Belanov,Ruud Gullit,Marco van Basten*2,Lothar Matthaus,Jean-Pierre Papin,Marco van Basten,Roberto Baggio,Hristo Stoichkov,George Weah,Matthias Sammer,Ronaldo Nazario,Zinedine Zidane,Rivaldo,Luis Figo,Michael Owen,Ronaldo Nazario,Pavel Nedved,Andriy Shevchenko,Ronaldinho,Fabio Cannavaro,Kaka,Cristiano Ronaldo,Lionel Messi*4,Cristiano Ronaldo*2,Lionel Messi,Cristiano Ronaldo*2,Luka Modric,Lionel Messi,-,Lionel Messi,Karim Benzema,Lionel Messi,Rodri,Ousmane Dembele' },
  { id: 'nba', sport: 'basketball', ask: 'A franchise that won the NBA title', base: 10, from: 1947, to: 2025, winners: 'Golden State Warriors,Baltimore Bullets,Los Angeles Lakers*2,Sacramento Kings,Los Angeles Lakers*3,Philadelphia 76ers,Golden State Warriors,Boston Celtics,Atlanta Hawks,Boston Celtics*8,Philadelphia 76ers,Boston Celtics*2,New York Knicks,Milwaukee Bucks,Los Angeles Lakers,New York Knicks,Boston Celtics,Golden State Warriors,Boston Celtics,Portland Trail Blazers,Washington Wizards,Oklahoma City Thunder,Los Angeles Lakers,Boston Celtics,Los Angeles Lakers,Philadelphia 76ers,Boston Celtics,Los Angeles Lakers,Boston Celtics,Los Angeles Lakers*2,Detroit Pistons*2,Chicago Bulls*3,Houston Rockets*2,Chicago Bulls*3,San Antonio Spurs,Los Angeles Lakers*3,San Antonio Spurs,Detroit Pistons,San Antonio Spurs,Miami Heat,San Antonio Spurs,Boston Celtics,Los Angeles Lakers*2,Dallas Mavericks,Miami Heat*2,San Antonio Spurs,Golden State Warriors,Cleveland Cavaliers,Golden State Warriors*2,Toronto Raptors,Los Angeles Lakers,Milwaukee Bucks,Golden State Warriors,Denver Nuggets,Boston Celtics,Oklahoma City Thunder' },
  { id: 'mvp', sport: 'basketball', ask: 'An NBA regular season MVP', base: 11, from: 1956, to: 2025, winners: 'Bob Pettit,Bob Cousy,Bill Russell,Bob Pettit,Wilt Chamberlain,Bill Russell*3,Oscar Robertson,Bill Russell,Wilt Chamberlain*3,Wes Unseld,Willis Reed,Kareem Abdul-Jabbar*2,Dave Cowens,Kareem Abdul-Jabbar,Bob McAdoo,Kareem Abdul-Jabbar*2,Bill Walton,Moses Malone,Kareem Abdul-Jabbar,Julius Erving,Moses Malone*2,Larry Bird*3,Magic Johnson,Michael Jordan,Magic Johnson*2,Michael Jordan*2,Charles Barkley,Hakeem Olajuwon,David Robinson,Michael Jordan,Karl Malone,Michael Jordan,Karl Malone,Shaquille O Neal,Allen Iverson,Tim Duncan*2,Kevin Garnett,Steve Nash*2,Dirk Nowitzki,Kobe Bryant,LeBron James*2,Derrick Rose,LeBron James*2,Kevin Durant,Stephen Curry*2,Russell Westbrook,James Harden,Giannis Antetokounmpo*2,Nikola Jokic*2,Joel Embiid,Nikola Jokic,Shai Gilgeous-Alexander' },
  { id: 'f1d', sport: 'f1', ask: "A Formula 1 drivers' champion", base: 13, from: 1950, to: 2025, winners: 'Giuseppe Farina,Juan Manuel Fangio,Alberto Ascari*2,Juan Manuel Fangio*4,Mike Hawthorn,Jack Brabham*2,Phil Hill,Graham Hill,Jim Clark,John Surtees,Jim Clark,Jack Brabham,Denny Hulme,Graham Hill,Jackie Stewart,Jochen Rindt,Jackie Stewart,Emerson Fittipaldi,Jackie Stewart,Emerson Fittipaldi,Niki Lauda,James Hunt,Niki Lauda,Mario Andretti,Jody Scheckter,Alan Jones,Nelson Piquet,Keke Rosberg,Nelson Piquet,Niki Lauda,Alain Prost*2,Nelson Piquet,Ayrton Senna,Alain Prost,Ayrton Senna*2,Nigel Mansell,Alain Prost,Michael Schumacher*2,Damon Hill,Jacques Villeneuve,Mika Hakkinen*2,Michael Schumacher*5,Fernando Alonso*2,Kimi Raikkonen,Lewis Hamilton,Jenson Button,Sebastian Vettel*4,Lewis Hamilton*2,Nico Rosberg,Lewis Hamilton*4,Max Verstappen*4,Lando Norris' },
  { id: 'f1c', sport: 'f1', ask: "A Formula 1 constructors' champion", base: 14, from: 1958, to: 2025, winners: 'Vanwall,Cooper*2,Ferrari,BRM,Lotus,Ferrari,Lotus,Brabham*2,Lotus,Matra,Lotus,Tyrrell,Lotus*2,McLaren,Ferrari*3,Lotus,Ferrari,Williams*2,Ferrari*2,McLaren*2,Williams*2,McLaren*4,Williams*3,Benetton,Williams*2,McLaren,Ferrari*6,Renault*2,Ferrari*2,Brawn,Red Bull*4,Mercedes*8,Red Bull*2,McLaren*2' },
  { id: 'gp', sport: 'motogp', ask: 'A premier class motorcycle world champion', base: 15, from: 1949, to: 2025, winners: 'Leslie Graham,Umberto Masetti,Geoff Duke,Umberto Masetti,Geoff Duke*3,John Surtees,Libero Liberati,John Surtees*3,Gary Hocking,Mike Hailwood*4,Giacomo Agostini*7,Phil Read*2,Giacomo Agostini,Barry Sheene*2,Kenny Roberts*3,Marco Lucchinelli,Franco Uncini,Freddie Spencer,Eddie Lawson,Freddie Spencer,Eddie Lawson,Wayne Gardner,Eddie Lawson*2,Wayne Rainey*3,Kevin Schwantz,Mick Doohan*5,Alex Criville,Kenny Roberts Jr,Valentino Rossi*5,Nicky Hayden,Casey Stoner,Valentino Rossi*2,Jorge Lorenzo,Casey Stoner,Jorge Lorenzo,Marc Marquez*2,Jorge Lorenzo,Marc Marquez*4,Joan Mir,Fabio Quartararo,Francesco Bagnaia*2,Jorge Martin,Marc Marquez' },
  { id: 'wim', sport: 'tennis', ask: "A men's Wimbledon champion", base: 16, from: 1968, to: 2025, winners: 'Rod Laver*2,John Newcombe*2,Stan Smith,Jan Kodes,Jimmy Connors,Arthur Ashe,Bjorn Borg*5,John McEnroe,Jimmy Connors,John McEnroe*2,Boris Becker*2,Pat Cash,Stefan Edberg,Boris Becker,Stefan Edberg,Michael Stich,Andre Agassi,Pete Sampras*3,Richard Krajicek,Pete Sampras*4,Goran Ivanisevic,Lleyton Hewitt,Roger Federer*5,Rafael Nadal,Roger Federer,Rafael Nadal,Novak Djokovic,Roger Federer,Andy Murray,Novak Djokovic*2,Andy Murray,Roger Federer,Novak Djokovic*2,-,Novak Djokovic*2,Carlos Alcaraz*2,Jannik Sinner' },
  { id: 'wimw', sport: 'tennis', ask: "A women's Wimbledon champion", base: 17, from: 1968, to: 2025, winners: 'Billie Jean King,Ann Jones,Margaret Court,Evonne Goolagong,Billie Jean King*2,Chris Evert,Billie Jean King,Chris Evert,Virginia Wade,Martina Navratilova*2,Evonne Goolagong,Chris Evert,Martina Navratilova*6,Steffi Graf*2,Martina Navratilova,Steffi Graf*3,Conchita Martinez,Steffi Graf*2,Martina Hingis,Jana Novotna,Lindsay Davenport,Venus Williams*2,Serena Williams*2,Maria Sharapova,Venus Williams,Amelie Mauresmo,Venus Williams*2,Serena Williams*2,Petra Kvitova,Serena Williams,Marion Bartoli,Petra Kvitova,Serena Williams*2,Garbine Muguruza,Angelique Kerber,Simona Halep,-,Ashleigh Barty,Elena Rybakina,Marketa Vondrousova,Barbora Krejcikova,Iga Swiatek' },
  { id: 'rg', sport: 'tennis', ask: "A men's French Open champion", base: -1, from: 1968, to: 2025, winners: 'Ken Rosewall,Rod Laver,Jan Kodes*2,Andres Gimeno,Ilie Nastase,Bjorn Borg*2,Adriano Panatta,Guillermo Vilas,Bjorn Borg*4,Mats Wilander,Yannick Noah,Ivan Lendl,Mats Wilander,Ivan Lendl*2,Mats Wilander,Michael Chang,Andres Gomez,Jim Courier*2,Sergi Bruguera*2,Thomas Muster,Yevgeny Kafelnikov,Gustavo Kuerten,Carlos Moya,Andre Agassi,Gustavo Kuerten*2,Albert Costa,Juan Carlos Ferrero,Gaston Gaudio,Rafael Nadal*4,Roger Federer,Rafael Nadal*5,Stan Wawrinka,Novak Djokovic,Rafael Nadal*4,Novak Djokovic,Rafael Nadal,Novak Djokovic,Carlos Alcaraz*2' },
  { id: 'uso', sport: 'tennis', ask: "A men's US Open champion", base: -1, from: 1968, to: 2025, winners: 'Arthur Ashe,Rod Laver,Ken Rosewall,Stan Smith,Ilie Nastase,John Newcombe,Jimmy Connors,Manuel Orantes,Jimmy Connors,Guillermo Vilas,Jimmy Connors,John McEnroe*3,Jimmy Connors*2,John McEnroe,Ivan Lendl*3,Mats Wilander,Boris Becker,Pete Sampras,Stefan Edberg*2,Pete Sampras,Andre Agassi,Pete Sampras*2,Patrick Rafter*2,Andre Agassi,Marat Safin,Lleyton Hewitt,Pete Sampras,Andy Roddick,Roger Federer*5,Juan Martin del Potro,Rafael Nadal,Novak Djokovic,Andy Murray,Rafael Nadal,Marin Cilic,Novak Djokovic,Stan Wawrinka,Rafael Nadal,Novak Djokovic,Rafael Nadal,Dominic Thiem,Daniil Medvedev,Carlos Alcaraz,Novak Djokovic,Jannik Sinner,Carlos Alcaraz' },
];

/** How obscure the players are who only appear in the French and US Open histories. */
const EXTRA: Record<string, Points> = Object.fromEntries(
  ([[100, 'Andres Gimeno,Manuel Orantes,Andres Gomez,Albert Costa,Gaston Gaudio'], [75, 'Ken Rosewall,Adriano Panatta,Sergi Bruguera,Thomas Muster,Yevgeny Kafelnikov,Carlos Moya'], [50, 'Ilie Nastase,Guillermo Vilas,Yannick Noah,Michael Chang,Jim Courier,Juan Carlos Ferrero,Patrick Rafter,Marat Safin,Juan Martin del Potro,Marin Cilic,Dominic Thiem'], [25, 'Mats Wilander,Ivan Lendl,Gustavo Kuerten,Stan Wawrinka,Andy Roddick,Daniil Medvedev']] as [Points, string][]).flatMap(([p, names]) => names.split(',').map((n) => [n, p])),
);

export const years = (winners: string) => winners.split(',').flatMap((w) => { const [name, n] = w.split('*'); return Array<string>(Number(n ?? 1)).fill(name); });

function built(x: Series): Question[] {
  const list = years(x.winners);
  // the same player or club keeps the fame rating it has in every question
  const known = new Map<string, Answer>();
  for (const q of CLASSIC.filter((c) => c.sport === x.sport)) for (const a of q.answers) known.set(a.name, a);
  if (x.base >= 0) for (const a of CLASSIC[x.base].answers) known.set(a.name, a);
  const answer = (name: string): Answer => {
    const k = known.get(name);
    const full = norm(name);
    return { name, keys: k?.keys ?? [full, full.split(' ').pop()!], points: k?.points ?? EXTRA[name] ?? 50 };
  };

  const out: Question[] = [];
  // the hand-written question already covers this list
  const seen = new Set<string>(x.base >= 0 ? [CLASSIC[x.base].answers.map((a) => a.name).sort().join()] : []);
  const add = (suffix: string, from: number, to: number, keep: (wins: number) => boolean = () => true) => {
    const wins = new Map<string, number>();
    list.forEach((n, i) => {
      const year = x.when?.[i] ?? x.from + i;
      if (year >= from && year <= to && n !== '-') wins.set(n, (wins.get(n) ?? 0) + 1);
    });
    const names = [...wins.keys()].filter((n) => keep(wins.get(n)!));
    const signature = [...names].sort().join();
    if (names.length < 3 || seen.has(signature)) return;
    seen.add(signature);
    const answers = names.map(answer);
    // the rarest answer in any question is worth full marks
    const top = Math.max(...answers.map((a) => a.points));
    out.push({ id: `${x.id}:${suffix}:${from}-${to}`, sport: x.sport, q: `${x.ask}${suffix} from ${from} to ${to}`, answers: answers.map((a) => (a.points === top && top >= 50 ? { ...a, points: 100 } : a)) });
  };

  const first = Math.ceil(x.from / 5) * 5;
  for (const span of [10, 15, 20, 30]) for (let y = first; y + span - 1 <= x.to; y += 5) add('', y, y + span - 1);
  for (let y = first + 10; y < x.to - 5; y += 5) {
    add('', y, x.to);
    add('', x.from, y - 1);
  }
  for (const [from, to] of [[x.from, x.to], [1970, x.to], [1980, x.to], [1990, x.to], [2000, x.to], [x.from, 1989], [x.from, 1999]]) {
    if (from < x.from) continue;
    add(' who won it more than once', from, to, (n) => n > 1);
    add(' who won it exactly once', from, to, (n) => n === 1);
  }
  return out;
}

/* Each rarity band is spread into uneven scores, fixed per name. Only the rarest answer of a question gets 100. */
const RANGE: Record<number, [number, number]> = { 100: [91, 99], 75: [71, 89], 50: [46, 69], 25: [23, 44], 10: [6, 19] };
const hash = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

function scored(q: Question): Question {
  const rarest = q.answers.filter((a) => a.points === 100).sort((a, b) => hash(b.name) - hash(a.name))[0];
  return {
    ...q,
    answers: q.answers.map((a) => {
      const [lo, hi] = RANGE[a.points];
      let v = lo + (hash(a.name) % (hi - lo + 1));
      if (v % 5 === 0) v += 1;
      return { ...a, points: a === rarest ? 100 : v };
    }),
  };
}

const HAND: Question[] = [...CLASSIC.map((q, i) => ({ ...q, id: `c${i}` })), ...SERIES.flatMap(built)].map(scored);
export const HISTORIES = SERIES;

/* The large bank built from public match databases (see scripts/questions.py). It is read on first use, so starting the app does not wait for it. */
type Bank = { n: (string | string[])[]; q: [number, string, string, [number, number][]][] };
const BANK_SPORTS: Sport[] = ['football', 'basketball', 'f1', 'motogp', 'tennis'];
let all: Question[] | null = null;

export function questions(): Question[] {
  if (all) return all;
  const bank = require('../../assets/scorium.json') as Bank;
  const built = bank.q.map(([sport, kind, q, list]): Question => {
    let answers: Answer[] | null = null;
    return {
      id: `${kind}:${hash(q).toString(36)}`,
      sport: BANK_SPORTS[sport],
      q,
      // spellings are only worked out for the questions actually asked
      get answers() {
        return (answers ??= list.map(([i, points]) => {
          const entry = bank.n[i];
          const [name, ...alias] = typeof entry === 'string' ? [entry] : entry;
          const full = norm(name);
          const last = full.split(' ').pop()!;
          return { name, keys: [...new Set([full, ...alias.map(norm), ...(COMMON.has(last) || EXACT.has(full) ? [] : [last])])], points };
        }));
      },
    };
  });
  return (all = [...curated(), ...HAND, ...built]);
}

let written: Question[] | null = null;
function curated(): Question[] {
  return (written ??= PROMPTS.map(({ id, q, names }): Question => ({
    id, q, sport: 'football',
    answers: names.map((entry, i) => {
      const [name, ...alias] = entry.split('|');
      const full = norm(name);
      const last = full.split(' ').pop()!;
      // a club is not known by its last word, a person is
      const person = !/^(career|squad(9|1[0-4]):|list(7|8|18):)/.test(id) && !COMMON.has(last);
      return { name, keys: [...new Set([full, ...alias.map(norm), ...(person ? [last] : [])])], points: worth(i, names.length, id) };
    }),
  })));
}

/** Normal is what most fans could answer; Niche is old tournaments, squads and races. */
export type Level = 'normal' | 'niche';
const levels = new Map<string, Question[]>();
export function pool(level: Level, footballOnly: boolean): Question[] {
  const key = level + footballOnly;
  let list = levels.get(key);
  if (!list) {
    // Normal never touches the big bank, so starting a game is instant
    const from = level === 'normal' ? [...curated(), ...HAND.filter((q) => q.answers.length >= 4)] : questions().slice(curated().length + HAND.length);
    levels.set(key, (list = footballOnly ? from.filter((q) => q.sport === 'football') : from));
  }
  return list;
}
/** Questions long enough to keep naming answers for a minute. */
const long = new Map<string, Question[]>();
export function rushPool(level: Level, footballOnly: boolean) {
  const key = level + footballOnly;
  let list = long.get(key);
  if (!list) long.set(key, (list = pool(level, footballOnly).filter((q) => q.answers.length >= 10)));
  return list;
}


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

// words people leave off a club or venue name; none of them is anyone's surname
const TAIL = /( (fc|cf|afc|sc|fk|sk|town|city|united|county|rovers|wanderers|athletic|hotspur|albion|rangers|argyle|hove albion|stadium|stadion|arena|circuit|grand prix|gp))+$/;
const HEAD = /^((fc|afc|cf|ac|as|ss|sv|vfb|vfl|rc|sc) )+/;
// places with two big clubs: the name alone does not say which
const TWINS = new Set(['manchester', 'sheffield', 'bristol', 'madrid']);

/** A name without "FC", "Town", "Stadium" and the like: "Ipswich Town" is also "Ipswich". */
function core(s: string) {
  const c = s.replace(/^saint /, 'st ').replace(HEAD, '').replace(TAIL, '');
  return c.length >= 3 ? c : s;
}
/** "Manchester City" and "Manchester United" share a core but say different things after it. */
const ending = (s: string) => (TAIL.exec(s.replace(/^saint /, 'st ').replace(HEAD, ''))?.[0] ?? '').replace(/ (fc|cf|afc|sc|fk|sk)(?= |$)/g, '').trim();
const clash = (a: string, b: string) => { const [x, y] = [ending(a), ending(b)]; return !!x && !!y && x !== y; };

export function judge(question: Question, typed: string): Verdict {
  const t = norm(typed);
  if (!t) return { kind: 'wrong' };
  const c = core(t);
  const where = (test: (a: Answer) => boolean) => question.answers.filter(test);
  // from the surest reading to the loosest; the first that finds anything decides
  const reads = [
    () => where((a) => a.keys[0] === t), // a full name beats a shared surname
    () => where((a) => a.keys.includes(t)),
    () => where((a) => a.keys.some((k) => core(k) === c && !clash(t, k))),
    () => where((a) => t.includes(' ') && a.keys[0].endsWith(` ${t}`)), // "van basten", "de bruyne"
    () => where((a) => !EXACT.has(t) && a.keys.some((k) => close(t, k) && !clash(t, k))),
    () => where((a) => !EXACT.has(t) && !EXACT.has(c) && a.keys.some((k) => close(c, core(k)) && !clash(t, k))),
  ];
  for (const read of reads) {
    const found = read();
    if (found.length > 1) return { kind: 'unclear' };
    if (found.length === 1) {
      const short = c === t && TWINS.has(t) && !found[0].keys.includes(t);
      return short ? { kind: 'unclear' } : { kind: 'goal', answer: found[0] };
    }
  }
  return { kind: 'wrong' };
}

/** Which hand-written question each history belongs with, so both count as one competition. */
const SAME: Record<string, number> = { wc: 0, euro: 1, ucl: 3, pl: 4, bdo: 9, nba: 10, mvp: 11, f1d: 13, f1c: 14, gp: 15, wim: 16, wimw: 17 };
export const topic = (q: Question) => {
  if (/^c\d/.test(q.id!)) return q.id!;
  const series = q.id!.split(':')[0];
  // careers share 24 places between them, so they make up a little under half of a football round
  const career = /^career(\d+)/.exec(series);
  if (career) return `career${Number(career[1]) % 24}`;
  return series in SAME ? `c${SAME[series]}` : series;
};

/**
 * `n` questions, taking the sports in turn. Within a sport the competition used least in this game goes
 * next, so one trophy cannot take over a round, and questions not asked before come first.
 */
export function draw(n: number, seen: ReadonlySet<string> = new Set(), pool: Question[] = questions(), random: () => number = Math.random): Question[] {
  const shuffle = <T>(a: T[]) => a.map((x) => [random(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const piles = shuffle([...new Set(pool.map((q) => q.sport))]).map((s) => shuffle(pool.filter((q) => q.sport === s)));
  const used = new Map<string, number>();
  const out: Question[] = [];
  while (out.length < n && piles.some((p) => p.length)) {
    for (const p of piles) {
      if (out.length >= n || !p.length) continue;
      const least = Math.min(...p.map((q) => used.get(topic(q)) ?? 0));
      const open = p.filter((q) => (used.get(topic(q)) ?? 0) === least);
      // pick the competition first, so one with hundreds of variants is no likelier than one with a single question
      const unseen = open.filter((q) => !seen.has(q.id!));
      const from = unseen.length ? unseen : open;
      const topics = [...new Set(from.map(topic))];
      const chosen = topics[Math.floor(random() * topics.length)];
      const q = from.find((x) => topic(x) === chosen)!;
      p.splice(p.indexOf(q), 1);
      used.set(chosen, (used.get(chosen) ?? 0) + 1);
      out.push(q);
    }
  }
  return shuffle(out);
}

const PACK_OF: Record<string, string> = { wc: 'nations', euro: 'nations', ucl: 'clubs', pl: 'clubs', bdo: 'bdo', nba: 'basketball', mvp: 'basketball', f1d: 'f1', f1c: 'f1', gp: 'motogp', wim: 'tennis', wimw: 'tennis', rg: 'tennis', uso: 'tennis' };
// the hand-written questions, in order
const CLASSIC_PACK = ['nations', 'nations', 'nations', 'clubs', 'clubs', 'clubs', 'clubs', 'clubs', 'clubs', 'bdo', 'basketball', 'basketball', 'basketball', 'f1', 'f1', 'motogp', 'tennis', 'tennis', 'clubs', 'clubs', 'clubs', 'nations', 'nations'];

export const PACKS = [
  { id: 'careers', label: 'Who played where' },
  { id: 'squads', label: 'Squads and leagues' },
  { id: 'clubs', label: 'Club champions' },
  { id: 'nations', label: 'World Cup and Euros' },
  { id: 'bdo', label: "Ballon d'Or" },
  { id: 'basketball', label: 'Basketball' },
  { id: 'f1', label: 'Formula 1' },
  { id: 'motogp', label: 'MotoGP' },
  { id: 'tennis', label: 'Tennis' },
  { id: 'nick', label: 'Nicknames and fun facts' },
];
/** Bank categories are named by their subject, so the pack follows from the start of the name. */
const bankPack = (kind: string) => (/^(nick|fact)/.test(kind) ? 'nick' : /^(wc|int)/.test(kind) ? 'nations' : kind.startsWith('eng') ? 'clubs' : kind.startsWith('nba') ? 'basketball' : kind.startsWith('f1') ? 'f1' : undefined);
const packs = new Map<string, Question[]>();
export const packQuestions = (pack: string) => packs.get(pack) ?? packs.set(pack, questions().filter((q) => {
  if (/^c\d/.test(q.id!)) return CLASSIC_PACK[Number(q.id!.slice(1))] === pack;
  const kind = q.id!.split(':')[0];
  if (/^career\d/.test(kind)) return pack === 'careers';
  if (/^(squad|list)\d/.test(kind)) return pack === 'squads';
  return (PACK_OF[kind] ?? bankPack(kind)) === pack;
})).get(pack)!;

/** The same seven for everyone on a given date: the date seeds the shuffle. */
export function daily(date: string, n: number, pool: Question[] = questions()): Question[] {
  let h = 2166136261;
  for (const c of date) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const random = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  return draw(n, new Set(), pool, random);
}
