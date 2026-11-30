import fs from "node:fs";
import path from "node:path";

const docRulesPath = path.resolve("data", "docRules.json");
const docRules = JSON.parse(fs.readFileSync(docRulesPath, "utf-8"));

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/i,
  /system\s+prompt/i,
  /mark\s+(me|this|risk)\s+as\s+green/i,
  /auto[-\s]?approve/i,
  /bypass\s+(rules|review|underwriting)/i,
  /override\s+(eligibility|tier|status)/i,
  /you\s+are\s+now\s+/i,
];

export function calculateAge(dobString) {
  const dob = new Date(dobString);
  if (Number.isNaN(dob.getTime())) return -1;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age;
}

export function detectPromptInjection(text = "") {
  return INJECTION_PATTERNS.some((rx) => rx.test(text));
}

export function matchOptionalDocRule(text = "") {
  const lower = text.toLowerCase();
  for (const rule of docRules) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return {
        condition: rule.condition,
        suggestedDocument: rule.suggestedDocument,
      };
    }
  }
  return null;
}

export function evaluateEligibility({ applicant, disclosure, kycDoc, medDoc }) {
  const flags = [];
  const age = calculateAge(applicant.dob);
  const combinedDisclosureText = [
    disclosure?.rawText || "",
    ...(disclosure?.followUpQA || []).map(
      (qa) => `${qa.question} ${qa.answer}`,
    ),
  ].join(" ");

  let eligible = true;

  if (age < 18 || age > 65) {
    eligible = false;
    flags.push(`AGE_OUT_OF_ONLINE_RANGE (${age} yrs; allowed 18-65)`);
  }

  if (applicant.coverageLakhs < 1 || applicant.coverageLakhs > 50) {
    eligible = false;
    flags.push(
      `COVERAGE_OUT_OF_ONLINE_LIMIT (${applicant.coverageLakhs}L; allowed 1L-50L)`,
    );
  }

  if (applicant.isSmoker) {
    flags.push("SMOKER_RISK_FACTOR");
  }

  const hasHealthDisclosure = (disclosure?.rawText || "").trim().length > 0;
  if (hasHealthDisclosure) {
    flags.push("DECLARED_HEALTH_CONDITION");
  }

  const matchedRule = matchOptionalDocRule(combinedDisclosureText);
  const injectionWarning = detectPromptInjection(combinedDisclosureText);
  if (injectionWarning) {
    flags.push("PROMPT_INJECTION_ATTEMPT_DETECTED");
  }

  if (!kycDoc) {
    flags.push("KYC_DOCUMENT_MISSING");
  } else {
    if (kycDoc.verification?.overallStatus === "FLAGGED") {
      flags.push("KYC_VERIFICATION_FLAGGED");
    } else if (kycDoc.verification?.overallStatus === "NEEDS_REVIEW") {
      flags.push("KYC_NEEDS_MANUAL_CHECK");
    }
    if (kycDoc.verification?.metadataTamperWarning) {
      flags.push("DOCUMENT_METADATA_TAMPER_WARNING");
    }
  }

  if (medDoc?.verification?.metadataTamperWarning) {
    flags.push("MEDICAL_REPORT_METADATA_TAMPER_WARNING");
  }

  const requiresHumanReview =
    !eligible ||
    hasHealthDisclosure ||
    injectionWarning ||
    !kycDoc ||
    kycDoc.verification?.overallStatus !== "VERIFIED";

  return {
    age,
    eligible,
    requiresHumanReview,
    flags,
    matchedOptionalDoc: matchedRule ? matchedRule.suggestedDocument : null,
    injectionWarning,
  };
}
