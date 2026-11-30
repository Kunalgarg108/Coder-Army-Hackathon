import express from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import {
  checkDisclosureWithAI,
  explainTermWithAI,
} from "../services/groqService.js";
import {
  detectPromptInjection,
  matchOptionalDocRule,
} from "../services/eligibilityEngine.js";

const router = express.Router();

router.post("/check-disclosure", requireAuth, async (req, res) => {
  const parsed = z
    .object({ rawText: z.string().max(3000) })
    .safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid disclosure text" });
  }
  const { rawText } = parsed.data;
  const injectionWarning = detectPromptInjection(rawText);
  const optionalDocHint = matchOptionalDocRule(rawText);

  if (injectionWarning) {
    return res.json({
      needsFollowUp: false,
      questions: [],
      friendlyNote:
        "Your note has been flagged for direct review by a human underwriter.",
      optionalDocHint: null,
      injectionWarning: true,
      modelUsed: "deterministic-guardrail",
    });
  }

  const aiRes = await checkDisclosureWithAI(rawText);
  res.json({
    ...aiRes,
    optionalDocHint,
    injectionWarning: false,
  });
});

router.post("/explain-term", requireAuth, async (req, res) => {
  const parsed = z
    .object({ query: z.string().min(1).max(500) })
    .safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Please enter a term or question" });
  }
  const result = await explainTermWithAI(parsed.data.query);
  res.json(result);
});

export default router;
