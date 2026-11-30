import React, { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";

const QUICK_TERMS = ["Pre-existing Condition", "Waiting Period", "Deductible", "Non-disclosure"];

export default function ApplyFormPage() {
  const { user } = useAuth();
  const [myApps, setMyApps] = useState([]);

  // Basic form state
  const [fullName, setFullName] = useState(user?.name || "");
  const [dob, setDob] = useState("1992-05-14");
  const [city, setCity] = useState("Pune");
  const [coverageLakhs, setCoverageLakhs] = useState(10);
  const [isSmoker, setIsSmoker] = useState(false);

  // Real Document Verification states
  const [kycDoc, setKycDoc] = useState(null);
  const [kycUploading, setKycUploading] = useState(false);
  const [medDoc, setMedDoc] = useState(null);
  const [medUploading, setMedUploading] = useState(false);

  // Health disclosure & AI follow-up states
  const [rawText, setRawText] = useState("");
  const [checkingAI, setCheckingAI] = useState(false);
  const [aiCheckResult, setAiCheckResult] = useState(null);
  const [followUpAnswers, setFollowUpAnswers] = useState([]);
  const [optionalDocStatus, setOptionalDocStatus] = useState("NOT_NEEDED");

  // Grounded glossary helper state
  const [termQuery, setTermQuery] = useState("");
  const [termLoading, setTermLoading] = useState(false);
  const [termResponse, setTermResponse] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  async function loadMyApps() {
    const { data } = await api.get("/applications/mine");
    setMyApps(data.applications || []);
  }

  useEffect(() => {
    loadMyApps();
  }, []);

  async function handleFileUpload(e, docCategory) {
    const file = e.target.files?.[0];
    if (!file) return;
    const setter = docCategory === "KYC_ID" ? setKycUploading : setMedUploading;
    setter(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("docCategory", docCategory);
      formData.append("applicantName", fullName);
      formData.append("applicantDob", dob);
      const { data } = await api.post("/documents/verify", formData);
      if (docCategory === "KYC_ID") {
        setKycDoc(data.document);
      } else {
        setMedDoc(data.document);
        setOptionalDocStatus("UPLOADED");
      }
    } catch (err) {
      alert(err.response?.data?.error || "Document upload failed");
    } finally {
      setter(false);
    }
  }

  async function handleCheckDisclosure() {
    setCheckingAI(true);
    setAiCheckResult(null);
    try {
      const { data } = await api.post("/ai/check-disclosure", { rawText });
      setAiCheckResult(data);
      setFollowUpAnswers((data.questions || []).map((q) => ({ question: q, answer: "" })));
      if (data.optionalDocHint && !medDoc) {
        setOptionalDocStatus("SEND_LATER");
      }
    } catch (err) {
      alert(err.response?.data?.error || "AI check failed");
    } finally {
      setCheckingAI(false);
    }
  }

  async function handleExplainTerm(customQuery) {
    const q = customQuery || termQuery;
    if (!q.trim()) return;
    setTermQuery(q);
    setTermLoading(true);
    try {
      const { data } = await api.post("/ai/explain-term", { query: q });
      setTermResponse(data);
    } catch {
      alert("Could not explain term");
    } finally {
      setTermLoading(false);
    }
  }

  async function handleSubmitApplication(e) {
    e.preventDefault();
    setSubmitting(true);
    setMessage("");
    try {
      await api.post("/applications", {
        applicant: { fullName, dob, city, coverageLakhs: Number(coverageLakhs), isSmoker },
        kycDocumentId: kycDoc?._id || null,
        medicalDocumentId: medDoc?._id || null,
        disclosure: {
          rawText,
          followUpQA: followUpAnswers.filter((qa) => qa.answer.trim()),
          optionalDocStatus
        }
      });
      setMessage("Application submitted! A human underwriter will review your case.");
      setRawText("");
      setAiCheckResult(null);
      setFollowUpAnswers([]);
      setKycDoc(null);
      setMedDoc(null);
      setOptionalDocStatus("NOT_NEEDED");
      await loadMyApps();
    } catch (err) {
      alert(err.response?.data?.error || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <form onSubmit={handleSubmitApplication} className="lg:col-span-2 space-y-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-4">
          <h1 className="text-xl font-bold">1. Basic Applicant Details</h1>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Full Name (as on ID)</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Date of Birth (Ages 18–65)</label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                required
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">City</label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Coverage Amount (₹ Lakhs, Max 50)</label>
              <input
                type="number"
                value={coverageLakhs}
                onChange={(e) => setCoverageLakhs(e.target.value)}
                required
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isSmoker} onChange={(e) => setIsSmoker(e.target.checked)} />
            I currently use tobacco / smoke
          </label>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-3">
          <h2 className="text-lg font-bold">2. Essential KYC Document Verification</h2>
          <p className="text-xs text-slate-500">
            Upload a synthetic ID (PDF, JPG, or PNG). Our backend runs real magic-byte, metadata tamper, OCR/PDF text,
            checksum, and Name/DOB cross-checks.
          </p>
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => handleFileUpload(e, "KYC_ID")}
            className="block text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-slate-900 file:text-white file:text-xs cursor-pointer"
          />
          {kycUploading && <p className="text-sm text-blue-600">Running real OCR & verification checks...</p>}

          {kycDoc && (
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold">File: {kycDoc.originalName}</span>
                <span
                  className={`px-2 py-0.5 rounded-full font-bold ${
                    kycDoc.verification.overallStatus === "VERIFIED"
                      ? "bg-emerald-100 text-emerald-800"
                      : kycDoc.verification.overallStatus === "NEEDS_REVIEW"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-rose-100 text-rose-800"
                  }`}
                >
                  {kycDoc.verification.overallStatus}
                </span>
              </div>
              <div>
                Name Match: <b>{kycDoc.verification.nameSimilarityScore}%</b> | DOB Match:{" "}
                <b>{kycDoc.verification.dobMatch ? "Yes" : "No"}</b> | ID Detected:{" "}
                <b>{kycDoc.verification.extractedFields?.detectedIdType}</b>
              </div>
              <div className="text-slate-600">
                External Registry: <i>{kycDoc.verification.externalRegistry?.note}</i>
              </div>
              {kycDoc.verification.warnings?.length > 0 && (
                <ul className="list-disc pl-4 text-amber-800">
                  {kycDoc.verification.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">3. Health Disclosure (Plain English)</h2>
            <span className="text-xs text-slate-500">Leave blank if none</span>
          </div>
          <textarea
            rows={3}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Describe any past or ongoing conditions in your own words (e.g., 'Had high sugar 2 years ago, take a tablet sometimes')"
            className="w-full border rounded-lg p-3 text-sm"
          />

          <button
            type="button"
            onClick={handleCheckDisclosure}
            disabled={checkingAI}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium cursor-pointer disabled:opacity-50"
          >
            {checkingAI ? "Checking with ClearStart AI..." : "Check My Application Before Submitting"}
          </button>

          {aiCheckResult && (
            <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 space-y-3">
              <div className="flex items-center justify-between text-xs text-emerald-900">
                <span className="font-semibold">{aiCheckResult.friendlyNote}</span>
                <span className="bg-white px-2 py-0.5 rounded border text-slate-600">
                  AI: {aiCheckResult.modelUsed}
                </span>
              </div>

              {followUpAnswers.map((item, idx) => (
                <div key={idx} className="space-y-1">
                  <label className="block text-sm font-medium text-slate-800">{item.question}</label>
                  <input
                    value={item.answer}
                    onChange={(e) => {
                      const next = [...followUpAnswers];
                      next[idx] = { ...next[idx], answer: e.target.value };
                      setFollowUpAnswers(next);
                    }}
                    className="w-full bg-white border rounded-lg px-3 py-1.5 text-sm"
                    placeholder="Type your answer..."
                  />
                </div>
              ))}

              {aiCheckResult.optionalDocHint && (
                <div className="p-3 bg-white rounded-lg border border-slate-200 space-y-2">
                  <div className="text-xs font-semibold text-slate-800">
                    Optional Document Hint (Rulebook Match — {aiCheckResult.optionalDocHint.condition}):
                  </div>
                  <p className="text-xs text-slate-600">
                    Have your <b>{aiCheckResult.optionalDocHint.suggestedDocument}</b> handy? Upload it now for faster
                    review, or keep <b>Send Later</b> so you are not blocked.
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => handleFileUpload(e, "MEDICAL_REPORT")}
                      className="text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setMedDoc(null);
                        setOptionalDocStatus("SEND_LATER");
                      }}
                      className={`text-xs px-3 py-1 rounded border cursor-pointer ${
                        optionalDocStatus === "SEND_LATER"
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      Send Later
                    </button>
                  </div>
                  {medUploading && <p className="text-xs text-blue-600">Verifying medical document...</p>}
                  {medDoc && (
                    <p className="text-xs text-emerald-700 font-medium">
                      Uploaded: {medDoc.originalName} (Patient Name Match: {medDoc.verification.nameSimilarityScore}%)
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {message && <div className="p-4 rounded-lg bg-emerald-100 text-emerald-900 text-sm font-medium">{message}</div>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-slate-900 hover:bg-slate-800 text-white py-3 rounded-xl font-semibold text-sm cursor-pointer disabled:opacity-50"
        >
          {submitting ? "Running Eligibility Rules & Submitting..." : "Submit Application for Human Review"}
        </button>
      </form>

      <div className="space-y-6">
        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-3">
          <h2 className="font-bold text-base">No-Jargon Insurance Helper</h2>
          <p className="text-xs text-slate-500">
            Grounded strictly in ClearStart's approved glossary. Never gives medical advice.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_TERMS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleExplainTerm(t)}
                className="text-xs bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-full cursor-pointer"
              >
                {t}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={termQuery}
              onChange={(e) => setTermQuery(e.target.value)}
              placeholder="Ask about any insurance term..."
              className="flex-1 border rounded-lg px-3 py-1.5 text-sm"
            />
            <button
              type="button"
              onClick={() => handleExplainTerm()}
              disabled={termLoading}
              className="bg-slate-900 text-white px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
            >
              {termLoading ? "..." : "Ask"}
            </button>
          </div>
          {termResponse && (
            <div
              className={`p-3 rounded-lg text-xs leading-relaxed ${
                termResponse.refused ? "bg-rose-50 border border-rose-200 text-rose-900" : "bg-slate-50 border"
              }`}
            >
              {termResponse.refused && <div className="font-bold mb-1">Safety Guardrail Triggered</div>}
              {termResponse.answer}
            </div>
          )}
        </div>

        <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-3">
          <h2 className="font-bold text-base">My Applications ({myApps.length})</h2>
          {myApps.length === 0 && <p className="text-xs text-slate-500">No applications submitted yet.</p>}
          {myApps.map((a) => (
            <div key={a._id} className="p-3 rounded-lg border border-slate-200 text-xs space-y-1">
              <div className="flex justify-between font-semibold">
                <span>₹{a.applicant.coverageLakhs}L Health Plan</span>
                <span className="text-slate-700">{a.status}</span>
              </div>
              <div className="text-slate-500">Submitted {new Date(a.createdAt).toLocaleString()}</div>
              {a.humanDecision?.action && (
                <div className="pt-1 text-emerald-800">
                  Reviewer ({a.humanDecision.reviewerName}): <b>{a.humanDecision.action}</b>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}