# Stage 1: Problem Framing — HireGate AI
**Fictional Company:** ApexTech Systems  
**Sector:** Enterprise Talent Acquisition & Candidate Onboarding  
**Checkpoint Tag:** `stage1-complete`

---

## 1. Chosen Sector & Assumed Rules
The challenge brief leaves the industry sector open so teams can define their own domain and constraints. We are focusing on **Candidate Onboarding** in **Enterprise Recruitment**—taking job applicants from initial interest to a verified application and skill check at a fictional tech company, **ApexTech Systems**.

Because real company policies aren't provided, we are building around four explicit assumptions:
* **6-Month Role Cooldown:** An applicant can only apply to the same role once every 180 days, tracked via normalized phone numbers (`libphonenumber`) and OTP verification. Being blocked from one role does not stop them from matching with other open roles.
* **Hard Rules First:** Non-negotiable requirements (cooldown status, minimum experience, mandatory certifications/work authorization) are checked deterministically in code before any AI runs.
* **No Silent Rejections:** Every rejection must show the exact failed rule or missing skill backed by quotes from the candidate's resume.
* **Privacy & Synthetic Data:** Direct PII (name, phone, email, address) is stripped before calling an LLM, and all test resumes/records in this repo are 100% synthetic.

---

## 2. Candidate Problems Shortlist

We looked at three main points in ApexTech's candidate onboarding flow:

1. **Pre-Screening Friction, Duplicate Spam & Opaque Rejections (Selected)**  
   * **Who:** Job applicants and talent screening teams.  
   * **Why it matters:** Candidates waste time filling out long application forms before knowing if they even qualify. Recruiters get flooded with repeat submissions within 6 months, and rejected applicants get generic "unfortunately" emails with no feedback or redirection to better-fitting roles.  
   * **What we know vs. assume:** We know from the brief that onboarding requires collecting documents, checking eligibility, and communicating clear outcomes. We assume a resume-first check with a 6-month phone cooldown cuts spam, and we hypothesize that evidence-backed rejections plus alternative role matching will retain good candidates. We still need to test how often unconventional resumes get misclassified or how many candidates complete follow-up clarification questions.

2. **Post-Offer Background Verification (BGV) Delays (Parked)**  
   * **Who:** Offer-accepted hires and HR compliance teams.  
   * **Why it matters:** New hires often wait weeks to join while employment history, degrees, and ID proofs are manually verified across third-party agencies.  
   * **What's unknown:** Real BGV requires live integrations with external verification vendors, universities, and government databases, which we cannot access in a 4-hour build.

3. **Technical Interview Scheduling Bottlenecks (Parked)**  
   * **Who:** Shortlisted candidates and engineering interviewers.  
   * **Why it matters:** Good candidates drop out when manual calendar coordination across panels and time zones takes days.  
   * **What's unknown:** Without live company calendar APIs and interviewer load rules, this becomes a mock scheduling exercise rather than a real test of screening logic.

---

## 3. Selected Problem & Rationale

### Problem Statement
Applicants have to fill out lengthy forms before finding out if they meet basic role criteria, recruiters deal with repeat applications inside a 6-month window, and rejected candidates receive no explanation or alternative job matches.

### Why We Picked This Problem
* **Fixes the front door:** It improves the first step of onboarding for every single applicant, not just late-stage hires.
* **Realistic 4-hour scope:** Phone OTP + cooldown checks, resume parsing, rule evaluation, AI scoring, clarification questions, and a pre-filled form can all be built and tested end-to-end without external third-party dependencies.
* **Clean split between rules and AI:** Cooldowns and hard minimums belong in deterministic code, while semantic skill matching, evidence extraction, and follow-up questions are where an LLM actually helps.

### Evidence & Assumptions Breakdown
* **Given (from brief):** ApexTech must move prospective applicants from initial interest to an active relationship by collecting information/documents, reviewing eligibility, and communicating clear outcomes.
* **Researched:** None cited in Stage 1—rather than pulling unverified hiring stats during a 90-minute sprint, we are treating our impact estimates as hypotheses to test with synthetic cases in Stage 4 (and real ATS funnel logs in production).
* **Assumption:** Normalizing phone numbers to E.164 and requiring an OTP before locking a 6-month cooldown prevents duplicate spam without letting someone lock out another person's number.
* **Hypothesis:** Giving rejected candidates exact resume citations, a short upskilling checklist, and one-click matching to other open roles improves candidate experience without extra recruiter effort.

### Approaches We Considered
* **Keyword-only ATS filter:** Fast and deterministic, but misses transferable skills (e.g., rejecting someone who knows *FastAPI/Express* when the JD says *REST APIs*) and gives unhelpful rejections.
* **Pure LLM screening:** Too risky—an LLM can hallucinate requirements, fall for prompt injections hidden in PDFs, or override hard company rules.
* **Our Choice (Three-Layer Gatekeeper):** Layer 1 checks hard rules and 6-month cooldowns in SQL/code. Layer 2 uses an LLM (with PII masked) to score 5 weighted dimensions using verbatim resume quotes. Layer 3 routes the candidate to *Approve (Auto-Fill Form)*, *Clarify (2–3 AI follow-up questions)*, *Alternative Roles*, or *Human Review*.

### Where AI Adds Value vs. Where We Keep It Out
* **Use AI for:** Matching equivalent skills/projects against JD criteria, pulling verbatim resume quotes as evidence, asking 2–3 targeted clarification questions on borderline resumes, matching rejected profiles to other open roles, and flagging contradictions between resume text and form inputs.
* **Do NOT use AI for:** Phone normalization, 6-month cooldown enforcement, hard experience/degree cutoffs, or final autonomous overrides (recruiters can always override AI decisions with a logged reason).

### Target Outcomes & Open Questions
* **Goals:** Zero duplicate applications per role within 6 months; 100% of rejections backed by resume quotes and alternative role suggestions; faster form submission via auto-fill; full audit log of rules, AI scores, and human overrides.
* **Open questions:** Where to set the exact score cutoffs between *Strong Match* and *Borderline*, and whether stripping names/emails is enough to prevent indirect bias from college or company names.

---

## 4. Parked Problems & Next Steps

* **Parked Problem 2 (Post-Offer BGV):** Parked because authentic verification needs third-party agency and university APIs we don't have today. *Next step:* Reuse our document parser and resume-vs-form contradiction detector in Phase 2 to cross-check uploaded payslips, relieving letters, and degree certificates before HR sign-off.
* **Parked Problem 3 (Interview Scheduling):** Parked because calendar coordination is mostly a deterministic ERP workflow where AI adds little core value compared to screening. *Next step:* Trigger automated interviewer slot matching right after a candidate finishes our post-application skill check.
