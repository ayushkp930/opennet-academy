import { supabase } from '../lib/auth.js';
import { sanitizeLearnerName, sanitizeTextInput } from '../utils/sanitize.js';

/**
 * Safely merges local Guest progress into an authenticated user's cloud progress
 * without duplicating slides or overwriting higher scores.
 */
export function mergeGuestAndCloudSteps(localSteps = {}, cloudSteps = {}) {
  const merged = {};
  const toPush = [];
  const allKeys = new Set([
    ...Object.keys(localSteps || {}),
    ...Object.keys(cloudSteps || {}),
  ]);

  for (const key of allKeys) {
    const n = Number(key);
    if (!Number.isInteger(n) || n < 1 || n > 30) continue;
    const loc = localSteps?.[n];
    const cld = cloudSteps?.[n];
    if (cld && !loc) {
      merged[n] = cld;
      continue;
    }
    if (loc && !cld) {
      merged[n] = loc;
      toPush.push(n);
      continue;
    }

    const slidesVisited = Array.from(
      new Set([...(cld.slidesVisited || []), ...(loc.slidesVisited || [])]),
    );
    const slidesDone = Boolean(cld.slidesDone || loc.slidesDone);
    const bestQuizScore = Math.max(Number(cld.bestQuizScore) || 0, Number(loc.bestQuizScore) || 0);
    const quizAttempts = Math.max(Number(cld.quizAttempts) || 0, Number(loc.quizAttempts) || 0);
    const challengePassed = Boolean(cld.challengePassed || loc.challengePassed);
    const challengeScore = Math.max(Number(cld.challengeScore) || 0, Number(loc.challengeScore) || 0);
    const recoveryVerified = Boolean(cld.recoveryVerified || loc.recoveryVerified);
    const completedAt =
      cld.completedAt && loc.completedAt
        ? (cld.completedAt < loc.completedAt ? cld.completedAt : loc.completedAt)
        : cld.completedAt || loc.completedAt || null;

    merged[n] = {
      ...cld,
      ...loc,
      slidesVisited,
      slidesDone,
      bestQuizScore,
      quizAttempts,
      challengePassed,
      challengeScore,
      recoveryVerified,
      completedAt,
    };

    const improved =
      slidesVisited.length > (cld.slidesVisited?.length || 0) ||
      (slidesDone && !cld.slidesDone) ||
      bestQuizScore > (Number(cld.bestQuizScore) || 0) ||
      quizAttempts > (Number(cld.quizAttempts) || 0) ||
      (challengePassed && !cld.challengePassed) ||
      challengeScore > (Number(cld.challengeScore) || 0);

    if (improved) toPush.push(n);
  }

  return { merged, toPush };
}

export async function fetchCloudProgress(userId) {
  if (!supabase || !userId) return null;
  try {
    const [stepsRes, certRes, profileRes] = await Promise.all([
      supabase.from('step_progress').select('*').eq('user_id', userId),
      supabase.from('master_certificates').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('profiles').select('display_name').eq('id', userId).maybeSingle(),
    ]);

    const steps = {};
    for (const row of stepsRes.data || []) {
      steps[row.step_number] = {
        slidesVisited: Array.isArray(row.slides_visited) ? row.slides_visited : [],
        slidesDone: Boolean(row.slides_done),
        bestQuizScore: Number(row.best_quiz_score) || 0,
        quizAttempts: Number(row.quiz_attempts) || 0,
        challengePassed: Boolean(row.challenge_passed),
        challengeScore: Number(row.challenge_score) || 0,
        completedAt: row.completed_at || null,
      };
    }

    const certificate = certRes.data
      ? {
          id: certRes.data.id || certRes.data.cert_id,
          holderName: certRes.data.holder_name,
          overallScore: certRes.data.overall_score,
          stepsCompleted: certRes.data.steps_completed,
          sha256Hash: certRes.data.sha256_hash,
          issuedAt: certRes.data.issued_at,
          revoked: Boolean(certRes.data.revoked),
          verificationSource: 'cloud',
        }
      : null;

    const displayName = sanitizeLearnerName(profileRes.data?.display_name || '');
    return { steps, certificate, displayName, syncedAt: new Date().toISOString() };
  } catch {
    return null;
  }
}

