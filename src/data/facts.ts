// Settled sporting history only: nothing here depends on the current season.
export type Trivia = { q: string; a: string };
export const TRIVIA: Trivia[] = [
  { q: 'Who hosted and won the first football World Cup, in 1930?', a: 'Uruguay' },
  { q: 'Who scored the winner for Greece in the Euro 2004 final against Portugal?', a: 'Angelos Charisteas' },
  { q: 'Who invented basketball in 1891?', a: 'James Naismith' },
  { q: 'Who won the first Formula 1 world championship race, at Silverstone in 1950?', a: 'Giuseppe Farina' },
  { q: 'Which club went through the 2003-04 Premier League season unbeaten?', a: 'Arsenal' },
  { q: 'How many French Open men’s singles titles did Rafael Nadal win?', a: '14' },
  { q: 'Which player scored 100 points in one NBA game in 1962?', a: 'Wilt Chamberlain' },
  { q: 'Which country won EuroBasket 1987 on home court?', a: 'Greece' },
  { q: 'Which club won the first five European Cups, from 1956 to 1960?', a: 'Real Madrid' },
  { q: 'Who is the only player to win three football World Cups?', a: 'Pelé, in 1958, 1962 and 1970' },
];
export const FACTS: { title: string; text: string }[] = [
  { title: 'The longest match', text: 'John Isner and Nicolas Mahut played for 11 hours and 5 minutes at Wimbledon in 2010.' },
  { title: 'Thirteen in one summer', text: 'Just Fontaine scored 13 goals at the 1958 World Cup.' },
  { title: 'Off the mark at once', text: 'Hakan Şükür scored about 11 seconds into a World Cup match in 2002.' },
  { title: '5,000 to 1', text: 'Leicester City won the 2016 Premier League after starting the season at those odds.' },
  { title: 'Cards arrive', text: 'Yellow and red cards were first used at the 1970 World Cup.' },
  { title: 'Peach baskets', text: 'The first basketball games used peach baskets as hoops.' },
  { title: '42.195 km', text: 'The marathon distance, fixed after the course used at the 1908 London Olympics.' },
  { title: 'Fifteen world titles', text: 'Giacomo Agostini won 15 motorcycle grand prix world championships.' },
];
