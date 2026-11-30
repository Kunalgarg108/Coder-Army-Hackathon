import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    docCategory: {
      type: String,
      enum: ["KYC_ID", "MEDICAL_REPORT"],
      required: true,
    },
    originalName: { type: String, required: true },
    storedFileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true },
    verification: {
      overallStatus: {
        type: String,
        enum: ["VERIFIED", "NEEDS_REVIEW", "FLAGGED"],
        required: true,
      },
      magicBytesOk: Boolean,
      detectedMime: String,
      qualityOk: Boolean,
      qualityNote: String,
      metadataTamperWarning: Boolean,
      detectedCreator: String,
      extractionMethod: String,
      extractedTextSnippet: String,
      extractedFields: {
        detectedIdType: String,
        detectedIdNumber: String,
        detectedDob: String,
        detectedNameLine: String,
        expiryValid: Boolean,
      },
      checksumValid: Boolean,
      nameSimilarityScore: Number,
      dobMatch: Boolean,
      externalRegistry: {
        simulated: { type: Boolean, default: true },
        status: String,
        note: String,
      },
      warnings: [String],
    },
  },
  { timestamps: true },
);

export const DocumentModel = mongoose.model("Document", documentSchema);
