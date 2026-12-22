const { applyValidation } = require("./validator");

describe("applyValidation", () => {
  test.each([
    ["exact quote", "A website", "website"],
    ["different case", "A WEBSITE", "website"],
    ["extra spaces", "A   web\nsite", "web site"],
    ["partial quote", "A website for students", "site"],
  ])("keeps a valid %s", (_description, originalText, quote) => {
    const result = applyValidation(
      { items: [{ label: "confirmed", category: "deliverable", text: "Website", quote }], questions: [] },
      originalText,
    );

    expect(result.items[0]).toMatchObject({ label: "confirmed", quote });
  });

  test.each([
    ["quote not in text", "A website", "mobile app"],
    ["null quote", "A website", null],
    ["missing quote", "A website", undefined],
  ])("downgrades a confirmed item with a %s", (_description, originalText, quote) => {
    const result = applyValidation(
      { items: [{ label: "confirmed", category: "deliverable", text: "Website", quote }], questions: [] },
      originalText,
    );

    expect(result.items[0]).toMatchObject({ label: "missing", quote: null });
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain("1 item downgraded");
  });

  test("downgrades unclear items with invalid quotes", () => {
    const result = applyValidation(
      { items: [{ label: "unclear", category: "style", text: "Modern style", quote: "modern" }], questions: [] },
      "A website is needed.",
    );

    expect(result.items[0]).toMatchObject({ label: "missing", quote: null });
  });

  test("rebuilds the brief after a confirmed item is downgraded", () => {
    const result = applyValidation(
      {
        items: [
          { label: "confirmed", category: "style", text: "Modern style", quote: "modern" },
          { label: "confirmed", category: "pages", text: "Three pages", quote: "pages" },
        ],
        questions: [],
      },
      "The site needs three pages.",
    );

    expect(result.brief.style).toBe("To be confirmed");
    expect(result.brief.pages).toBe("Three pages");
  });

  test("joins confirmed text by brief field", () => {
    const result = applyValidation(
      {
        items: [
          { label: "confirmed", category: "definition of done", text: "Loads quickly", quote: "quickly" },
          { label: "confirmed", category: "definition of done", text: "Works on mobile", quote: "mobile" },
        ],
        questions: [],
      },
      "Loads quickly and works on mobile.",
    );

    expect(result.brief.definitionOfDone).toBe("Loads quickly; Works on mobile");
  });

  test("builds the checklist from confirmed items only", () => {
    const result = applyValidation(
      {
        items: [
          { label: "confirmed", category: "deliverable", text: "A website", quote: "website" },
          { label: "unclear", category: "style", text: "Modern style", quote: "modern" },
          { label: "confirmed", category: "features", text: "Search", quote: "search" },
        ],
        questions: [],
      },
      "A website with search.",
    );

    expect(result.checklist).toEqual(["A website", "Search"]);
  });

  test("removes empty questions, sorts, renumbers, and does not mutate input", () => {
    const input = {
      items: [
        { label: "confirmed", category: "deliverable", text: "Website", quote: "website" },
        { label: "confirmed", category: "style", text: "Modern", quote: "not in original" },
      ],
      questions: [
        { priority: 3, text: "When is it due?" },
        { priority: 1, text: "   " },
        { priority: 2, text: "Which pages?" },
      ],
    };
    const originalItems = input.items.map((item) => ({ ...item }));
    const originalQuestions = input.questions.map((question) => ({ ...question }));

    const result = applyValidation(input, "Build a website.");

    expect(result.questions).toEqual([
      { priority: 1, text: "Which pages?" },
      { priority: 2, text: "When is it due?" },
    ]);
    expect(input.items).toEqual(originalItems);
    expect(input.questions).toEqual(originalQuestions);
  });
});
