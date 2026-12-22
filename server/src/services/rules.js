const KEYWORD_PATTERNS = {
  deliverable:
    /\b(?:(?:a|an)\s+)?(?:website|web\s+site|web\s+app|mobile\s+app|application|app|platform|landing\s+page|online\s+store|e-?commerce\s+store|portal)\b/i,
  features:
    /\b(?:features?|functionality|login|log\s*in|sign\s*up|checkout|payments?|search|filters?|shopping\s+cart|booking|contact\s+form|newsletter|authentication|dashboard|uploads?|integrations?|notifications?|reservations?|user\s+accounts?)\b/i,
  pages: /\b(?:\d+\s+)?(?:pages?|screens?|routes?|sections?)\b/i,
  style: /\b(?:style|design|look|feel|theme|visuals?|colou?rs?|typography|layout)\b/i,
  content: /\b(?:content|copy|text|images?|photos?|videos?|articles?|blog|product\s+descriptions?)\b/i,
  deadline:
    /\b(?:deadline|due\s+date|due|date|launch(?:\s+date)?|delivery(?:\s+date)?|timeline|schedule|release\s+date)\b|\b\d{4}-\d{1,2}-\d{1,2}\b|\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b|\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,\s*\d{4})?\b|\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
  budget:
    /\b(?:budget|cost|price|pricing|spend|dollars?|budgeted)\b|\$\s?\d[\d,]*(?:\.\d{1,2})?|\b(?:USD|CAD|EUR|GBP)\s?\d[\d,]*(?:\.\d{1,2})?/i,
  "definition of done":
    /\b(?:definition\s+of\s+done|success\s+criteria|acceptance\s+criteria|done\s+when|complete\s+when|finished\s+when)\b/i,
  vagueStyle:
    /\b(?:modern|simple|nice|clean|good|beautiful|professional|easy|user-friendly)\b/i,
  vagueDeadline: /\b(?:asap|fast|soon|quickly)\b/i,
};

const CATEGORIES = [
  { name: "deliverable", missingText: "Type of deliverable", question: "What should be delivered?" },
  { name: "features", missingText: "Required features", question: "Which features do you need?" },
  { name: "pages", missingText: "Number and type of pages", question: "Which pages do you need?" },
  { name: "style", missingText: "Style or visual direction", question: "What style or visual direction do you prefer?" },
  { name: "content", missingText: "Content requirements", question: "What content should be included?" },
  { name: "deadline", missingText: "Deadline", question: "When is the deadline?" },
  { name: "budget", missingText: "Budget", question: "What is your budget?" },
  { name: "definition of done", missingText: "Definition of done", question: "How will you define a successful result?" },
];

const QUESTION_ORDER = [
  "deadline",
  "pages",
  "features",
  "style",
  "content",
  "budget",
  "definition of done",
  "deliverable",
];

function firstMatch(text, pattern) {
  const match = pattern.exec(text);
  return match ? match[0] : null;
}

function runRules(text) {
  const categoryResults = new Map();

  for (const category of CATEGORIES) {
    const keyword = firstMatch(text, KEYWORD_PATTERNS[category.name]);
    if (keyword) {
      categoryResults.set(category.name, {
        label: "confirmed",
        text: keyword,
        quote: keyword,
      });
      continue;
    }

    const vaguePattern =
      category.name === "deadline" ? KEYWORD_PATTERNS.vagueDeadline : KEYWORD_PATTERNS.vagueStyle;
    const vague = ["deadline", "style"].includes(category.name)
      ? firstMatch(text, vaguePattern)
      : null;

    categoryResults.set(
      category.name,
      vague
        ? { label: "unclear", text: `${category.name} is not defined`, quote: vague }
        : { label: "missing", text: category.missingText, quote: null },
    );
  }

  const items = CATEGORIES.map((category) => ({
    category: category.name,
    ...categoryResults.get(category.name),
  }));
  const questions = QUESTION_ORDER.filter(
    (category) => categoryResults.get(category).label !== "confirmed",
  ).map((category, index) => ({
    priority: index + 1,
    category,
    text: CATEGORIES.find((entry) => entry.name === category).question,
  }));

  return { items, questions };
}

module.exports = { runRules };