export async function pushStepProgress(userId, stepNumber, rec) {
  if (!supabase || !userId) return { error: null };
  return supabase.from('step_progress').upsert(
    {
      user_id: userId,
      step_number: Number(stepNumber),
      slides_visited: Array.isArray(rec.slidesVisited) ? rec.slidesVisited.slice(0, 30) : [],
      slides_done: Boolean(rec.slidesDone),
      best_quiz_score: Math.max(0, Math.min(100, Math.round(rec.bestQuizScore || 0))),
      quiz_attempts: Math.max(0, Number(rec.quizAttempts) || 0),
      challenge_passed: Boolean(rec.challengePassed),
      challenge_score: Math.max(0, Math.min(100, Math.round(rec.challengeScore || 0))),
      completed_at: rec.completedAt || null,
    },
    { onConflict: 'user_id,step_number' },
  );
}

/**
 * Prefers server-validated SECURITY DEFINER RPC (`issue_master_certificate`) from security_rls.sql.
 * Falls back cleanly to `master_certificates` table if older schema is deployed.
 */
export async function persistMasterCertificate(userId, cert) {
  if (!supabase || !userId) return { data: null, error: new Error('Supabase not connected.') };
  const cleanName = sanitizeLearnerName(cert.holderName);

  const rpcRes = await supabase.rpc('issue_master_certificate', {
    p_holder_name: cleanName,
    p_cert_id: cert.id,
    p_sha256: cert.sha256Hash,
  });

  if (!rpcRes.error && Array.isArray(rpcRes.data) && rpcRes.data[0]) {
    const row = rpcRes.data[0];
    return {
      data: {
        id: row.cert_id,
        holder_name: row.holder_name,
        overall_score: row.overall_score,
        steps_completed: row.steps_completed,
        sha256_hash: row.sha256_hash,
        issued_at: row.issued_at,
      },
      error: null,
    };
  }

  return supabase
    .from('master_certificates')
    .insert({
      id: cert.id,
      user_id: userId,
      holder_name: cleanName,
      overall_score: cert.overallScore,
      steps_completed: cert.stepsCompleted,
      sha256_hash: cert.sha256Hash,
      issued_at: cert.issuedAt,
    })
    .select()
    .single();
}

/**
 * Prefers exact-ID RPC `verify_certificate_by_id` (zero enumeration / zero PII exposure).
 * Falls back cleanly to `certificate_verifications` if older schema is deployed.
 */
export async function lookupCloudCertificate(certId) {
  if (!supabase) return { status: 'offline', certificate: null };
  const normalized = sanitizeTextInput(certId, 32).toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!normalized) return { status: 'not_found', id: '', certificate: null };

  const rpcRes = await supabase.rpc('verify_certificate_by_id', { p_cert_id: normalized });
  let data = null;
  if (!rpcRes.error && Array.isArray(rpcRes.data)) {
    data = rpcRes.data[0] || null;
  } else {
    const { data: row, error } = await supabase
      .from('certificate_verifications')
      .select('cert_id, holder_name, overall_score, steps_completed, sha256_hash, issued_at, revoked')
      .eq('cert_id', normalized)
      .maybeSingle();
    if (error) return { status: 'error', id: normalized, error: error.message, certificate: null };
    data = row;
  }

  if (!data) return { status: 'not_found', id: normalized, certificate: null };
  if (data.revoked) return { status: 'revoked', id: normalized, certificate: null };

  return {
    status: 'valid',
    id: normalized,
    certificate: {
      id: data.cert_id,
      holderName: data.holder_name,
      overallScore: data.overall_score,
      stepsCompleted: data.steps_completed,
      sha256Hash: data.sha256_hash,
      issuedAt: data.issued_at,
      verificationSource: 'cloud',
    },
  };
}
