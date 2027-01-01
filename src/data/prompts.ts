/**
 * Mainstream questions with several right answers, written by hand. Answers run from the one everybody says
 * to the one hardly anybody does; the order decides the points. "Name|other spelling|another".
 * Careers are senior competitive football, loans included. Players still active are asked about up to a stated season.
 */
const MU = 'Manchester United|Man United|Man Utd|Man U';
const MC = 'Manchester City|Man City';
const TOT = 'Tottenham Hotspur|Tottenham|Spurs';
const PSG = 'Paris Saint-Germain|PSG|Paris';
const RM = 'Real Madrid|Real';
const ATM = 'Atletico Madrid|Atletico|Atleti';
const BAR = 'Barcelona|Barca';
const INT = 'Inter Milan|Inter|Internazionale';
const MIL = 'AC Milan|Milan';
const JUV = 'Juventus|Juve';
const BAY = 'Bayern Munich|Bayern';
const BVB = 'Borussia Dortmund|Dortmund|BVB';
const LEV = 'Bayer Leverkusen|Leverkusen';
const WH = 'West Ham United|West Ham';
const AV = 'Aston Villa|Villa';
const NEW = 'Newcastle United|Newcastle';
const LAG = 'LA Galaxy|Los Angeles Galaxy|Galaxy';
const NYC = 'New York City FC|New York City|NYCFC';
const SCP = 'Sporting CP|Sporting|Sporting Lisbon';
const WBA = 'West Bromwich Albion|West Brom|WBA';
const PAL = 'Crystal Palace|Palace';
const QPR = 'Queens Park Rangers|QPR';
const SHE = 'Shanghai Shenhua|Shenhua|Shanghai';
const CAM = 'Atletico Mineiro|Mineiro';

const NOW = ' (up to the end of 2024-25)';

