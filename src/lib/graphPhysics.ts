export interface Body {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const DAMPING = 0.82;
const REPULSION = 10000;
const SPRING_K = 0.008;
const SPRING_LENGTH = 200;
const GRAVITY = 0.003;
// Springs add up on an object with many links, and the frame-by-frame maths diverges
// once the total gets too stiff. Past this many links, each spring is softened so the
// total stays at SPRING_K * FULL_STRENGTH_LINKS.
const FULL_STRENGTH_LINKS = 100;

/**
 * Advances the force-directed layout by one frame, mutating `layout`.
 * Returns the kinetic energy of the system.
 */
export function stepPhysics(
  layout: Body[],
  edges: { source: string; target: string }[],
  center: { x: number; y: number },
  pinnedId: string | null
): number {
  const byId = new Map(layout.map((n) => [n.id, n]));

  layout.forEach((n) => { n.vx *= DAMPING; n.vy *= DAMPING; });

  for (let i = 0; i < layout.length; i++) {
    for (let j = i + 1; j < layout.length; j++) {
      const a = layout[i], b = layout[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
      const force = REPULSION / (dist * dist);
      const fx = (dx / dist) * force, fy = (dy / dist) * force;
      a.vx -= fx; a.vy -= fy;
      b.vx += fx; b.vy += fy;
    }
  }

  const links = new Map<string, number>();
  edges.forEach((e) => {
    links.set(e.source, (links.get(e.source) ?? 0) + 1);
    links.set(e.target, (links.get(e.target) ?? 0) + 1);
  });

  edges.forEach((e) => {
    const a = byId.get(e.source);
    const b = byId.get(e.target);
    if (!a || !b) return;
    const dx = b.x - a.x, dy = b.y - a.y;
    const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 1);
    const busiest = Math.max(links.get(e.source) ?? 0, links.get(e.target) ?? 0);
    const stiffness = SPRING_K * Math.min(1, FULL_STRENGTH_LINKS / busiest);
    const force = stiffness * (dist - SPRING_LENGTH);
    const fx = (dx / dist) * force, fy = (dy / dist) * force;
    a.vx += fx; a.vy += fy;
    b.vx -= fx; b.vy -= fy;
  });

  layout.forEach((n) => {
    n.vx += (center.x - n.x) * GRAVITY;
    n.vy += (center.y - n.y) * GRAVITY;
  });

  let energy = 0;
  layout.forEach((n) => {
    if (n.id === pinnedId) return;
    n.x += n.vx;
    n.y += n.vy;
    energy += n.vx * n.vx + n.vy * n.vy;
  });
  return energy;
}
