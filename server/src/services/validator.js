const briefFields = {
  deliverable: "project",
  style: "style",
  pages: "pages",
  features: "features",
  content: "content",
  deadline: "deadline",
  "definition of done": "definitionOfDone",
};

function normalizeText(text) {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

// Lower number = more important. weight <= 2 means "must" ask.
const questionWeight = {
  deadline: 1,
  deliverable: 1,
  budget: 1,
  pages: 2,
  features: 2,
  "definition of done": 2,
  style: 3,
  content: 3,
};
const MUST_MAX_WEIGHT = 2;

const vagueSuggestions = {
  modern: "Share 2-3 example websites you like.",
  simple: "List the exact features you need.",
  clean: "Share a reference design or colours.",
  nice: "Describe what 'nice' means with examples.",
  good: "Say what 'good' means, with measurable points.",
  beautiful: "Share reference designs you find beautiful.",
  professional: "Share example sites or brands that look professional to you.",
  easy: "Describe the task that should be easy, and for whom.",
  "user-friendly": "Describe the main user tasks that must be easy.",
  asap: "Give an exact deadline date.",
  fast: "Give an exact deadline date, or a speed target.",
  soon: "Give an exact deadline date.",
  quickly: "Give an exact deadline date.",
};
const categorySuggestions = {
  deadline: "Give an exact deadline date.",
  style: "Share example designs or colours.",
};

function suggestionFor(item) {
  const quote = normalizeText(item.quote || "");
  const word = Object.keys(vagueSuggestions).find((w) =>
    new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(quote),
  );
  return word ? vagueSuggestions[word] : categorySuggestions[item.category] || null;
}

function weightOf(question) {
  return questionWeight[question.category] || 3;
}

function applyValidation(result, originalText) {
  const normalizedOriginal = normalizeText(originalText);
  let downgradedCount = 0;

  const items = result.items.map((item) => {
    const needsQuote = item.label === "confirmed" || item.label === "unclear";
    const validQuote =
      typeof item.quote === "string" &&
      item.quote.trim().length > 0 &&
      normalizedOriginal.includes(normalizeText(item.quote));

    if (needsQuote && !validQuote) {
      downgradedCount += 1;
      return { ...item, label: "missing", quote: null };
    }

    if (item.label === "unclear") {
      return { ...item, suggestion: suggestionFor(item) };
    }

    return { ...item };
  });

  const brief = {
    project: "To be confirmed",
    style: "To be confirmed",
    pages: "To be confirmed",
    features: "To be confirmed",
    content: "To be confirmed",
    deadline: "To be confirmed",
    definitionOfDone: "To be confirmed",
  };
  const confirmedTextByField = new Map();
  const confirmedItems = items.filter((item) => item.label === "confirmed");

  for (const item of confirmedItems) {
    const field = briefFields[item.category];
    if (field) {
      const texts = confirmedTextByField.get(field) || [];
      texts.push(item.text);
      confirmedTextByField.set(field, texts);
    }
  }

  for (const [field, texts] of confirmedTextByField) {
    brief[field] = texts.join("; ");
  }

  const questions = (result.questions || [])
    .filter((question) => question && typeof question.text === "string" && question.text.trim())
    .slice()
    .sort((a, b) => weightOf(a) - weightOf(b) || a.priority - b.priority)
    .map((question, index) => ({
      priority: index + 1,
      category: question.category || null,
      level: weightOf(question) <= MUST_MAX_WEIGHT ? "must" : "nice",
      text: question.text,
    }));

  const warning =
    downgradedCount === 1
      ? "1 item downgraded because its quote was missing or not found."
      : `${downgradedCount} items downgraded because their quotes were missing or not found.`;

  return {
    items,
    questions,
    brief,
    checklist: confirmedItems.map((item) => item.text),
    warnings: downgradedCount ? [warning] : [],
  };
}

module.exports = { applyValidation };