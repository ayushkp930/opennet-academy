import { sha256Hex } from './crypto.js';
import { isSupabaseConfigured } from '../lib/auth.js';
import { lookupCloudCertificate } from '../services/syncService.js';
import { sanitizeLearnerName } from './sanitize.js';

export function generateMasterCertId() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 6; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  let code = '';
  for (let i = 0; i < 6; i += 1) code += alphabet[bytes[i] % alphabet.length];
  return `ONA-MASTER-${code}`;
}

export function buildVerifyUrl(certId) {
  return `${window.location.origin}${window.location.pathname}#/verify/${encodeURIComponent(certId)}`;
}

export async function createMasterCertificateRecord({
  holderName,
  overallScore,
  stepsCompleted,
  verificationSource = 'local',
}) {
  const id = generateMasterCertId();
  const issuedAt = new Date().toISOString();
  const cleanName = sanitizeLearnerName(holderName);
  if (cleanName.length < 2) {
    throw new Error('Enter your full name (at least 2 valid characters) before generating a certificate.');
  }
  const canonical = JSON.stringify({
    id,
    holderName: cleanName,
    overallScore: Math.round(overallScore),
    stepsCompleted,
    issuedAt,
    issuer: 'OpenNet Academy',
  });
  const sha256Hash = await sha256Hex(canonical);
  return {
    id,
    holderName: cleanName,
    overallScore: Math.round(overallScore),
    stepsCompleted,
    issuedAt,
    sha256Hash,
    issuer: 'OpenNet Academy',
    verificationSource,
  };
}

export async function verifyMasterCertificate(rawId, localCertificate = null) {
  const normalized = String(rawId || '').trim().toUpperCase();
  if (!normalized) return { status: 'empty', certificate: null };

  if (isSupabaseConfigured()) {
    const cloud = await lookupCloudCertificate(normalized);
    if (cloud.status === 'valid' || cloud.status === 'revoked' || cloud.status === 'error') return cloud;
    if (localCertificate && String(localCertificate.id).toUpperCase() === normalized) {
      return {
        status: localCertificate.verificationSource === 'cloud' ? 'valid' : 'local_only',
        id: normalized,
        certificate: localCertificate,
      };
    }
    return { status: 'not_found', id: normalized, certificate: null };
  }

  if (localCertificate && String(localCertificate.id).toUpperCase() === normalized) {
    return {
      status: 'local_only',
      id: normalized,
      certificate: { ...localCertificate, verificationSource: 'local' },
    };
  }
  return { status: 'not_found', id: normalized, certificate: null };
}
