import React, { useEffect, useState } from "react";
import { api } from "../api";

const TIER_STYLES = {
  RED: "bg-rose-100 text-rose-800 border-rose-300",
  YELLOW: "bg-amber-100 text-amber-800 border-amber-300",
  GREEN: "bg-emerald-100 text-emerald-800 border-emerald-300"
};

export default function ReviewerDashboard() {
  const [apps, setApps] = useState([]);
  const [selected, setSelected] = useState(null);
  const [notes, setNotes] = useState("");
  const [emailText, setEmailText] = useState("");
  const [previewUrl, setPreviewUrl] = useState(null);
  const [previewMime, setPreviewMime] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadQueue() {
    const { data } = await api.get("/applications");
    const list = data.applications || [];
    setApps(list);
    if (list.length > 0 && !selected) {
      selectCase(list[0]);
    } else if (selected) {
      const updated = list.find((x) => x._id === selected._id);
      if (updated) setSelected(updated);
    }
  }

  useEffect(() => {
    loadQueue();
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, []);

  function selectCase(app) {
    setSelected(app);
    setNotes(app.humanDecision?.finalNotes || "");
    setEmailText(app.humanDecision?.emailSentText || app.aiAssessment?.draftEmail || "");
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  }

  async function openDocumentPreview(doc) {
    if (!doc) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const { data } = await api.get(`/documents/${doc._id}/file`, { responseType: "blob" });
    setPreviewMime(doc.mimeType);
    setPreviewUrl(URL.createObjectURL(data));
  }

  async function submitDecision(action) {
    if (!selected) return;
    setSaving(true);
    try {
      await api.post(`/applications/${selected._id}/decision`, {
        action,
        finalNotes: notes,
        emailSentText: emailText
      });
      await loadQueue();
    } catch (err) {
      alert(err.response?.data?.error || "Failed to save decision");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 space-y-3">
        <div className="flex items-center justify-between">
          <h1 className="font-bold text-base">Underwriter Queue ({apps.length})</h1>
          <button onClick={loadQueue} className="text-xs text-blue-700 hover:underline cursor-pointer">
            Refresh
          </button>
        </div>
        <div className="space-y-2">
          {apps.map((a) => {
            const tier = a.aiAssessment?.recommendedTier || "YELLOW";
            return (
              <button
                key={a._id}
                onClick={() => selectCase(a)}
                className={`w-full text-left p-3 rounded-lg border transition cursor-pointer ${
                  selected?._id === a._id ? "border-slate-900 bg-slate-50" : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-sm">{a.applicant.fullName}</span>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${TIER_STYLES[tier]}`}>
                    {tier}
                  </span>
                </div>
                <div className="text-xs text-slate-600">
                  Age {a.applicant.age} • ₹{a.applicant.coverageLakhs}L • {a.status}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-2 space-y-5">
        {!selected ? (
          <div className="bg-white p-8 rounded-xl border text-center text-slate-500 text-sm">
            Select an application from the queue.
          </div>
        ) : (
          <>
            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                <div>
                  <h2 className="text-lg font-bold">{selected.applicant.fullName}</h2>
                  <p className="text-xs text-slate-500">
                    DOB: {selected.applicant.dob} (Age {selected.applicant.age}) • {selected.applicant.city} • Cover: ₹
                    {selected.applicant.coverageLakhs}L • Smoker: {selected.applicant.isSmoker ? "Yes" : "No"}
                  </p>
                </div>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-900 text-white">
                  Status: {selected.status}
                </span>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wide text-slate-600">
                    1. Deterministic Rule Engine (100% Code)
                  </div>
                  <div className="text-xs">
                    Eligible Online: <b>{selected.deterministicChecks.eligible ? "Yes" : "No"}</b>
                  </div>
                  <div className="text-xs">
                    Prompt Injection Check:{" "}
                    <b className={selected.deterministicChecks.injectionWarning ? "text-rose-700" : "text-emerald-700"}>
                      {selected.deterministicChecks.injectionWarning ? "FLAGGED" : "Clean"}
                    </b>
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {selected.deterministicChecks.flags?.map((f, i) => (
                      <span key={i} className="text-[11px] bg-amber-100 text-amber-900 px-2 py-0.5 rounded">
                        {f}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-blue-50 border border-blue-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wide text-blue-900">
                      2. AI Suggestion (Human Must Verify)
                    </span>
                    <span className="text-[10px] bg-white px-1.5 py-0.5 rounded border text-slate-600">
                      {selected.aiAssessment.modelUsed}
                    </span>
                  </div>
                  {selected.aiAssessment.overriddenByRules && (
                    <div className="text-[11px] font-bold text-rose-700">
                      Tier escalated by deterministic safety rules.
                    </div>
                  )}
                  <ul className="list-disc pl-4 text-xs text-slate-800 space-y-1">
                    {selected.aiAssessment.summaryBullets?.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                  {selected.aiAssessment.exactQuotes?.length > 0 && (
                    <div className="pt-1 text-xs">
                      <span className="font-semibold text-blue-900">Exact Customer Quote:</span>
                      {selected.aiAssessment.exactQuotes.map((q, i) => (
                        <blockquote key={i} className="mt-1 italic bg-white p-2 rounded border-l-2 border-blue-500">
                          “{q}”
                        </blockquote>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {(selected.kycDocumentId || selected.medicalDocumentIds?.length > 0) && (
                <div className="p-4 rounded-lg border border-slate-200 space-y-3">
                  <div className="text-xs font-bold uppercase text-slate-600">Uploaded Documents & Verification</div>
                  <div className="flex flex-wrap gap-2">
                    {selected.kycDocumentId && (
                      <button
                        onClick={() => openDocumentPreview(selected.kycDocumentId)}
                        className="text-xs bg-slate-900 text-white px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Preview KYC: {selected.kycDocumentId.originalName} ({selected.kycDocumentId.verification?.overallStatus})
                      </button>
                    )}
                    {selected.medicalDocumentIds?.map((m) => (
                      <button
                        key={m._id}
                        onClick={() => openDocumentPreview(m)}
                        className="text-xs bg-emerald-700 text-white px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Preview Medical: {m.originalName}
                      </button>
                    ))}
                  </div>
                  {previewUrl && (
                    <div className="border rounded-lg overflow-hidden bg-slate-100 h-72">
                      {previewMime === "application/pdf" ? (
                        <iframe src={previewUrl} title="Document Preview" className="w-full h-full" />
                      ) : (
                        <img src={previewUrl} alt="Uploaded document" className="w-full h-full object-contain" />
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-3 pt-2 border-t">
                <div className="text-xs font-bold uppercase text-slate-600">3. Human Underwriter Decision</div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Editable Customer Email Draft (Simulated Send — Review Before Sending)
                  </label>
                  <textarea
                    rows={3}
                    value={emailText}
                    onChange={(e) => setEmailText(e.target.value)}
                    className="w-full border rounded-lg p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Internal Reviewer Notes</label>
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Reason for approval, document request, or escalation..."
                    className="w-full border rounded-lg px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    disabled={saving}
                    onClick={() => submitDecision("APPROVED")}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Approve Policy
                  </button>
                  <button
                    disabled={saving}
                    onClick={() => submitDecision("INFO_REQUESTED")}
                    className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Request Document / Info
                  </button>
                  <button
                    disabled={saving}
                    onClick={() => submitDecision("ESCALATED")}
                    className="bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Escalate to Senior Team
                  </button>
                </div>
              </div>

              {selected.auditLogs?.length > 0 && (
                <div className="pt-3 border-t">
                  <div className="text-xs font-bold uppercase text-slate-600 mb-2">Audit Trail</div>
                  <div className="space-y-1">
                    {selected.auditLogs.map((l) => (
                      <div key={l._id} className="text-[11px] text-slate-600 flex justify-between">
                        <span>
                          <b>{l.action}</b> by {l.actorName} ({l.actorRole}) — {l.details}
                        </span>
                        <span>{new Date(l.createdAt).toLocaleTimeString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}