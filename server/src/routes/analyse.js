const express = require("express");
const { z } = require("zod");
const { analyseWithGemini } = require("../services/gemini");
const { runRules } = require("../services/rules");
const { applyValidation } = require("../services/validator");
const { buildBrief } = require("../services/brief");  

const router = express.Router();

const requestSchema = z.object({
  text: z
    .string()
    .max(4000, "Text must be 4000 characters or fewer.")
    .refine((text) => text.trim().length > 0, "Text is required."),
});

router.post("/", async (req, res) => {
  const result = requestSchema.safeParse(req.body);

  if (!result.success) {
    const tooLong = result.error.issues.some((issue) =>
      issue.message.includes("4000 characters"),
    );
    return res.status(400).json({
      error: tooLong ? "Text must be 4000 characters or fewer." : "Text is required.",
    });
  }

  let usedAI = true;
  let validated;

  try {
    const analysis = await analyseWithGemini(result.data.text);
    validated = applyValidation(analysis, result.data.text);
  } catch {
    usedAI = false;
    validated = applyValidation(runRules(result.data.text), result.data.text);
  }

  const warnings = [...validated.warnings];
  if (!usedAI) {
    warnings.unshift("Basic analysis only (AI unavailable).");
  }

  return res.json({
  items: validated.items,
  questions: validated.questions,
  brief: buildBrief(validated.items),   // was: validated.brief
  checklist: validated.checklist,
  meta: { usedAI, warnings },
  });
});

module.exports = router;
