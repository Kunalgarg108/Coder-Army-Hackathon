import express from "express";
import path from "node:path";
import fs from "node:fs";
import { requireAuth } from "../middleware/auth.js";
import { uploadMiddleware } from "../middleware/upload.js";
import { verifyDocument } from "../services/docVerifier.js";
import { DocumentModel } from "../models/Document.js";

const router = express.Router();

router.post(
  "/verify",
  requireAuth,
  uploadMiddleware.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }
      const docCategory =
        req.body.docCategory === "MEDICAL_REPORT" ? "MEDICAL_REPORT" : "KYC_ID";
      const applicantName = req.body.applicantName || req.user.name || "";
      const applicantDob = req.body.applicantDob || "";

      const verification = await verifyDocument({
        filePath: req.file.path,
        docCategory,
        applicantName,
        applicantDob,
      });

      const doc = await DocumentModel.create({
        userId: req.user.id,
        docCategory,
        originalName: req.file.originalname,
        storedFileName: req.file.filename,
        mimeType:
          verification.detectedMime !== "unknown"
            ? verification.detectedMime
            : req.file.mimetype,
        fileSize: req.file.size,
        verification,
      });

      res.status(201).json({ document: doc });
    } catch (err) {
      console.error("Document verification error:", err);
      res
        .status(500)
        .json({ error: err.message || "Failed to verify document" });
    }
  },
);

router.get("/:id/file", requireAuth, async (req, res) => {
  try {
    const doc = await DocumentModel.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: "Document not found" });

    const isOwner = doc.userId.toString() === req.user.id;
    const isReviewer = req.user.role === "reviewer";
    if (!isOwner && !isReviewer) {
      return res
        .status(403)
        .json({ error: "Forbidden: cannot access another user's document" });
    }

    const fullPath = path.resolve("uploads", doc.storedFileName);
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: "Stored file missing on disk" });
    }

    res.setHeader("Content-Type", doc.mimeType);
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${doc.originalName}"`,
    );
    fs.createReadStream(fullPath).pipe(res);
  } catch (err) {
    res.status(500).json({ error: "Failed to stream document" });
  }
});

export default router;
