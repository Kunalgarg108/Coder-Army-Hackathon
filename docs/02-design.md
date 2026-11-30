# ClearStart — System Design Document

**Sector Assumption:** Individual Health Insurance Onboarding (India, 100% Synthetic Data)  
**Stack:** MERN (MongoDB, Express, React + Vite + Tailwind CSS, Node.js) + Groq API

---

## 1. Overview & Key Assumptions

**ClearStart** is a two-role health insurance onboarding web app that catches vague medical disclosures upfront, verifies uploaded IDs/lab reports with real deterministic code, and equips human underwriters with a quote-backed case file.

| Type | Statement |
| :--- | :--- |
| **Given** | Fictional insurer; digital onboarding; 100% synthetic data only; UI + API + DB + AI required. |
| **Researched** | PAN follows `[A-Z]{5}[0-9]{4}[A-Z]` and 12-digit IDs use the Verhoeff checksum. Groq self-serve API uses `openai/gpt-oss-20b` & `openai/gpt-oss-120b` (strict JSON outputs) + optional `meta-llama/llama-prompt-guard-2-86m`. |
| **Assumption** | Hard rules: age $18\text{--}65$, online cover ₹1L–₹50L, and any health disclosure mandates human review. Optional medical uploads always include a **"Send Later"** option. |
| **Hypothesis** | Asking 1–3 calm follow-up questions pre-submit reduces incomplete cases reaching underwriters. |

---

## 2. End-to-End Flow & UI Screens

> Export Mermaid diagrams to `/docs/diagrams/` before tagging `stage2-complete`.

```mermaid
flowchart LR
    A[Login + 1-Click Demo] -->|customer| B[Apply Form: Info + KYC Upload]
    B --> C[Real Doc Verifier: Magic Bytes, Sharp, PDF/OCR, PAN/Verhoeff, Fuzzy Match]
    C --> D[Health Disclosure + Glossary Modal]
    D --> E[Pre-Check: docRules.json + Groq gpt-oss-20b]
    E --> F[0-3 Follow-Ups + Optional Lab Upload / Send Later]
    F --> G[Submit: eligibilityEngine + Groq gpt-oss-120b Summary]
    G --> H[(MongoDB + AuditLog)]
    A -->|reviewer| I[Reviewer Queue: RED / YELLOW / GREEN]
    H --> I
    I --> J[Side-by-Side Doc Viewer + Rules vs AI Panel]
    J --> K[Human Decision: Approve / Request Info / Escalate]
```

**Four Responsive Screens (React + Tailwind CSS):**
1. **`LoginPage.jsx`:** Real JWT login/register + **1-Click Demo Login** buttons for 4 synthetic personas.
2. **`CustomerDashboard.jsx`:** Displays only the customer's own applications and statuses + "Start New Application".
3. **`ApplyFormPage.jsx`:** Basic info, live KYC upload with verification badges, health text box, **"Explain Term"** modal, inline AI follow-up questions, and optional lab report upload (**"Upload or Send Later"**).
4. **`ReviewerDashboard.jsx`:** Priority queue (`RED -> YELLOW -> GREEN`), embedded PDF/image viewer, separated **Deterministic Checks** vs. **AI Summary (with exact quotes)** panels, editable email draft, human decision controls, and Audit Log.

---

## 3. Architecture, Stack & Real vs. Simulated Split

| Layer | Tools / Packages | Role |
| :--- | :--- | :--- |
| **Frontend** | React (Vite), Tailwind CSS, React Router, Axios | Customer portal, Reviewer workbench, embedded doc viewer |
| **Backend** | Node.js, Express, Mongoose, Zod, `jsonwebtoken`, `bcryptjs` | REST API, JWT RBAC, hard eligibility rules, audit logs |
| **Doc Verification** | `multer`, `file-type`, `sharp`, `pdf-parse`, `tesseract.js` | Binary check, quality/blur, PDF tamper metadata, OCR, fuzzy match |
| **Database** | MongoDB (Atlas/local) via Mongoose | Stores users, documents, applications, audit logs |
| **AI Service** | `groq-sdk` (`gpt-oss-20b`, `gpt-oss-120b`, `llama-prompt-guard-2-86m`) | Follow-up Qs, glossary Q&A, structured quote-backed case summaries |

* **100% Real:** JWT auth & RBAC, MongoDB persistence, file upload (5MB max), magic-byte validation, image quality checks, PDF creator tamper check (Photoshop/Canva), PDF/OCR text extraction, PAN + Verhoeff math, fuzzy Name/DOB matching, hard eligibility rules, live Groq JSON calls + Zod validation, file streaming viewer, and audit logging.
* **Clearly Simulated:** External KYC lookup (`verifyWithExternalRegistry()` in `registryAdapter.js` labeled `SIMULATED_SANDBOX`), outbound email delivery (previewed & logged locally), and local `uploads/` storage.

---

## 4. MongoDB Schema & Pre-Seeded Demo Users

