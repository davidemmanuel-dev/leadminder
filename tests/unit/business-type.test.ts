import { describe, expect, it } from "vitest";
import { BUSINESS_PRESETS, BUSINESS_TYPES, RENAMABLE_STAGES, sourceSuggestions, STAGE_NAME_MAX } from "@/lib/business/types";
import { stageLabels, stageOptions } from "@/lib/deals/stage-names";
import { SOURCE_SUGGESTIONS } from "@/lib/validation/contact";
import { STAGE_LABELS, STAGES } from "@/lib/validation/deal";
import { businessWordsSchema, newWorkspaceSchema } from "@/lib/validation/workspace";

describe("stage names", () => {
  it("uses LeadMinder's names where the business has none", () => {
    expect(stageLabels(null)).toEqual(STAGE_LABELS);
    expect(stageLabels({})).toEqual(STAGE_LABELS);
  });

  it("uses the business's own names, but never renames Won or Lost", () => {
    const labels = stageLabels({ negotiation: "Fitting booked", won: "Paid", lost: "Gone" });
    expect(labels.negotiation).toBe("Fitting booked");
    expect(labels.won).toBe("Won");
    expect(labels.lost).toBe("Lost");
  });

  it("ignores names that aren't text, are blank or are too long", () => {
    const labels = stageLabels({ new: 5, contacted: "   ", qualified: "x".repeat(STAGE_NAME_MAX + 1) });
    expect([labels.new, labels.contacted, labels.qualified]).toEqual(["New", "Contacted", "Qualified"]);
  });

  it("gives the choices in pipeline order with the business's names", () => {
    const options = stageOptions(stageLabels({ new: "New enquiry" }));
    expect(options.map((option) => option.value)).toEqual([...STAGES]);
    expect(options[0].label).toBe("New enquiry");
  });
});

describe("business types", () => {
  it("every preset only renames the five open stages, within the length limit", () => {
    for (const type of BUSINESS_TYPES) {
      for (const [stage, name] of Object.entries(BUSINESS_PRESETS[type].stageNames)) {
        expect(RENAMABLE_STAGES).toContain(stage);
        expect(name.length).toBeLessThanOrEqual(STAGE_NAME_MAX);
      }
      expect(BUSINESS_PRESETS[type].messages.length).toBeGreaterThan(0);
    }
  });

  it("\"Something else\" keeps LeadMinder's usual words and sources", () => {
    expect(BUSINESS_PRESETS.other.stageNames).toEqual({});
    expect(sourceSuggestions("other")).toEqual(SOURCE_SUGGESTIONS);
    expect(sourceSuggestions("nonsense")).toEqual(SOURCE_SUGGESTIONS);
  });

  it("each kind of business gets its own sources, always ending with Other", () => {
    expect(sourceSuggestions("real_estate")).toContain("Property website");
    for (const type of BUSINESS_TYPES) expect(sourceSuggestions(type).at(-1)).toBe("Other");
  });

  it("a new business without a type becomes \"other\"", () => {
    const parsed = newWorkspaceSchema.parse({ name: "Ada's Studio", currency: "NGN", timezone: "Africa/Lagos" });
    expect(parsed.businessType).toBe("other");
    expect(newWorkspaceSchema.safeParse({ name: "X", currency: "NGN", timezone: "Africa/Lagos", businessType: "bank" }).success).toBe(false);
  });
});

describe("saving stage names", () => {
  it("blank boxes mean LeadMinder's names; names are trimmed", () => {
    const parsed = businessWordsSchema.parse({ businessType: "fashion", new: "  New enquiry ", contacted: "" });
    expect(parsed.new).toBe("New enquiry");
    expect(parsed.contacted).toBeUndefined();
  });

  it("refuses two stages with the same name, or one called Won or Lost", () => {
    const result = businessWordsSchema.safeParse({ businessType: "shop", new: "Interested", qualified: "interested", negotiation: "Won" });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues.map((issue) => issue.path[0]).sort()).toEqual(["negotiation", "qualified"]);
  });

  it("refuses names over the length limit", () => {
    expect(businessWordsSchema.safeParse({ businessType: "shop", new: "x".repeat(STAGE_NAME_MAX + 1) }).success).toBe(false);
  });
});
