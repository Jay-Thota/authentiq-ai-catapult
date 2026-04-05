import type { IDKitResult } from "@worldcoin/idkit";
import { hashSignal } from "@worldcoin/idkit-core/hashing";

/**
 * Canonical 256-bit nullifier: lowercase `0x` + exactly 64 hex characters (32 bytes).
 */
export function normalizeNullifierToCanonicalHex(input: string): string {
  const s = input.trim().toLowerCase();
  const raw = s.startsWith("0x") ? s.slice(2) : s;
  if (!/^[0-9a-f]+$/.test(raw) || raw.length === 0) {
    throw new Error("Invalid nullifier hex");
  }
  if (raw.length > 64) {
    throw new Error("Invalid nullifier hex: longer than 32 bytes");
  }
  const body = raw.padStart(64, "0");
  return `0x${body}`;
}

/** Action string carried in uniqueness proofs; sessions may omit it. */
export function proofActionFromResult(result: IDKitResult): string | undefined {
  if (result.protocol_version === "3.0") {
    return result.action;
  }
  if (result.protocol_version === "4.0") {
    if ("session_id" in result) {
      return undefined;
    }
    return result.action;
  }
  return undefined;
}

/** All nullifiers from the proof, normalized for storage and replay checks. */
export function normalizedNullifiersFromResult(result: IDKitResult): string[] {
  const out: string[] = [];
  if (result.protocol_version === "3.0") {
    for (const r of result.responses) {
      out.push(normalizeNullifierToCanonicalHex(r.nullifier));
    }
    return out;
  }
  if (result.protocol_version === "4.0") {
    if ("session_id" in result) {
      for (const r of result.responses) {
        for (const sn of r.session_nullifier ?? []) {
          out.push(normalizeNullifierToCanonicalHex(sn));
        }
      }
      return out;
    }
    for (const r of result.responses) {
      out.push(normalizeNullifierToCanonicalHex(r.nullifier));
    }
  }
  return out;
}

function isZeroOrUnsetSignalHash(h: string | undefined): boolean {
  if (h == null || h === "") return true;
  const s = h.trim().toLowerCase();
  const hex = s.startsWith("0x") ? s.slice(2) : s;
  if (hex.length === 0) return true;
  return /^0+$/.test(hex);
}

/**
 * Enforce orbLegacy signal binding: proof must carry `hashSignal(userId)` when a non-zero signal_hash is present.
 * Call after JSON parse, before portal verify (cheap, rejects wrong userId early).
 */
export function assertSignalMatchesUser(result: IDKitResult, userId: string): void {
  const expected = hashSignal(userId).toLowerCase();

  const responses =
    result.protocol_version === "3.0"
      ? result.responses
      : result.protocol_version === "4.0" && !("session_id" in result)
        ? result.responses
        : [];

  for (const r of responses) {
    const sh = r.signal_hash;
    if (isZeroOrUnsetSignalHash(sh)) continue;
    if (sh!.toLowerCase() !== expected) {
      throw new Error("SIGNAL_MISMATCH");
    }
  }
}
