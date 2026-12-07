import { describe, expect, it, vi } from "vitest";

const SERVER_MAX_ROWS = 1000;
const table = vi.hoisted(() => ({ rows: [] as Record<string, string>[] }));

// Stand-in for the database: like Supabase, it never returns more than 1,000 rows per request.
vi.mock("@/lib/supabase", () => {
  const request = () => {
    let from = 0;
    let to = Infinity;
    let matches = (_row: Record<string, string>) => true;
    const query = {
      select: () => query,
      eq: () => query,
      order: () => query,
      in: (column: string, values: string[]) => {
        matches = (row) => values.includes(row[column]);
        return query;
      },
      range: (start: number, end: number) => {
        from = start;
        to = end;
        return query;
      },
      then: (resolve: (result: unknown) => unknown) =>
        resolve({
          data: table.rows.filter(matches).slice(from, Math.min(to + 1, from + SERVER_MAX_ROWS)),
          error: null,
        }),
    };
    return query;
  };
  return { supabase: { from: request } };
});

import { getBusinessObjectEdgesTouching, getBusinessObjectFields } from "@/lib/queries";

function fields(count: number) {
  return Array.from({ length: count }, (_, i) => ({
    business_object_name: "Worker",
    field: `Field ${String(i).padStart(4, "0")}`,
  }));
}

describe("getBusinessObjectFields", () => {
  it.each([0, 7, 1000, 2431])("returns every field of an object that has %i", async (count) => {
    table.rows = fields(count);
    const result = await getBusinessObjectFields("Worker");
    expect(result).toHaveLength(count);
    expect(new Set(result.map((r) => r.field)).size).toBe(count);
  });
});

describe("getBusinessObjectEdgesTouching", () => {
  it("returns every connection, in both directions, past 1,000 each way", async () => {
    table.rows = [
      ...Array.from({ length: 1600 }, (_, i) => ({ source: "Worker", target: `Out ${i}` })),
      ...Array.from({ length: 1200 }, (_, i) => ({ source: `In ${i}`, target: "Worker" })),
    ];
    const result = await getBusinessObjectEdgesTouching(["Worker"]);
    expect(result).toHaveLength(2800);
  });
});
