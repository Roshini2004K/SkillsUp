import { apiClient, normalizeApiError } from './client';

/**
 * Submits a programme/advisor enquiry to POST /api/leads.php and persists in MySQL.
 * Never falls back to fake local success when the PHP backend or MySQL is unavailable.
 */
export async function submitLead(payload, { forceError = false } = {}) {
  if (forceError) {
    throw new Error('Forced error requested.');
  }

  try {
    const res = await apiClient.post('/leads.php', payload);
    const lead = res?.data?.lead || {};
    return {
      ok: true,
      mode: 'mysql-api',
      persisted: true,
      referenceId: lead.referenceId || '',
      savedAt: lead.savedAt || new Date().toISOString(),
      message: res?.message || 'Enquiry saved successfully.',
      data: lead,
    };
  } catch (err) {
    throw normalizeApiError(
      err,
      'Unable to submit your enquiry right now. Please ensure the PHP backend and MySQL database are running.'
    );
  }
}

/**
 * Submits a contact form enquiry to POST /api/contact.php and persists in MySQL.
 */
export async function submitContact(payload) {
  try {
    const res = await apiClient.post('/contact.php', payload);
    const contactMessage = res?.data?.contactMessage || {};
    return {
      ok: true,
      mode: 'mysql-api',
      persisted: true,
      referenceId: contactMessage.referenceId || '',
      savedAt: contactMessage.savedAt || new Date().toISOString(),
      message: res?.message || 'Message submitted successfully.',
      data: contactMessage,
    };
  } catch (err) {
    throw normalizeApiError(
      err,
      'Unable to submit your contact message right now. Please ensure the PHP backend and MySQL database are running.'
    );
  }
}
