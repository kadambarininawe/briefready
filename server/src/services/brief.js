const BRIEF_FIELDS = [
  { key: "project", label: "Project", category: "deliverable" },
  { key: "style", label: "Style", category: "style" },
  { key: "pages", label: "Pages", category: "pages" },
  { key: "features", label: "Features", category: "features" },
  { key: "content", label: "Content", category: "content" },
  { key: "deadline", label: "Deadline", category: "deadline" },
  { key: "budget", label: "Budget", category: "budget" },
  { key: "definitionOfDone", label: "Definition of done", category: "definition of done" },
];

function buildBrief(items) {
  return BRIEF_FIELDS.map(({ key, label, category }) => {
    const item = items.find((i) => i.category === category);
    const aiStatus = item ? item.label : "missing";
    return {
      key,
      label,
      value: aiStatus === "missing" ? "" : (item.quote ?? ""),
      aiStatus,          // "confirmed" | "unclear" | "missing" (the AI's view)
      confirmed: false,  // the user's decision, always starts false
    };
  });
}

module.exports = { buildBrief };