// import fs from "node:fs/promises";
// import { fileTypeFromBuffer } from "file-type";
// import sharp from "sharp";
// import { PDFParse } from "pdf-parse";
// import Tesseract from "tesseract.js";
// import { verifyWithExternalRegistry } from "./registryAdapter.js";

// const TAMPER_EDITORS = [
//   "photoshop",
//   "canva",
//   "gimp",
//   "illustrator",
//   "ilovepdf",
//   "sejda",
//   "smallpdf",
// ];

// // Verhoeff checksum tables (used by real 12-digit Aadhaar-format IDs)
// const D_TABLE = [
//   [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
//   [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
//   [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
//   [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
//   [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
//   [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
//   [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
//   [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
//   [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
//   [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
// ];
// const P_TABLE = [
//   [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
//   [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
//   [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
//   [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
//   [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
//   [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
//   [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
//   [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
// ];

// export function validateVerhoeff(numStr) {
//   const clean = String(numStr).replace(/\s+/g, "");
//   if (!/^\d{12}$/.test(clean)) return false;
//   let c = 0;
//   const digits = clean.split("").reverse().map(Number);
//   for (let i = 0; i < digits.length; i++) {
//     c = D_TABLE[c][P_TABLE[i % 8][digits[i]]];
//   }
//   return c === 0;
// }

// export function validatePan(panStr, applicantName = "") {
//   const clean = String(panStr).trim().toUpperCase();
//   if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(clean)) {
//     return { valid: false, reason: "Invalid PAN pattern" };
//   }
//   if (clean[3] !== "P") {
//     return {
//       valid: false,
//       reason: "4th character must be 'P' for an individual policy",
//     };
//   }
//   const surname = applicantName.trim().split(/\s+/).pop()?.toUpperCase() || "";
//   if (surname && clean[4] !== surname[0]) {
//     return {
//       valid: false,
//       reason: `5th character (${clean[4]}) does not match surname initial (${surname[0]})`,
//     };
//   }
//   return { valid: true, reason: "Valid individual PAN structure" };
// }

// export function computeNameSimilarity(applicantName, fullText) {
//   const tokens = applicantName
//     .toLowerCase()
//     .replace(/[^a-z\s]/g, "")
//     .split(/\s+/)
//     .filter((t) => t.length >= 2);
//   if (tokens.length === 0 || !fullText) return 0;

//   const docWords = fullText
//     .toLowerCase()
//     .replace(/[^a-z\s]/g, " ")
//     .split(/\s+/)
//     .filter(Boolean);

//   let matchedScore = 0;
//   for (const token of tokens) {
//     let best = 0;
//     for (const w of docWords) {
//       const sim = 1 - levenshtein(token, w) / Math.max(token.length, w.length);
//       if (sim > best) best = sim;
//       if (best === 1) break;
//     }
//     matchedScore += best;
//   }
//   return Math.round((matchedScore / tokens.length) * 100);
// }

// function levenshtein(a, b) {
//   const m = a.length;
//   const n = b.length;
//   const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
//   for (let i = 0; i <= m; i++) dp[i][0] = i;
//   for (let j = 0; j <= n; j++) dp[0][j] = j;
//   for (let i = 1; i <= m; i++) {
//     for (let j = 1; j <= n; j++) {
//       const cost = a[i - 1] === b[j - 1] ? 0 : 1;
//       dp[i][j] = Math.min(
//         dp[i - 1][j] + 1,
//         dp[i][j - 1] + 1,
//         dp[i - 1][j - 1] + cost,
//       );
//     }
//   }
//   return dp[m][n];
// }

// function extractDobMatch(applicantDob, text) {
//   if (!applicantDob || !text) return { detectedDob: null, dobMatch: false };
//   const [yyyy, mm, dd] = applicantDob.split("-");
//   const variants = [
//     `${dd}/${mm}/${yyyy}`,
//     `${dd}-${mm}-${yyyy}`,
//     `${yyyy}-${mm}-${dd}`,
//     `${dd}.${mm}.${yyyy}`,
//   ];
//   for (const v of variants) {
//     if (text.includes(v)) return { detectedDob: v, dobMatch: true };
//   }
//   const anyDate = text.match(
//     /\b(\d{2}[\/.-]\d{2}[\/.-]\d{4}|\d{4}-\d{2}-\d{2})\b/,
//   );
//   return { detectedDob: anyDate ? anyDate[1] : null, dobMatch: false };
// }

// export async function verifyDocument({
//   filePath,
//   docCategory,
//   applicantName = "",
//   applicantDob = "",
// }) {
//   const warnings = [];
//   const buffer = await fs.readFile(filePath);

//   // 1. Real Magic-Byte Check
//   const detected = await fileTypeFromBuffer(buffer);
//   const allowedMimes = new Set(["application/pdf", "image/jpeg", "image/png"]);
//   const magicBytesOk = Boolean(detected && allowedMimes.has(detected.mime));
//   const detectedMime = detected?.mime || "unknown";
//   if (!magicBytesOk) {
//     warnings.push(
//       `File binary header (${detectedMime}) is not a valid PDF, JPEG, or PNG.`,
//     );
//   }

//   // 2. Quality Check, Metadata Check & Real Text Extraction
//   let qualityOk = true;
//   let qualityNote = "Passed basic file readability checks";
//   let metadataTamperWarning = false;
//   let detectedCreator = "Not reported";
//   let rawText = "";
//   let extractionMethod = "none";

