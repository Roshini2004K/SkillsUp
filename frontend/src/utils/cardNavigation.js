/**
 * Navigates to a target route when a card container is clicked,
 * ignoring clicks on nested interactive controls or active text selections.
 */
export function navigateFromCardClick(event, navigate, to) {
  if (!to || typeof navigate !== 'function') return;
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (event.target?.closest?.('a, button, input, select, textarea, [role="button"]')) return;
  const selection = typeof window !== 'undefined' ? window.getSelection?.()?.toString() : '';
  if (selection) return;
  navigate(to);
}
