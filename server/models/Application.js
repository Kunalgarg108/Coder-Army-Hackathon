import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["PENDING_REVIEW", "APPROVED", "INFO_REQUESTED", "ESCALATED"],
      default: "PENDING_REVIEW",
    },
    applicant: {
      fullName: { type: String, required: true },
      dob: { type: String, required: true },
      age: { type: Number, required: true },
      city: { type: String, required: true },
      coverageLakhs: { type: Number, required: true },
      isSmoker: { type: Boolean, default: false },
    },
    kycDocumentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Document",
      default: null,
    },
    medicalDocumentIds: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Document" },
    ],
    disclosure: {
      rawText: { type: String, default: "" },
      followUpQA: [
        {
          question: String,
          answer: String,
        },
      ],
      optionalDocStatus: {
        type: String,
        enum: ["NOT_NEEDED", "UPLOADED", "SEND_LATER"],
        default: "NOT_NEEDED",
      },
    },
    deterministicChecks: {
      eligible: { type: Boolean, required: true },
      requiresHumanReview: { type: Boolean, required: true },
      flags: [String],
      matchedOptionalDoc: { type: String, default: null },
      injectionWarning: { type: Boolean, default: false },
    },
    aiAssessment: {
      summaryBullets: [String],
      exactQuotes: [String],
      recommendedTier: {
        type: String,
        enum: ["GREEN", "YELLOW", "RED"],
        required: true,
      },
      reasoning: String,
      draftEmail: String,
      modelUsed: String,
      overriddenByRules: { type: Boolean, default: false },
    },
    humanDecision: {
      reviewerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      reviewerName: { type: String, default: null },
      action: { type: String, default: null },
      finalNotes: { type: String, default: null },
      emailSentText: { type: String, default: null },
      decidedAt: { type: Date, default: null },
    },
  },
  { timestamps: true },
);

export const Application = mongoose.model("Application", applicationSchema);
