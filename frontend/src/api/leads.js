// Stub API client for advisor, enquiry, and callback lead submissions.
// Replace the body of submitLead() with a real fetch() POST to your backend.

export async function submitLead(payload, { forceError = false } = {}) {
  const endpoint = '/api/leads';

  if (!payload || !payload.fullName || !payload.email || !payload.phone) {
    throw new Error('Missing required applicant details.');
  }

  // Simulated network latency so loading & disabled states work realistically
  await new Promise((resolve) => setTimeout(resolve, 350));

  if (forceError || payload.email.toLowerCase() === 'fail@test.invalid') {
    throw new Error('Network error while sending your request. Please retry.');
  }

  return {
    ok: true,
    status: 201,
    endpoint,
    referenceId: `LS-${String(Date.now()).slice(-6)}`,
    submittedAt: new Date().toISOString(),
    data: { ...payload },
  };
}
