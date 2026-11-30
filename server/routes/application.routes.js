import express from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { Application } from "../models/Application.js";
import { DocumentModel } from "../models/Document.js";
import { AuditLog } from "../models/AuditLog.js";
import { evaluateEligibility } from "../services/eligibilityEngine.js";
import { summarizeApplicationWithAI } from "../services/groqService.js";

const router = express.Router();

const createAppSchema = z.object({
  applicant: z.object({
    fullName: z.string().min(2).max(100),
    dob: z.string().min(8),
    city: z.string().min(2).max(60),
    coverageLakhs: z.coerce.number().min(1).max(500),
    isSmoker: z.boolean().default(false)
  }),
  kycDocumentId: z.string().nullable().optional(),
  medicalDocumentId: z.string().nullable().optional(),
  disclosure: z.object({
    rawText: z.string().max(3000).default(""),
    followUpQA: z
      .array(z.object({ question: z.string(), answer: z.string() }))
      .default([]),
    optionalDocStatus: z.enum(["NOT_NEEDED", "UPLOADED", "SEND_LATER"]).default("NOT_NEEDED")
  })
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const parsed = createAppSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid application fields", details: parsed.error.flatten() });
    }
    const { applicant, kycDocumentId, medicalDocumentId, disclosure } = parsed.data;

    const kycDoc = kycDocumentId
      ? await DocumentModel.findOne({ _id: kycDocumentId, userId: req.user.id })
      : null;
    const medDoc = medicalDocumentId
      ? await DocumentModel.findOne({ _id: medicalDocumentId, userId: req.user.id })
      : null;

    const det = evaluateEligibility({ applicant, disclosure, kycDoc, medDoc });

    const aiRes = await summarizeApplicationWithAI({
      applicant: { ...applicant, age: det.age },
      disclosure,
      kycDoc,
      medDoc,
      deterministicChecks: det
    });

    // Hard Deterministic Safety Override: AI can NEVER downgrade a hard risk or rule violation
    let finalTier = aiRes.recommendedTier;
    let overriddenByRules = false;

    if (
      det.injectionWarning ||
      !det.eligible ||
      kycDoc?.verification?.overallStatus === "FLAGGED" ||
      kycDoc?.verification?.metadataTamperWarning
    ) {
      if (finalTier !== "RED") overriddenByRules = true;
      finalTier = "RED";
    } else if (det.requiresHumanReview && finalTier === "GREEN") {
      overriddenByRules = true;
      finalTier = "YELLOW";
    }

    const appDoc = await Application.create({
      userId: req.user.id,
      status: "PENDING_REVIEW",
      applicant: { ...applicant, age: det.age },
      kycDocumentId: kycDoc ? kycDoc._id : null,
      medicalDocumentIds: medDoc ? [medDoc._id] : [],
      disclosure,
      deterministicChecks: {
        eligible: det.eligible,
        requiresHumanReview: det.requiresHumanReview,
        flags: det.flags,
        matchedOptionalDoc: det.matchedOptionalDoc,
        injectionWarning: det.injectionWarning
      },
      aiAssessment: {
        ...aiRes,
        recommendedTier: finalTier,
        overriddenByRules
      }
    });

    await AuditLog.create({
      applicationId: appDoc._id,
      actorId: req.user.id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: det.injectionWarning ? "APPLICATION_SUBMITTED_INJECTION_FLAGGED" : "APPLICATION_SUBMITTED",
      details: `Tier: ${finalTier}${overriddenByRules ? " (overridden by deterministic rules)" : ""}`
    });

    res.status(201).json({ application: appDoc });
  } catch (err) {
    console.error("Create application error:", err);
    res.status(500).json({ error: "Failed to submit application" });
  }
});

router.get("/mine", requireAuth, async (req, res) => {
  const apps = await Application.find({ userId: req.user.id })
    .populate("kycDocumentId")
    .populate("medicalDocumentIds")
    .sort({ createdAt: -1 });
  res.json({ applications: apps });
});

router.get("/", requireAuth, requireRole("reviewer"), async (_req, res) => {
  const apps = await Application.find({})
    .populate("kycDocumentId")
    .populate("medicalDocumentIds")
    .sort({ createdAt: -1 })
    .lean();

  const tierOrder = { RED: 0, YELLOW: 1, GREEN: 2 };
  apps.sort((a, b) => (tierOrder[a.aiAssessment?.recommendedTier] ?? 3) - (tierOrder[b.aiAssessment?.recommendedTier] ?? 3));

  const logs = await AuditLog.find({}).sort({ createdAt: -1 }).lean();
  const logsByApp = new Map();
  for (const log of logs) {
    const key = log.applicationId.toString();
    if (!logsByApp.has(key)) logsByApp.set(key, []);
    logsByApp.get(key).push(log);
  }

  const enriched = apps.map((a) => ({
    ...a,
    auditLogs: logsByApp.get(a._id.toString()) || []
  }));

  res.json({ applications: enriched });
});

const decisionSchema = z.object({
  action: z.enum(["APPROVED", "INFO_REQUESTED", "ESCALATED"]),
  finalNotes: z.string().max(2000).default(""),
  emailSentText: z.string().max(3000).default("")
});

router.post("/:id/decision", requireAuth, requireRole("reviewer"), async (req, res) => {
  const parsed = decisionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid decision payload" });
  }
  const { action, finalNotes, emailSentText } = parsed.data;
  const appDoc = await Application.findById(req.params.id);
  if (!appDoc) return res.status(404).json({ error: "Application not found" });

  appDoc.status = action;
  appDoc.humanDecision = {
    reviewerId: req.user.id,
    reviewerName: req.user.name,
    action,
    finalNotes,
    emailSentText,
    decidedAt: new Date()
  };
  await appDoc.save();

  const log = await AuditLog.create({
    applicationId: appDoc._id,
    actorId: req.user.id,
    actorName: req.user.name,
    actorRole: req.user.role,
    action: `REVIEWER_${action}`,
    details: finalNotes || (emailSentText ? "Email logged (simulated send)" : "Decision recorded")
  });

  res.json({ application: appDoc, auditLog: log });
});

export default router;