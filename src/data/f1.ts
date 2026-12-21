import { getJson } from './http';

const BASE = 'https://api.jolpi.ca/ergast/f1';

export type DriverRow = { pos: number; name: string; team: string; points: number; wins: number; code?: string };
export type ConstructorRow = { pos: number; name: string; points: number; wins: number };
export type Race = { round: number; name: string; circuit: string; locality: string; country: string; date: string; time?: string; start: number };
export type RaceResult = { pos: string; driver: string; team: string; time: string; grid: string; status: string; points: string };

export async function driverStandings(): Promise<{ season: string; rows: DriverRow[] }> {
  const r = await getJson(`${BASE}/current/driverStandings.json`);
  const list = r?.MRData?.StandingsTable?.StandingsLists?.[0];
  return {
    season: list?.season ?? '',
    rows: (list?.DriverStandings ?? []).map((d: any) => ({
      pos: Number(d.position),
      name: `${d.Driver?.givenName} ${d.Driver?.familyName}`,
      team: d.Constructors?.[0]?.name ?? '',
      points: Number(d.points),
      wins: Number(d.wins),
      code: d.Driver?.code,
    })),
  };
}
export async function constructorStandings(): Promise<ConstructorRow[]> {
  const r = await getJson(`${BASE}/current/constructorStandings.json`);
  const list = r?.MRData?.StandingsTable?.StandingsLists?.[0];
  return (list?.ConstructorStandings ?? []).map((c: any) => ({
    pos: Number(c.position),
    name: c.Constructor?.name,
    points: Number(c.points),
    wins: Number(c.wins),
  }));
}
export async function calendar(): Promise<Race[]> {
  const r = await getJson(`${BASE}/current.json`);
  return (r?.MRData?.RaceTable?.Races ?? []).map((x: any) => ({
    round: Number(x.round),
    name: x.raceName,
    circuit: x.Circuit?.circuitName,
    locality: x.Circuit?.Location?.locality,
    country: x.Circuit?.Location?.country,
    date: x.date,
    time: x.time,
    start: Date.parse(`${x.date}T${x.time ?? '12:00:00Z'}`),
  }));
}
export async function lastRace(): Promise<{ name: string; results: RaceResult[] } | null> {
  const r = await getJson(`${BASE}/current/last/results.json`);
  const race = r?.MRData?.RaceTable?.Races?.[0];
  if (!race) return null;
  return {
    name: race.raceName,
    results: (race.Results ?? []).map((x: any) => ({
      pos: x.position,
      driver: `${x.Driver?.givenName} ${x.Driver?.familyName}`,
      team: x.Constructor?.name ?? '',
      time: x.Time?.time ?? x.status ?? '',
      grid: x.grid,
      status: x.status,
      points: x.points,
    })),
  };
}
