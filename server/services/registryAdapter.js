/**
 * External Government Registry Adapter (CKYC / DigiLocker Sandbox Stub).
 * Clearly isolated and labeled as SIMULATED because live government KYC APIs
 * require licensed insurer credentials and real citizen PII, which is out of scope.
 */
export async function verifyWithExternalRegistry({
  idType,
  idNumber,
  checksumValid,
}) {
  if (!idNumber) {
    return {
      simulated: true,
      status: "MANUAL_CHECK_REQUIRED",
      note: "No standard PAN or 12-digit ID pattern detected in document; human inspection required.",
    };
  }
  if (!checksumValid) {
    return {
      simulated: true,
      status: "FORMAT_CHECK_FAILED",
      note: `Detected ${idType} failed deterministic format/checksum validation before external lookup.`,
    };
  }
  return {
    simulated: true,
    status: "SIMULATED_SANDBOX_PASS",
    note: `Sandbox mode: ${idType} (${maskId(idNumber)}) passed format checks. Live CKYC/DigiLocker API is simulated.`,
  };
}

function maskId(val) {
  if (val.length <= 4) return "****";
  return "*".repeat(val.length - 4) + val.slice(-4);
}
