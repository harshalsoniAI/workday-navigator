import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import DetailPanel from "@/components/DetailPanel";
import type { BusinessObjectNode } from "@/types/businessObject";

const worker = { id: "Worker", name: "Worker", description: "", category: "" } as BusinessObjectNode;

const fields = Array.from({ length: 30 }, (_, i) => ({
  id: `Worker:Field ${i}`,
  business_object_id: "Worker",
  name: `Field ${i}`,
  report_field_type: "Text",
  related_business_object: null,
  category: "General",
}));

describe("DetailPanel field list", () => {
  // A staggered fade-in left the end of a long list invisible for minutes.
  it("shows every field as soon as it is listed", () => {
    render(
      <DetailPanel
        node={worker}
        resolveNode={() => worker}
        connectedIds={[]}
        fields={fields}
        fieldsLoading={false}
        fieldsError={null}
        onSelectNode={() => {}}
      />
    );
    const card = screen.getByText("Field 29").parentElement!.parentElement!;
    expect(card.style.opacity).not.toBe("0");
    expect(card.parentElement!.style.opacity).not.toBe("0");
  });
});
