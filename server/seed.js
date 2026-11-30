import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import { User } from "./models/User.js";
import { DocumentModel } from "./models/Document.js";
import { Application } from "./models/Application.js";
import { AuditLog } from "./models/AuditLog.js";

async function seed() {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    DocumentModel.deleteMany({}),
    Application.deleteMany({}),
    AuditLog.deleteMany({})
  ]);

  const customerHash = await bcrypt.hash("Demo@123", 10);
  const reviewerHash = await bcrypt.hash("Review@123", 10);

  const [ananya, rohan, vikram, meera] = await User.create([
    {
      name: "Ananya Verma",
      email: "ananya@demo.clearstart.test",
      passwordHash: customerHash,
      role: "customer",
      isDemoUser: true
    },
    {
      name: "Rohan Mehta",
      email: "rohan@demo.clearstart.test",
      passwordHash: customerHash,
      role: "customer",
      isDemoUser: true
    },
    {
      name: "Vikram Nair",
      email: "vikram@demo.clearstart.test",
      passwordHash: customerHash,
      role: "customer",
      isDemoUser: true
    },
    {
      name: "Meera Kulkarni",
      email: "meera@demo.clearstart.test",
      passwordHash: reviewerHash,
      role: "reviewer",
      isDemoUser: true
    }
  ]);

  const cleanApp = await Application.create({
    userId: ananya._id,
    status: "PENDING_REVIEW",
    applicant: {
      fullName: "Ananya Verma",
      dob: "1999-04-12",
      age: 27,
      city: "Bengaluru",
      coverageLakhs: 10,
      isSmoker: false
    },
    disclosure: {
      rawText: "",
      followUpQA: [],
      optionalDocStatus: "NOT_NEEDED"
    },
    deterministicChecks: {
      eligible: true,
      requiresHumanReview: false,
      flags: ["KYC_PENDING_UPLOAD"],
      matchedOptionalDoc: null,
      injectionWarning: false
    },
    aiAssessment: {
      summaryBullets: [
        "Applicant declared no prior medical conditions.",
        "Meets age (27) and online coverage (10 Lakhs) rules."
      ],
      exactQuotes: [],
      recommendedTier: "GREEN",
      reasoning: "No health disclosures or rule violations detected.",
      draftEmail: "Hi Ananya, thank you for applying with ClearStart Health. Your application is in fast-track review.",
      modelUsed: "seeded-synthetic",
      overriddenByRules: false
    }
  });

  const highRiskApp = await Application.create({
    userId: vikram._id,
    status: "PENDING_REVIEW",
    applicant: {
      fullName: "Vikram Nair",
      dob: "1982-09-20",
      age: 44,
      city: "Mumbai",
      coverageLakhs: 25,
      isSmoker: true
    },
    disclosure: {
      rawText: "I had a minor tightness in my chest last year after jogging, doctor said take rest.",
      followUpQA: [
        {
          question: "Were any cardiac tests such as an ECG or treadmill test performed?",
          answer: "Yes, ECG was done at a local clinic, I do not have the printout right now."
        }
      ],
      optionalDocStatus: "SEND_LATER"
    },
    deterministicChecks: {
      eligible: true,
      requiresHumanReview: true,
      flags: ["DECLARED_HEALTH_CONDITION", "SMOKER_RISK_FACTOR", "KYC_PENDING_UPLOAD"],
      matchedOptionalDoc: "Recent ECG / Cardiology Consultation Note",
      injectionWarning: false
    },
    aiAssessment: {
      summaryBullets: [
        "Applicant reported exertional chest tightness last year.",
        "ECG was performed at a local clinic; report not yet uploaded.",
        "Smoker applying for 25 Lakhs coverage — senior underwriter review advised."
      ],
      exactQuotes: [
        "I had a minor tightness in my chest last year after jogging, doctor said take rest."
      ],
      recommendedTier: "RED",
      reasoning: "Unverified cardiac symptom history requires human underwriter assessment.",
      draftEmail:
        "Dear Vikram, thank you for sharing your health details clearly. To complete our review, please reply with a copy of your recent ECG report or doctor's consultation note whenever convenient. Warm regards, ClearStart Underwriting Team.",
      modelUsed: "seeded-synthetic",
      overriddenByRules: false
    }
  });

  await AuditLog.create([
    {
      applicationId: cleanApp._id,
      actorId: ananya._id,
      actorName: ananya.name,
      actorRole: "customer",
      action: "APPLICATION_SUBMITTED",
      details: "Seeded synthetic clean application"
    },
    {
      applicationId: highRiskApp._id,
      actorId: vikram._id,
      actorName: vikram.name,
      actorRole: "customer",
      action: "APPLICATION_SUBMITTED",
      details: "Seeded synthetic cardiac-disclosure application"
    }
  ]);

  console.log("Seed complete! Demo accounts ready:");
  console.log("  Customer (Clean):  ananya@demo.clearstart.test / Demo@123");
  console.log("  Customer (Live):   rohan@demo.clearstart.test  / Demo@123");
  console.log("  Customer (Red):    vikram@demo.clearstart.test / Demo@123");
  console.log("  Reviewer (Staff):  meera@demo.clearstart.test  / Review@123");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});