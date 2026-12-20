import { supabase } from './authService.js';

export async function fetchCloudProgress(userId) {
  if (!supabase || !userId) return null;
  try {
    const [stepsRes, certRes] = await Promise.all([
      supabase.from('step_progress').select('*').eq('user_id', userId),
      supabase.from('master_certificates').select('*').eq('user_id', userId).maybeSingle(),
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
          id: certRes.data.id,
          holderName: certRes.data.holder_name,
          overallScore: certRes.data.overall_score,
          stepsCompleted: certRes.data.steps_completed,
          sha256Hash: certRes.data.sha256_hash,
          issuedAt: certRes.data.issued_at,
          revoked: Boolean(certRes.data.revoked),
          verificationSource: 'cloud',
        }
      : null;

    return { steps, certificate, syncedAt: new Date().toISOString() };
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
      slides_visited: rec.slidesVisited || [],
      slides_done: Boolean(rec.slidesDone),
      best_quiz_score: Math.round(rec.bestQuizScore || 0),
      quiz_attempts: Number(rec.quizAttempts) || 0,
      challenge_passed: Boolean(rec.challengePassed),
      challenge_score: Math.round(rec.challengeScore || 0),
      completed_at: rec.completedAt || null,
    },
    { onConflict: 'user_id,step_number' },
  );
}

export async function persistMasterCertificate(userId, cert) {
  if (!supabase || !userId) return { data: null, error: new Error('Supabase not connected.') };
  return supabase
    .from('master_certificates')
    .insert({
      id: cert.id,
      user_id: userId,
      holder_name: cert.holderName,
      overall_score: cert.overallScore,
      steps_completed: cert.stepsCompleted,
      sha256_hash: cert.sha256Hash,
      issued_at: cert.issuedAt,
    })
    .select()
    .single();
}

export async function lookupCloudCertificate(certId) {
  if (!supabase) return { status: 'offline', certificate: null };
  const normalized = String(certId || '').trim().toUpperCase();
  const { data, error } = await supabase
    .from('certificate_verifications')
    .select('cert_id, holder_name, overall_score, steps_completed, sha256_hash, issued_at, revoked')
    .eq('cert_id', normalized)
    .maybeSingle();

  if (error) return { status: 'error', id: normalized, error: error.message, certificate: null };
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