/** player, clubs, and whether the career was still going when this was written */
const CAREERS: [string, string[], 1?][] = [
  ['Marcelo', [RM, 'Fluminense', 'Olympiacos|Olympiakos']],
  ['Cristiano Ronaldo', [RM, MU, JUV, 'Al Nassr|Al-Nassr', SCP], 1],
  ['Lionel Messi', [BAR, PSG, 'Inter Miami|Miami'], 1],
  ['Neymar', [BAR, PSG, 'Santos', 'Al Hilal|Al-Hilal'], 1],
  ['Zlatan Ibrahimovic', [MIL, PSG, MU, INT, BAR, JUV, 'Ajax', LAG, 'Malmo|Malmo FF']],
  ['David Beckham', [MU, RM, LAG, MIL, PSG, 'Preston North End|Preston']],
  ['Thierry Henry', ['Arsenal', BAR, 'Monaco', 'New York Red Bulls|Red Bulls|NY Red Bulls', JUV]],
  ['Nicolas Anelka', ['Arsenal', 'Chelsea', RM, MC, 'Bolton Wanderers|Bolton', 'Liverpool', PSG, JUV, 'Fenerbahce', WBA, SHE, 'Mumbai City|Mumbai']],
  ['Didier Drogba', ['Chelsea', 'Marseille|OM', 'Galatasaray', 'Montreal Impact|Montreal', SHE, 'Guingamp', 'Phoenix Rising|Phoenix', 'Le Mans']],
  ["Samuel Eto'o", [BAR, INT, 'Chelsea', 'Everton', 'Mallorca|Real Mallorca', 'Anzhi Makhachkala|Anzhi', RM, 'Sampdoria', 'Antalyaspor', 'Leganes', 'Espanyol', 'Konyaspor', 'Qatar SC']],
  ['Angel Di Maria', [RM, PSG, MU, 'Benfica', JUV, 'Rosario Central'], 1],
  ['Luis Suarez (Uruguay)', ['Liverpool', BAR, ATM, 'Inter Miami|Miami', 'Ajax', 'Gremio', 'Nacional', 'Groningen'], 1],
  ['Carlos Tevez', [MU, MC, JUV, WH, 'Boca Juniors|Boca', 'Corinthians', SHE]],
  ['Arjen Robben', [BAY, 'Chelsea', RM, 'PSV Eindhoven|PSV', 'Groningen']],
  ['Wesley Sneijder', [INT, RM, 'Galatasaray', 'Ajax', 'Nice', 'Al-Gharafa|Al Gharafa']],
  ['Robin van Persie', ['Arsenal', MU, 'Feyenoord', 'Fenerbahce']],
  ['Ruud van Nistelrooy', [MU, RM, 'PSV Eindhoven|PSV', 'Hamburg|HSV|Hamburger SV', 'Malaga', 'Heerenveen', 'Den Bosch']],
  ['Harry Kane', [TOT, BAY, 'Leicester City|Leicester', 'Norwich City|Norwich', 'Millwall', 'Leyton Orient|Orient'], 1],
  ['Mohamed Salah', ['Liverpool', 'Chelsea', 'Roma|AS Roma', 'Fiorentina', 'Basel|FC Basel', 'Al Mokawloon|Arab Contractors|El Mokawloon'], 1],
  ['Kevin De Bruyne', [MC, 'Chelsea', 'Wolfsburg', 'Genk', 'Werder Bremen|Werder|Bremen'], 1],
  ['Luka Modric', [RM, TOT, 'Dinamo Zagreb|Zagreb', 'Zrinjski Mostar|Zrinjski', 'Inter Zapresic|Zapresic'], 1],
  ['Erling Haaland', [MC, BVB, 'Red Bull Salzburg|Salzburg|RB Salzburg', 'Molde', 'Bryne'], 1],
  ['Kylian Mbappe', [PSG, RM, 'Monaco'], 1],
  ['Antoine Griezmann', [ATM, BAR, 'Real Sociedad|Sociedad'], 1],
  ['Robert Lewandowski', [BAY, BAR, BVB, 'Lech Poznan|Lech', 'Znicz Pruszkow|Znicz'], 1],
  ['Raheem Sterling', [MC, 'Chelsea', 'Liverpool', 'Arsenal'], 1],
  ['Romelu Lukaku', ['Chelsea', INT, MU, 'Everton', 'Roma|AS Roma', 'Napoli', WBA, 'Anderlecht'], 1],
  ['Alvaro Morata', ['Chelsea', RM, JUV, ATM, MIL, 'Galatasaray'], 1],
  ['Alexis Sanchez', ['Arsenal', BAR, MU, INT, 'Udinese', 'Marseille|OM', 'Colo-Colo|Colo Colo', 'River Plate|River', 'Cobreloa'], 1],
  ['Wayne Rooney', [MU, 'Everton', 'Derby County|Derby', 'DC United']],
  ['Steven Gerrard', ['Liverpool', LAG]],
  ['Frank Lampard', ['Chelsea', WH, MC, NYC, 'Swansea City|Swansea']],
  ['Andrea Pirlo', [JUV, MIL, INT, NYC, 'Brescia', 'Reggina']],
  ['Gianluigi Buffon', [JUV, PSG, 'Parma']],
  ['Iker Casillas', [RM, 'Porto|FC Porto']],
  ['Ronaldinho', [BAR, MIL, PSG, 'Gremio', 'Flamengo', CAM, 'Queretaro', 'Fluminense']],
  ['Ronaldo Nazario (Brazil)', [RM, INT, BAR, MIL, 'PSV Eindhoven|PSV', 'Corinthians', 'Cruzeiro']],
  ['Zinedine Zidane', [RM, JUV, 'Bordeaux', 'Cannes']],
  ['Luis Figo', [RM, BAR, INT, SCP]],
  ['Kaka', [MIL, RM, 'Orlando City|Orlando', 'Sao Paulo']],
  ['Andriy Shevchenko', [MIL, 'Chelsea', 'Dynamo Kyiv|Dynamo Kiev|Kyiv']],
  ['Hernan Crespo', ['Chelsea', INT, MIL, 'Parma', 'Lazio', 'River Plate|River', 'Genoa']],
  ['Christian Vieri', [INT, JUV, 'Lazio', MIL, ATM, 'Atalanta', 'Fiorentina', 'Monaco', 'Torino', 'Venezia', 'Ravenna', 'Pisa']],
  ['Fabio Cannavaro', [JUV, RM, INT, 'Parma', 'Napoli', 'Al-Ahli Dubai|Al Ahli|Al-Ahli']],
  ['Clarence Seedorf', [MIL, RM, 'Ajax', INT, 'Sampdoria', 'Botafogo']],
  ['Edgar Davids', [JUV, 'Ajax', BAR, TOT, INT, MIL, PAL, 'Barnet']],
  ['Michael Ballack', ['Chelsea', BAY, LEV, 'Kaiserslautern', 'Chemnitzer FC|Chemnitz|Chemnitzer']],
  ['Miroslav Klose', [BAY, 'Lazio', 'Werder Bremen|Werder|Bremen', 'Kaiserslautern']],
  ['Lukas Podolski', ['Arsenal', 'Cologne|FC Koln|Koln|Koeln', BAY, 'Galatasaray', INT, 'Vissel Kobe|Kobe', 'Antalyaspor', 'Gornik Zabrze|Gornik'], 1],
  ['Mesut Ozil', ['Arsenal', RM, 'Werder Bremen|Werder|Bremen', 'Fenerbahce', 'Schalke 04|Schalke', 'Istanbul Basaksehir|Basaksehir']],
  ['Xabi Alonso', ['Liverpool', RM, BAY, 'Real Sociedad|Sociedad', 'Eibar']],
  ['Fernando Torres', ['Liverpool', 'Chelsea', ATM, MIL, 'Sagan Tosu']],
  ['David Villa', [BAR, 'Valencia', ATM, NYC, 'Real Zaragoza|Zaragoza', 'Vissel Kobe|Kobe', 'Sporting Gijon|Gijon', 'Melbourne City|Melbourne']],
  ['Cesc Fabregas', ['Arsenal', 'Chelsea', BAR, 'Monaco', 'Como']],
  ['Michael Owen', ['Liverpool', RM, MU, NEW, 'Stoke City|Stoke']],
  ['Peter Crouch', ['Liverpool', TOT, 'Stoke City|Stoke', 'Portsmouth', 'Southampton', AV, 'Norwich City|Norwich', QPR, 'Burnley']],
  ['Jermain Defoe', [TOT, 'Sunderland', WH, 'Portsmouth', 'Bournemouth|AFC Bournemouth', 'Rangers', 'Toronto FC|Toronto']],
  ['Darren Bent', [TOT, AV, 'Sunderland', 'Charlton Athletic|Charlton', 'Ipswich Town|Ipswich', 'Fulham', 'Derby County|Derby', 'Brighton', 'Burton Albion|Burton']],
  ['Rio Ferdinand', [MU, 'Leeds United|Leeds', WH, QPR, 'Bournemouth|AFC Bournemouth']],
  ['Ashley Cole', ['Chelsea', 'Arsenal', 'Roma|AS Roma', LAG, 'Derby County|Derby', PAL]],
  ['Sol Campbell', ['Arsenal', TOT, 'Portsmouth', NEW, 'Notts County']],
  ['Joe Hart', [MC, 'Celtic', WH, 'Burnley', TOT, 'Torino', 'Birmingham City|Birmingham', 'Shrewsbury Town|Shrewsbury', 'Blackpool', 'Tranmere Rovers|Tranmere']],
  ['James Milner', ['Liverpool', MC, AV, 'Brighton', NEW, 'Leeds United|Leeds', 'Swindon Town|Swindon'], 1],
  ['Robbie Keane', [TOT, 'Liverpool', 'Leeds United|Leeds', LAG, 'Celtic', INT, 'Coventry City|Coventry', WH, 'Wolverhampton Wanderers|Wolves', AV, 'ATK']],
  ['Dimitar Berbatov', [MU, TOT, LEV, 'Fulham', 'Monaco', 'CSKA Sofia', 'PAOK', 'Kerala Blasters|Kerala']],
  ['Emmanuel Adebayor', ['Arsenal', MC, TOT, RM, 'Monaco', PAL, 'Metz', 'Istanbul Basaksehir|Basaksehir', 'Kayserispor', 'Olimpia']],
  ['Petr Cech', ['Chelsea', 'Arsenal', 'Rennes', 'Sparta Prague|Sparta', 'Chmel Blsany|Blsany']],
  ['Peter Schmeichel', [MU, MC, AV, SCP, 'Brondby', 'Hvidovre']],
  ['Michael Essien', ['Chelsea', RM, MIL, 'Lyon', 'Bastia', 'Panathinaikos', 'Persib Bandung|Persib', 'Sabail']],
  ['Yaya Toure', [MC, BAR, 'Monaco', 'Olympiacos|Olympiakos', 'Beveren', 'Metalurh Donetsk|Metalurg Donetsk', 'Qingdao Huanghai|Qingdao']],
  ['Vincent Kompany', [MC, 'Anderlecht', 'Hamburg|HSV|Hamburger SV']],
  ['Sergio Aguero', [MC, ATM, BAR, 'Independiente']],
  ['Gonzalo Higuain', [RM, JUV, 'Napoli', 'Chelsea', MIL, 'Inter Miami|Miami', 'River Plate|River']],
  ['Edinson Cavani', [PSG, MU, 'Napoli', 'Valencia', 'Boca Juniors|Boca', 'Palermo', 'Danubio'], 1],
  ['Radamel Falcao', [ATM, MU, 'Monaco', 'Chelsea', 'Porto|FC Porto', 'Galatasaray', 'River Plate|River', 'Rayo Vallecano|Rayo', 'Millonarios'], 1],
  ['Arturo Vidal', [JUV, BAY, BAR, INT, LEV, 'Colo-Colo|Colo Colo', 'Flamengo', 'Athletico Paranaense|Paranaense'], 1],
  ['Javier Mascherano', ['Liverpool', BAR, WH, 'River Plate|River', 'Corinthians', 'Estudiantes', 'Hebei China Fortune|Hebei']],
  ['Nani', [MU, 'Valencia', SCP, 'Fenerbahce', 'Lazio', 'Orlando City|Orlando', 'Venezia', 'Melbourne Victory|Melbourne', 'Adana Demirspor', 'Estrela da Amadora|Estrela']],
  ['Pepe', [RM, 'Porto|FC Porto', 'Besiktas', 'Maritimo']],
  ['Giorgos Karagounis', ['Panathinaikos', INT, 'Fulham', 'Benfica', 'Apollon Smyrnis|Apollon']],
];