//   if (detectedMime === "application/pdf") {
//     extractionMethod = "pdf-parse";
//     const parser = new PDFParse({ data: buffer });
//     try {
//       const [textResult, infoResult] = await Promise.all([
//         parser.getText(),
//         parser.getInfo(),
//       ]);
//       rawText = (textResult?.text || "").trim();
//       const creator = infoResult?.info?.Creator || "";
//       const producer = infoResult?.info?.Producer || "";
//       detectedCreator =
//         [creator, producer].filter(Boolean).join(" / ") || "Not reported";
//       const lowerMeta = detectedCreator.toLowerCase();
//       if (TAMPER_EDITORS.some((ed) => lowerMeta.includes(ed))) {
//         metadataTamperWarning = true;
//         warnings.push(
//           `PDF metadata shows image/design editor (${detectedCreator}); verify authenticity.`,
//         );
//       }
//       if (rawText.length < 15) {
//         qualityOk = false;
//         qualityNote =
//           "PDF contains almost no selectable text (likely a low-res scan); manual review needed.";
//         warnings.push(qualityNote);
//       }
//     } finally {
//       await parser.destroy();
//     }
//   } else if (detectedMime === "image/jpeg" || detectedMime === "image/png") {
//     extractionMethod = "tesseract-ocr";
//     const meta = await sharp(buffer).metadata();
//     if ((meta.width || 0) < 400 || (meta.height || 0) < 250) {
//       qualityOk = false;
//       qualityNote = `Low image resolution (${meta.width}x${meta.height}px); upload a clearer copy.`;
//       warnings.push(qualityNote);
//     } else {
//       qualityNote = `Image resolution OK (${meta.width}x${meta.height}px)`;
//     }
//     const ocrResult = await Tesseract.recognize(buffer, "eng");
//     rawText = (ocrResult?.data?.text || "").trim();
//   }

//   // 3. Extract ID patterns & run algorithmic checksum validation
//   const panMatch = rawText.toUpperCase().match(/\b[A-Z]{5}[0-9]{4}[A-Z]\b/);
//   const aadhaarMatch = rawText.match(/\b\d{4}\s?\d{4}\s?\d{4}\b/);

//   let detectedIdType = "UNKNOWN";
//   let detectedIdNumber = null;
//   let checksumValid = false;

//   if (panMatch) {
//     detectedIdType = "PAN";
//     detectedIdNumber = panMatch[0];
//     const panCheck = validatePan(detectedIdNumber, applicantName);
//     checksumValid = panCheck.valid;
//     if (!panCheck.valid)
//       warnings.push(`PAN validation warning: ${panCheck.reason}`);
//   } else if (aadhaarMatch) {
//     detectedIdType = "12_DIGIT_ID";
//     detectedIdNumber = aadhaarMatch[0].replace(/\s+/g, "");
//     checksumValid = validateVerhoeff(detectedIdNumber);
//     if (!checksumValid)
//       warnings.push("12-digit ID failed Verhoeff mathematical checksum.");
//   } else if (docCategory === "KYC_ID") {
//     warnings.push(
//       "Could not detect a standard PAN or 12-digit ID number in document text.",
//     );
//   }

//   // 4. Cross-check Name & DOB against Application Form
//   const nameSimilarityScore = computeNameSimilarity(applicantName, rawText);
//   if (applicantName && nameSimilarityScore < 60) {
//     warnings.push(
//       `Low name match (${nameSimilarityScore}%) between form and uploaded document.`,
//     );
//   } else if (applicantName && nameSimilarityScore < 85) {
//     warnings.push(
//       `Partial name match (${nameSimilarityScore}%); confirm spelling manually.`,
//     );
//   }

//   const { detectedDob, dobMatch } = extractDobMatch(applicantDob, rawText);
//   if (docCategory === "KYC_ID" && applicantDob && !dobMatch) {
//     warnings.push(
//       "Date of birth on form did not exactly match text found in ID.",
//     );
//   }

//   // 5. Simulated External Registry Adapter
//   const externalRegistry =
//     docCategory === "KYC_ID"
//       ? await verifyWithExternalRegistry({
//           idType: detectedIdType,
//           idNumber: detectedIdNumber,
//           checksumValid,
//         })
//       : {
//           simulated: true,
//           status: "NOT_APPLICABLE",
//           note: "Medical reports are verified by underwriters, not KYC registries.",
//         };

//   // Determine overall deterministic status
//   let overallStatus = "VERIFIED";
//   if (
//     !magicBytesOk ||
//     metadataTamperWarning ||
//     (applicantName && nameSimilarityScore < 60)
//   ) {
//     overallStatus = "FLAGGED";
//   } else if (warnings.length > 0) {
//     overallStatus = "NEEDS_REVIEW";
//   }

//   return {
//     overallStatus,
//     magicBytesOk,
//     detectedMime,
//     qualityOk,
//     qualityNote,
//     metadataTamperWarning,
//     detectedCreator,
//     extractionMethod,
//     extractedTextSnippet: rawText.slice(0, 600),
//     extractedFields: {
//       detectedIdType,
//       detectedIdNumber,
//       detectedDob,
//       detectedNameLine:
//         rawText
//           .split("\n")
//           .find((l) => l.trim().length > 3)
//           ?.slice(0, 80) || "",
//       expiryValid: true,
//     },
//     checksumValid,
//     nameSimilarityScore,
//     dobMatch,
//     externalRegistry,
//     warnings,
//   };
// }