**4 Mongoose Collections** (+ static `glossary.json` & `docRules.json`):
1. **`users`:** `name`, `email` (unique), `passwordHash`, `role` (`customer` | `reviewer`), `isDemoUser`.
2. **`documents`:** `userId`, `docCategory` (`KYC_ID` | `MEDICAL_REPORT`), file metadata, `verification` (`magicBytesOk`, `qualityOk`, `metadataTamperWarning`, `detectedCreator`, `extractedTextSnippet`, `extractedFields`, `checksumValid`, `nameSimilarityScore`, `dobMatch`, `externalRegistryStatus`).
3. **`applications`:** `userId`, `status` (`PENDING_REVIEW` | `APPROVED` | `INFO_REQUESTED` | `ESCALATED`), `applicant`, `kycDocumentId`, `medicalDocumentIds`, `disclosure` (`rawText`, `followUpQA[]`, `optionalDocStatus`), `deterministicChecks`, `aiAssessment`, `humanDecision`.
4. **`auditlogs`:** `applicationId`, `actorId`, `actorRole`, `action`, `meta`, `createdAt`.

**Demo Personas (`npm run seed`):**

| Persona | Email | Password | Role | Seeded State |
| :--- | :--- | :--- | :--- | :--- |
| Ananya Verma | `ananya@demo.clearstart.test` | `Demo@123` | `customer` | Pre-seeded `GREEN` clean case (Age 27) |
| Rohan Mehta | `rohan@demo.clearstart.test` | `Demo@123` | `customer` | Fresh account for live vague-diabetes demo |
| Vikram Nair | `vikram@demo.clearstart.test` | `Demo@123` | `customer` | Pre-seeded `RED` case (chest issue + KYC mismatch) |
| Meera Kulkarni | `meera@demo.clearstart.test` | `Review@123` | `reviewer` | Full Reviewer Queue, decisions & Audit Logs |

---

## 5. REST API & RBAC Security

* **Middleware:** `requireAuth` validates JWT; `requireRole("reviewer")` locks queue & decision routes; ownership check enforces `doc.userId === req.user.id` for customers (files are never publicly exposed via `express.static`).

| Method & Endpoint | Role | Purpose |
| :--- | :--- | :--- |
| `POST /api/auth/login` & `/register` | Public | Authenticate or register synthetic customer; returns JWT |
| `POST /api/documents/verify` | `customer` | Runs real `docVerifier.js` + `registryAdapter.js`; saves `Document` |
| `GET /api/documents/:id/file` | Owner / `reviewer` | Streams uploaded PDF/image securely for inline preview |
| `POST /api/ai/check-disclosure` | `customer` | Runs `docRules.json` + Groq `gpt-oss-20b` for 0–3 follow-ups |
| `POST /api/ai/explain-term` | `customer` | Groq `gpt-oss-20b` strictly grounded in `glossary.json` |
| `POST /api/applications` | `customer` | Runs `eligibilityEngine.js` + Groq `gpt-oss-120b` summary + `AuditLog` |
| `GET /api/applications/mine` | `customer` | Lists only logged-in customer's applications |
| `GET /api/applications` | `reviewer` | Returns priority-sorted queue (`RED -> YELLOW -> GREEN`) |
| `POST /api/applications/:id/decision` | `reviewer` | Records human decision, edited email log, and `AuditLog` |

---

## 6. Deterministic Code vs. AI Guardrails

### Deterministic Core (No AI)
* **`docVerifier.js`:** Magic bytes (`file-type`), image resolution/blur (`sharp`), PDF creator tamper alerts (`pdf-parse`), OCR (`tesseract.js`), PAN regex + 12-digit Verhoeff checksum, and Levenshtein fuzzy Name/DOB cross-check.
* **`eligibilityEngine.js`:** Enforces $18 \le \text{age} \le 65$, ₹1L–₹50L cover, mandatory human review on any health disclosure/KYC warning, `docRules.json` condition matching, and prompt-injection regex screening.

### Bounded AI Layer (`groqService.js`)
* **Role:** Clarifying vague disclosures (`gpt-oss-20b`), plain-English glossary help (`gpt-oss-20b`), and underwriter summary + verbatim quotes + tier suggestion + draft email (`gpt-oss-120b`). **AI never approves or rejects.**
* **Guardrails:**
  1. All customer text wrapped in `<customer_input>` tags; screened by regex + optional `llama-prompt-guard-2-86m`.
  2. Strict Groq JSON Schema (`strict: true`) + Zod double-validation.
  3. Server clamps tier to `RED` on injection, tamper alerts, or hard rule failures, and verifies `exactQuotes` exist in source text.
  4. Glossary prompt refuses medical or disclosure-evasion advice.
  5. Safe fallback to `YELLOW — Manual Review` on API/schema error + `USE_MOCK_AI=true` offline toggle.

---

## 7. Test Plan & Configuration

* **Automated (`Vitest` + `Supertest`):** Age/cover boundaries, PAN & Verhoeff checksums, spoofed file magic-byte rejection, Photoshop/Canva PDF metadata flagging, fuzzy name mismatch, and RBAC `403` enforcement.
* **AI & Out-of-Path Tests (logged in `/docs/03-test-results.md`):** Vague chest-pain disclosure, prompt-injection override attempt, evasion advice request in glossary, tampered PDF upload, and age-out-of-range + mocked AI timeout fallback.
