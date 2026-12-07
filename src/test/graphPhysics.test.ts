import { describe, expect, it } from "vitest";
import { stepPhysics, type Body } from "@/lib/graphPhysics";

/** One hub linked to `spokes` other objects, bunched on one side as newly loaded objects are. */
function hubGraph(spokes: number) {
  const layout: Body[] = [{ id: "hub", x: 400, y: 300, vx: 0, vy: 0 }];
  const edges: { source: string; target: string }[] = [];
  for (let i = 0; i < spokes; i++) {
    const angle = (Math.PI / 4) * (i / spokes);
    layout.push({ id: `n${i}`, x: 400 + (150 + (i % 40) * 10) * Math.cos(angle), y: 300 + (150 + (i % 40) * 10) * Math.sin(angle), vx: 0, vy: 0 });
    edges.push({ source: "hub", target: `n${i}` });
  }
  return { layout, edges };
}

function farthestAfter(spokes: number, frames: number) {
  const { layout, edges } = hubGraph(spokes);
  for (let f = 0; f < frames; f++) stepPhysics(layout, edges, { x: 400, y: 300 }, null);
  return Math.max(...layout.map((n) => Math.hypot(n.x - 400, n.y - 300)));
}

describe("stepPhysics", () => {
  // The real data loads several big hubs that share neighbours; the layout used to run away.
  it("stays on screen scale when two hubs of 480 links share neighbours", () => {
    const { layout, edges } = hubGraph(480);
    layout.push({ id: "hub2", x: 420, y: 320, vx: 0, vy: 0 });
    edges.push(...edges.map((e) => ({ source: "hub2", target: e.target })));
    edges.push({ source: "hub", target: "hub2" });
    for (let f = 0; f < 300; f++) stepPhysics(layout, edges, { x: 400, y: 300 }, null);
    expect(Math.max(...layout.map((n) => Math.hypot(n.x - 400, n.y - 300)))).toBeLessThan(20_000);
  });

  it("stays stable for a much larger hub", () => {
    expect(farthestAfter(900, 200)).toBeLessThan(20_000);
  });

  it("leaves a dragged object where it is", () => {
    const { layout, edges } = hubGraph(5);
    stepPhysics(layout, edges, { x: 400, y: 300 }, "hub");
    expect(layout[0]).toMatchObject({ x: 400, y: 300 });
  });
});