/** kind 'squad' for teams and line-ups, 'list' for the rest */
const LISTS: ['squad' | 'list', string, string][] = [
  ['list', 'A permanent or caretaker manager who took charge of Chelsea from 2000 to 2024', 'Jose Mourinho;Carlo Ancelotti;Thomas Tuchel;Frank Lampard;Antonio Conte;Graham Potter;Mauricio Pochettino;Guus Hiddink;Roberto Di Matteo;Rafael Benitez|Rafa Benitez;Maurizio Sarri;Enzo Maresca;Claudio Ranieri;Andre Villas-Boas|AVB|Villas Boas;Avram Grant;Luiz Felipe Scolari|Felipe Scolari;Gianluca Vialli;Bruno Saltor|Bruno'],
  ['list', 'A manager, permanent or caretaker, who took charge of Manchester United from 2013 to 2024', 'Jose Mourinho;Erik ten Hag|ten Hag;Ole Gunnar Solskjaer|Solskjaer|Ole;Louis van Gaal|van Gaal;David Moyes;Ruben Amorim;Alex Ferguson|Sir Alex Ferguson|Fergie;Ralf Rangnick;Ryan Giggs;Michael Carrick;Ruud van Nistelrooy|van Nistelrooy'],
  ['list', 'A Real Madrid manager from 2000 to 2024', 'Zinedine Zidane;Carlo Ancelotti;Jose Mourinho;Rafael Benitez|Rafa Benitez;Vicente del Bosque|del Bosque;Fabio Capello;Manuel Pellegrini;Julen Lopetegui;Santiago Solari;Carlos Queiroz;Bernd Schuster;Juande Ramos;Vanderlei Luxemburgo;Jose Antonio Camacho;Mariano Garcia Remon|Garcia Remon;Juan Ramon Lopez Caro|Lopez Caro'],
  ['list', 'A player with 100 or more Premier League goals (up to the end of 2024-25)', 'Alan Shearer;Harry Kane;Wayne Rooney;Thierry Henry;Mohamed Salah|Mo Salah;Sergio Aguero;Cristiano Ronaldo|CR7;Frank Lampard;Didier Drogba;Steven Gerrard;Michael Owen;Jamie Vardy;Robin van Persie|van Persie;Andy Cole|Andrew Cole;Robbie Fowler;Jermain Defoe;Heung-min Son|Son|Son Heung-min;Raheem Sterling;Paul Scholes;Ryan Giggs;Romelu Lukaku;Sadio Mane;Ian Wright;Les Ferdinand;Nicolas Anelka;Peter Crouch;Robbie Keane;Teddy Sheringham;Dwight Yorke;Jimmy Floyd Hasselbaink|Hasselbaink;Emile Heskey;Darren Bent;Matt Le Tissier|Le Tissier;Dion Dublin'],
  ['list', 'A player who won or shared the Premier League Golden Boot (1993 to 2025)', 'Harry Kane;Erling Haaland;Mohamed Salah|Mo Salah;Thierry Henry;Alan Shearer;Cristiano Ronaldo|CR7;Luis Suarez;Robin van Persie|van Persie;Sergio Aguero;Didier Drogba;Jamie Vardy;Heung-min Son|Son|Son Heung-min;Sadio Mane;Pierre-Emerick Aubameyang;Ruud van Nistelrooy|van Nistelrooy;Michael Owen;Carlos Tevez;Dimitar Berbatov;Nicolas Anelka;Andy Cole|Andrew Cole;Jimmy Floyd Hasselbaink|Hasselbaink;Kevin Phillips;Dwight Yorke;Teddy Sheringham;Chris Sutton;Dion Dublin'],
  ['list', 'A player who scored in a World Cup final from 1998 to 2022', 'Lionel Messi;Kylian Mbappe;Zinedine Zidane;Andres Iniesta;Mario Gotze|Gotze|Goetze;Ronaldo;Paul Pogba;Antoine Griezmann;Angel Di Maria|Di Maria;Marco Materazzi;Ivan Perisic;Emmanuel Petit;Mario Mandzukic'],
  ['list', 'A player who scored in a Champions League final from 2005 to 2025, shoot-outs not counted', "Cristiano Ronaldo|CR7;Lionel Messi;Gareth Bale;Sergio Ramos;Didier Drogba;Steven Gerrard;Karim Benzema;Mohamed Salah|Mo Salah;Vinicius Junior|Vinicius|Vini Jr|Vini;Samuel Eto'o|Etoo|Eto o;Neymar;Wayne Rooney;Kai Havertz;Rodri;Arjen Robben;Luis Suarez;Thomas Muller|Mueller;Filippo Inzaghi;Diego Milito;Desire Doue|Doue;Achraf Hakimi;Kingsley Coman;Divock Origi;Xabi Alonso;Frank Lampard;Hernan Crespo;Paolo Maldini;David Villa;Pedro;Marcelo;Mario Mandzukic;Casemiro;Marco Asensio;Sadio Mane;Dani Carvajal;Khvicha Kvaratskhelia|Kvaratskhelia|Kvara;Ilkay Gundogan;Diego Godin;Alvaro Morata;Ivan Rakitic;Yannick Carrasco;Dirk Kuyt;Sol Campbell;Vladimir Smicer;Juliano Belletti;Senny Mayulu"],
  ['list', 'A club that has won a treble of league, domestic cup and European Cup or Champions League in one season (up to 2025)', 'Manchester City|Man City;Manchester United|Man United|Man Utd;Barcelona|Barca;Bayern Munich|Bayern;Inter Milan|Inter;Paris Saint-Germain|PSG;Celtic;Ajax;PSV Eindhoven|PSV'],
  ['list', 'A host city area of the 2026 World Cup', 'New York New Jersey|New York|New Jersey;Los Angeles|LA;Miami;Mexico City;Toronto;Dallas;Atlanta;Boston;Seattle;San Francisco Bay Area|San Francisco;Houston;Philadelphia;Vancouver;Guadalajara;Monterrey;Kansas City'],
  ['squad', 'A club in the 2024-25 Premier League', 'Manchester United|Man United|Man Utd;Liverpool;Arsenal;Manchester City|Man City;Chelsea;Tottenham Hotspur|Tottenham|Spurs;Newcastle United|Newcastle;Aston Villa|Villa;Everton;West Ham United|West Ham;Crystal Palace|Palace;Leicester City|Leicester;Brighton & Hove Albion|Brighton;Nottingham Forest|Forest;Fulham;Wolverhampton Wanderers|Wolves;Southampton;Bournemouth;Brentford;Ipswich Town|Ipswich'],
  ['squad', 'A club in the 2024-25 La Liga', 'Real Madrid;Barcelona|Barca;Atletico Madrid|Atletico;Sevilla;Valencia;Villarreal;Real Betis|Betis;Athletic Bilbao|Athletic Club|Bilbao;Real Sociedad|Sociedad;Girona;Getafe;Espanyol;Celta Vigo|Celta;Mallorca;Osasuna;Rayo Vallecano|Rayo;Las Palmas;Alaves|Deportivo Alaves;Leganes;Real Valladolid|Valladolid'],
  ['squad', 'A club in the 2024-25 Serie A', 'Juventus|Juve;AC Milan|Milan;Inter Milan|Inter;Napoli;Roma|AS Roma;Lazio;Atalanta;Fiorentina;Bologna;Torino;Como;Parma;Genoa;Udinese;Cagliari;Hellas Verona|Verona;Lecce;Monza;Venezia;Empoli'],
  ['squad', 'A club in the 2024-25 Bundesliga', 'Bayern Munich|Bayern;Borussia Dortmund|Dortmund|BVB;Bayer Leverkusen|Leverkusen;RB Leipzig|Leipzig;Eintracht Frankfurt|Frankfurt;Stuttgart|VfB Stuttgart;Borussia Monchengladbach|Monchengladbach|Gladbach;Wolfsburg;Werder Bremen|Bremen|Werder;Freiburg;Union Berlin;Hoffenheim;Mainz|Mainz 05;St Pauli;Augsburg;Bochum;Heidenheim;Holstein Kiel|Kiel'],
  ['squad', 'A club in the 2024-25 Ligue 1', 'Paris Saint-Germain|PSG;Marseille|OM;Lyon;Monaco;Lille;Nice;Lens;Rennes;Saint-Etienne|St Etienne;Nantes;Strasbourg;Toulouse;Montpellier;Brest;Reims;Auxerre;Angers;Le Havre'],
  ['squad', 'A club in the 2024-25 Greek Super League', 'Olympiacos|Olympiakos;Panathinaikos;AEK Athens|AEK;PAOK;Aris;OFI|OFI Crete;Atromitos;Asteras Tripolis|Asteras|Asteras AKTOR;Volos|Volos NFC;Panetolikos;Lamia;Levadiakos;Panserraikos;Athens Kallithea|Kallithea'],
  ['squad', "A player in Greece's Euro 2004 winning squad", 'Angelos Charisteas;Theodoros Zagorakis;Giorgos Karagounis|Karagounis;Antonios Nikopolidis;Traianos Dellas;Giourkas Seitaridis|Seitaridis;Kostas Katsouranis;Angelos Basinas;Stelios Giannakopoulos|Giannakopoulos|Stelios;Takis Fyssas|Fyssas;Michalis Kapsis;Zisis Vryzas;Demis Nikolaidis|Nikolaidis;Vassilios Tsiartas|Tsiartas;Nikos Dabizas;Kostas Chalkias;Vasilis Lakis|Lakis;Pantelis Kafes;Dimitrios Papadopoulos;Ioannis Goumas|Goumas;Stelios Venetidis|Venetidis;Giorgos Georgiadis|Georgiadis;Fanis Katergiannakis|Katergiannakis'],
  ['squad', "A player who appeared in the league for Arsenal's Invincibles of 2003-04", 'Thierry Henry;Patrick Vieira;Dennis Bergkamp;Robert Pires;Sol Campbell;Ashley Cole;Freddie Ljungberg;Jens Lehmann;Kolo Toure;Gilberto Silva|Gilberto;Lauren;Jose Antonio Reyes;Ray Parlour;Edu;Nwankwo Kanu;Martin Keown;Sylvain Wiltord;Gael Clichy;Pascal Cygan;Jeremie Aliadiere;David Bentley;Justin Hoyte'],
  ['squad', "A player who appeared in the league for Leicester's title winners of 2015-16", "Jamie Vardy;Riyad Mahrez;N'Golo Kante|Ngolo Kante|N Golo Kante;Kasper Schmeichel;Wes Morgan;Robert Huth;Danny Drinkwater;Marc Albrighton;Shinji Okazaki;Christian Fuchs;Danny Simpson;Leonardo Ulloa;Andy King;Demarai Gray;Jeffrey Schlupp;Nathan Dyer;Daniel Amartey;Marcin Wasilewski;Ritchie De Laet;Gokhan Inler;Andrej Kramaric;Joe Dodoo;Yohan Benalouane"],
  ['list', 'A nation that has reached the final of the men\'s World Cup', 'Argentina;Brazil;France;Germany|West Germany;Italy;Spain;Netherlands|Holland;England;Croatia;Uruguay;Hungary;Czechoslovakia;Sweden'],
];

export type Prompt = { id: string; q: string; names: string[] };
export const PROMPTS: Prompt[] = [
  ...CAREERS.map(([who, clubs, active], i) => ({ id: `career${i}:1`, q: `A club ${who} played for${active ? NOW : ''}`, names: clubs })),
  ...LISTS.map(([kind, q, names], i) => ({ id: `${kind}${i}:1`, q, names: names.split(';') })),
];

/** Points by place in the list: the first answer is a tap-in, the last goes top bins. Uneven on purpose, always the same. */
export function worth(i: number, n: number, seed: string): number {
  let h = 7;
  for (const c of seed + i) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const top = n >= 8 ? 97 : n >= 5 ? 93 : n >= 3 ? 82 : 64;
  const t = n < 2 ? 0.5 : i / (n - 1);
  return Math.max(3, Math.min(99, Math.round(8 + (top - 8) * t ** 1.1) - (h % 5) + (t === 1 && n >= 5 ? 3 : 1)));
}
