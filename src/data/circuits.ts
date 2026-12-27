/** Track maps, facts and records for Formula 1, built from F1DB by scripts/circuits.py. */
type Best = [string, string, number]; // time, driver, year
type Top = [number, string[]] | null;
export type Circuit = {
  name: string; place?: string; type?: string; direction?: string; held: number; first: number | null;
  wins: Top; poles: Top; winners: [number, string][]; lap: Record<string, Best>; quali: Record<string, Best>;
};
type File = { races: Record<string, [string, string, number?, number?, number?]>; layouts: Record<string, [string, string]>; circuits: Record<string, Circuit> };

export function f1Circuit(year: number, round: number) {
  const data = require('../../assets/circuits.json') as File; // read on first use
  const race = data.races[`${year}/${round}`];
  if (!race) return null;
  const [id, layout, laps, km, turns] = race;
  const c = data.circuits[id];
  if (!c) return null;
  const map = data.layouts[layout];
  return { c, laps, km, turns, map: map ? { box: map[0], d: map[1] } : null, lap: c.lap[layout], quali: c.quali[layout] };
}
