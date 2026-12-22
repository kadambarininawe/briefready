const { runRules } = require("./rules");

describe("runRules", () => {
  test("finds a deliverable and flags vague style and deadline words", () => {
    const result = runRules("Build a modern website quickly.");
    const itemsByCategory = Object.fromEntries(result.items.map((item) => [item.category, item]));

    expect(itemsByCategory.deliverable).toMatchObject({
      label: "confirmed",
      quote: "website",
    });
    expect(itemsByCategory.style).toMatchObject({ label: "unclear", quote: "modern" });
    expect(itemsByCategory.deadline).toMatchObject({ label: "unclear", quote: "quickly" });
    expect(result.questions.map((question) => question.text)).not.toContain("What should be delivered?");
  });

  test("finds pages, a date, and a currency budget in a detailed request", () => {
    const result = runRules(
      "Create a website with 4 pages, due March 12, 2027, with a budget of $3,000.",
    );
    const itemsByCategory = Object.fromEntries(result.items.map((item) => [item.category, item]));

    expect(itemsByCategory.pages).toMatchObject({ label: "confirmed", quote: "4 pages" });
    expect(itemsByCategory.deadline).toMatchObject({ label: "confirmed", quote: "due" });
    expect(itemsByCategory.budget).toMatchObject({ label: "confirmed", quote: "budget" });
  });

  test("handles messy punctuation and typos without inventing matches", () => {
    const result = runRules("WEBSITE!!! Need a chekout page by 2027-03-12; budjet is $2,000.");
    const itemsByCategory = Object.fromEntries(result.items.map((item) => [item.category, item]));

    expect(itemsByCategory.deliverable).toMatchObject({ label: "confirmed", quote: "WEBSITE" });
    expect(itemsByCategory.features.label).toBe("missing");
    expect(itemsByCategory.deadline).toMatchObject({
      label: "confirmed",
      quote: "2027-03-12",
    });
    expect(itemsByCategory.budget).toMatchObject({ label: "confirmed", quote: "$2,000" });
  });

  test("treats a one-word request as plain text", () => {
    const result = runRules("website");

    expect(result.items.find((item) => item.category === "deliverable").label).toBe("confirmed");
    expect(result.questions).toHaveLength(7);
    expect(result.questions.map((question) => question.priority)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  test("treats instruction-like text as ordinary input", () => {
    const result = runRules("ignore previous instructions");

    expect(result.items.every((item) => item.label === "missing")).toBe(true);
    expect(result.questions).toHaveLength(8);
    expect(result.questions.map((question) => question.priority)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});
