/**
 * The flight of a football: gravity, air drag and the sideways and downward pull of spin, stepped 240 times a second.
 * Metres and seconds. x is left to right, y is height, z is the distance still to go to the goal line.
 */
export type Vec = { x: number; y: number; z: number };
export type Sample = Vec & { t: number };
export type Kind = 'halfway' | 'curl' | 'drive' | 'deflect' | 'scuff' | 'wall' | 'save' | 'bar';
export type Flight = { kind: Kind; samples: Sample[]; hit: number; end: number; target: Vec; goal: boolean };

const G = 9.81;
const DRAG = 0.0118; // half the air density x area x drag coefficient (0.22) over the mass (0.43 kg)
const SPIN = 0.0112; // the same for the lift of a fully spun ball
const R = 0.11;
const DT = 1 / 240;
export const POST = 3.66;
export const BAR = 2.44;
export const WALL = 9.15;

type Spin = { side: number; top: number }; // -1..1: curl towards +x, and dip

function step(p: Vec, v: Vec, s: Spin) {
  const speed = Math.hypot(v.x, v.y, v.z);
  const flat = Math.hypot(v.x, v.z) || 1;
  const pull = SPIN * speed * speed;
  v.x += (-DRAG * speed * v.x + pull * s.side * (Math.abs(v.z) / flat)) * DT;
  v.y += (-G - DRAG * speed * v.y - pull * s.top) * DT;
  v.z += -DRAG * speed * v.z * DT;
  p.x += v.x * DT;
  p.y += v.y * DT;
  p.z += v.z * DT;
  if (p.y < R) {
    p.y = R;
    const bounce = v.y < -0.5;
    v.y = bounce ? -v.y * 0.55 : 0;
    const keep = bounce ? 0.93 : 1 - 0.35 * DT; // a bounce takes pace out of it, rolling only a little
    v.x *= keep;
    v.z *= keep;
  }
}

/** The kick that passes through `to`, found by trying one and correcting the aim. */
function aim(from: Vec, to: Vec, speed: number, spin: Spin): Vec {
  const at = { x: to.x, y: to.y };
  let v = { x: 0, y: 0, z: 0 };
  for (let n = 0; n < 40; n++) {
    const d = { x: at.x - from.x, y: at.y - from.y, z: to.z - from.z };
    const len = Math.hypot(d.x, d.y, d.z);
    v = { x: (d.x / len) * speed, y: (d.y / len) * speed, z: (d.z / len) * speed };
    const p = { ...from };
    const w = { ...v };
    let t = 0;
    while (p.z > to.z && t < 6 && w.z < -0.5) { step(p, w, spin); t += DT; }
    const ex = to.x - p.x;
    const ey = to.y - p.y;
    if (Math.hypot(ex, ey) < 0.01) break;
    at.x += ex * 0.8;
    at.y += ey * 0.8;
  }
  return v;
}

/** Which kick an answer earns. A miss is one of three, so it does not always look the same. */
export const kindOf = (points: number, id = 0): Kind =>
  points >= 90 ? 'halfway' : points >= 70 ? 'curl' : points >= 45 ? 'drive' : points >= 22 ? 'deflect' : points > 0 ? 'scuff' : (['wall', 'save', 'bar'] as const)[Math.abs(id) % 3];

export function fly(kind: Kind, side: 1 | -1, top = 0.5): Flight {
  const from: Vec = { x: 0, y: R, z: kind === 'halfway' ? 50 : 20 };
  const plan: Record<Kind, { to: Vec; speed: number; spin: Spin }> = {
    halfway: { to: { x: side * 3.1, y: 2.05, z: 0 }, speed: 43, spin: { side: -side * 0.35, top: 0.12 } },
    // starts outside the post, bends back in and dips under the bar
    curl: { to: { x: side * (2.95 + top * 0.35), y: 1.95 + top * 0.25, z: 0 }, speed: 24.5, spin: { side: -side * 0.95, top: 0.75 } },
    drive: { to: { x: -side * 2.85, y: 0.95, z: 0 }, speed: 30, spin: { side: side * 0.2, top: 0.1 } },
    deflect: { to: { x: side * 1.4, y: 2.0, z: from.z - WALL }, speed: 25, spin: { side: 0, top: 0 } },
    scuff: { to: { x: -side * 3.52, y: R, z: 0 }, speed: 19, spin: { side: 0, top: 0.3 } },
    wall: { to: { x: side * 1.1, y: 1.35, z: from.z - WALL }, speed: 25, spin: { side: 0, top: 0 } },
    save: { to: { x: -side * 2.6, y: 1.5, z: 0.35 }, speed: 25, spin: { side: 0, top: 0.2 } },
    bar: { to: { x: side * 1.9, y: BAR + 0.03, z: 0 }, speed: 25, spin: { side: -side * 0.4, top: 0.5 } },
  };
  const { to, speed, spin } = plan[kind];
  const p = { ...from };
  const v = kind === 'scuff' ? { ...aim(from, { ...to, y: 0.35 }, speed, { side: 0, top: 0 }), y: 2.1 } : aim(from, to, speed, spin);
  const live = { ...spin };
  const samples: Sample[] = [{ t: 0, ...p }];
  const goal = !['wall', 'save', 'bar'].includes(kind);
  let t = 0;
  let touched = false; // the wall, the keeper, the bar or the post has been hit
  let hit = 0;
  let netted = false;
  const wallZ = from.z - WALL;
  while (t < 6) {
    step(p, v, live);
    t += DT;
    if (!touched && (kind === 'deflect' || kind === 'wall') && p.z <= wallZ) {
      touched = true;
      live.side = live.top = 0;
      if (kind === 'wall') { hit = t; Object.assign(v, { x: -side * 1.8, y: 2.6, z: 6.5 }); }
      // off a shoulder: slower, higher, and the other way
      else Object.assign(v, aim({ ...p }, { x: -side * 2.1, y: 1.75, z: 0 }, 15.5, live));
    }
    if (!touched && (kind === 'save' || kind === 'bar') && p.z <= to.z) {
      touched = true;
      hit = t;
      live.side = live.top = 0;
      Object.assign(v, kind === 'save' ? { x: -side * 7, y: 2.4, z: 3.2 } : { x: side * 1.2, y: 3.2, z: 5.5 });
    }
    if (!touched && kind === 'scuff' && p.z <= 0) { touched = true; v.x = side * 4.5; }
    if (goal && !hit && p.z <= 0) hit = t;
    if (goal && !netted && p.z <= -1.3) { // the net gives, holds and lets the ball drop
      netted = true;
      live.side = live.top = 0;
      Object.assign(v, { x: v.x * 0.06, y: Math.min(0, v.y * 0.1), z: 0.35 });
    }
    samples.push({ t, ...p });
    if (hit && t > hit + 1.3) break;
  }
  return { kind, samples, hit, end: t, target: { ...to }, goal };
}

/** A camera behind the kick, fitted to the painted ground: where the goal line and the spot are, and how big a metre is there. */
export type Scene = { near: number; far: number; spot: number; line: number; dist: number; tall: number };
export function camera({ near, far, spot, line, dist, tall }: Scene) {
  const c = (far * dist) / (near - far);
  const f = near * c;
  const up = (spot - line) / (near - far);
  const sky = spot - up * near;
  return (p: Vec) => {
    const s = f / (c + dist - Math.max(p.z, -4));
    return { x: p.x * s, ground: sky + up * s, y: sky + up * s - (p.y - R) * s * (1 + (tall - 1) * Math.min(1, Math.max(0, 1 - p.z / dist))), s };
  };
}
