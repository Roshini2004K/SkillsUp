/**
 * Opens a printable official HTML receipt retrieved from an authenticated backend receipt endpoint.
 * Supports browser Print-to-PDF while preserving server-rendered receipt details.
 */
export async function openPrintableReceiptByFetcher(fetchHtmlFn, receiptId, onError) {
  const popup = window.open('', '_blank', 'noopener');
  try {
    const html = await fetchHtmlFn(receiptId);
    if (!popup) {
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      window.location.assign(url);
      return;
    }
    popup.document.open();
    popup.document.write(html);
    popup.document.close();
    popup.focus();
  } catch (err) {
    if (popup) popup.close();
    if (onError) {
      onError(err?.message || 'Unable to load printable official receipt.');
    }
  }
}
