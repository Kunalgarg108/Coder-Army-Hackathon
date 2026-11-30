# Stage 1: Problem Framing — ClearStart

## 1. Sector & Assumed Rules
* **Sector:** Individual Health Insurance (fictional company: **ClearStart Health**).
* **Assumed Rules:** Ages **18–65**, online cover **₹1L–₹50L**, synthetic data only. Any declared health condition **must** go to a human reviewer. AI never gives medical advice, sets prices, or rejects customers.

---

## 2. Candidate Problems

| Problem | Stage | Status | Why? |
| :--- | :--- | :--- | :--- |
| **1. ClearStart** *(Vague health disclosures)* | During Application | **Selected** | Fixes the root cause of delays and protects future claims; strongest need for AI + human review. |
| **2. ID & Document Checker** *(Blurry/mismatched uploads)* | Document Upload | **Parked** | Already solved by standard KYC tools; high risk to build OCR reliably in 4 hours. |
| **3. Plain-English Status Tracker** *(Confusing waiting updates)* | After Submission | **Parked** | Fixes the symptom after delays happen; better as a Phase 2 add-on. |

* **Problem 1 (Selected):** Customers struggle with medical jargon and type vague health answers (e.g., *"had sugar issue 2 years ago"*). This causes slow reviewer email back-and-forth, customer drop-off, and future claim denials. *(Unknown: real drop-off rates and reviewer time saved.)*
* **Problem 2 (Parked):** Bad ID photos or mismatched names are accepted silently and rejected days later, frustrating users and staff. *(Unknown: share of delays caused by bad uploads vs. health forms.)*
* **Problem 3 (Parked):** Confusing waiting statuses (e.g., *"Code 402"*) trigger anxious support calls and cancellations. *(Unknown: exact support call volume caused by status wording.)*

---

## 3. Selected Problem: ClearStart
* **Problem Statement:** During online health insurance signup, confusing terms lead to vague health disclosures—causing slow manual follow-ups for underwriters, customer drop-off, and risk of future claim rejections.
* **Who is Affected:** New health insurance applicants and human underwriting reviewers.
* **Alternatives Rejected:**
  * *50+ rigid checkboxes (No AI):* Overwhelms customers and increases form drop-off.
  * *Mandatory phone calls (Pure Human):* Slow and expensive to scale.
  * *Auto-approving AI:* Unsafe, biased, and vulnerable to errors or prompt injection.
* **AI vs. Normal Code vs. Humans:**
  * **AI:** Asks 1–3 simple follow-up questions for vague text, explains jargon using an approved glossary only, and summarizes cases with exact customer quotes + a draft email.
  * **Normal Code:** Checks age/coverage limits, flags declared conditions for human review, shows an *optional* doc upload ("Upload or Send Later") for standard conditions, and checks for prompt injection.
  * **Human Reviewer:** Makes all final decisions (Approve, Request Document, Escalate).
* **Success Indicators:** Higher first-time form completeness, fewer follow-up emails, faster review speed, and lower drop-off.
* **What Remains Uncertain:** Whether live follow-up questions feel helpful or intrusive to users, and how well AI handles complex multi-condition histories.

---

## 4. Evidence & Assumptions

| Type | Statement | How to Validate Later |
| :--- | :--- | :--- |
| **Given** | Fictional company, digital/assisted signup, synthetic data only, 4-part prototype with AI guardrails. | Fixed challenge brief boundary. |
| **Researched** | Insurers need clear medical disclosure (type, timeline, treatment) to underwrite accurately and avoid claim disputes. | Confirm exact wording with licensed underwriters and compliance teams. |
| **Assumption** | Age 18–65, ₹50L online limit, and mandatory mid-form PDF uploads increase customer drop-off. | Replace with real insurer rules; A/B test optional vs. mandatory uploads. |
| **Hypothesis** | Instant AI follow-up questions and quote-backed summaries cut email back-and-forth without hurting conversions. | Run a pilot with real reviewers and test users measuring email count and completion rate. |

---

## 5. Parked Problems — Next Steps
* **ID & Document Checker:** Measure real upload-rejection rates first; if high, plug a proven third-party OCR check right before ClearStart's form in Phase 2.
* **Plain-English Status Tracker:** Reuse ClearStart's AI summarizer and human-approval flow in Phase 2 to turn internal status codes into clear customer updates.