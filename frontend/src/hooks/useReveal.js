import { useEffect, useRef, useState } from 'react';

/**
 * Provides a non-blocking ref + visibility flag (defaults to true so content is never hidden
 * if JS or IntersectionObserver does not trigger).
 */
export function useReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    setVisible(true);
  }, []);

  return [ref, visible];
}
