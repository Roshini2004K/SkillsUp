import { useCallback, useEffect, useState } from 'react';

const WISHLIST_KEY = 'skillspath_wishlist_v1';
const COMPARE_KEY = 'skillspath_compare_v1';
const SYNC_EVENT = 'skillspath:course-actions-sync';
export const MAX_COMPARE_COURSES = 3;

function readIdList(key) {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((id) => Number(id)).filter((id) => Number.isFinite(id) && id >= 0)
      : [];
  } catch {
    return [];
  }
}

function writeIdList(key, ids) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: { key } }));
  } catch {
    // Ignore storage quota or private-mode restrictions gracefully
  }
}

/**
 * Shared localStorage-backed state for course wishlist and comparison (up to 3 courses).
 */
export function useCourseActions() {
  const [wishlistIds, setWishlistIds] = useState(() => readIdList(WISHLIST_KEY));
  const [compareIds, setCompareIds] = useState(() =>
    readIdList(COMPARE_KEY).slice(0, MAX_COMPARE_COURSES)
  );
  const [compareNotice, setCompareNotice] = useState('');

  useEffect(() => {
    const syncFromStorage = () => {
      setWishlistIds(readIdList(WISHLIST_KEY));
      setCompareIds(readIdList(COMPARE_KEY).slice(0, MAX_COMPARE_COURSES));
    };

    window.addEventListener('storage', syncFromStorage);
    window.addEventListener(SYNC_EVENT, syncFromStorage);
    return () => {
      window.removeEventListener('storage', syncFromStorage);
      window.removeEventListener(SYNC_EVENT, syncFromStorage);
    };
  }, []);

  const toggleWishlist = useCallback((courseId) => {
    const id = Number(courseId);
    if (!Number.isFinite(id)) return false;

    const current = readIdList(WISHLIST_KEY);
    const exists = current.includes(id);
    const next = exists ? current.filter((item) => item !== id) : [...current, id];
    writeIdList(WISHLIST_KEY, next);
    setWishlistIds(next);
    return !exists;
  }, []);

  const clearWishlist = useCallback(() => {
    writeIdList(WISHLIST_KEY, []);
    setWishlistIds([]);
  }, []);

  const toggleCompare = useCallback((courseId) => {
    const id = Number(courseId);
    if (!Number.isFinite(id)) return false;

    const current = readIdList(COMPARE_KEY).slice(0, MAX_COMPARE_COURSES);
    if (current.includes(id)) {
      const next = current.filter((item) => item !== id);
      writeIdList(COMPARE_KEY, next);
      setCompareIds(next);
      setCompareNotice('');
      return true;
    }

    if (current.length >= MAX_COMPARE_COURSES) {
      setCompareNotice(
        `You can compare up to ${MAX_COMPARE_COURSES} courses at a time. Remove one to add another.`
      );
      return false;
    }

    const next = [...current, id];
    writeIdList(COMPARE_KEY, next);
    setCompareIds(next);
    setCompareNotice('');
    return true;
  }, []);

  const removeCompare = useCallback((courseId) => {
    const id = Number(courseId);
    const next = readIdList(COMPARE_KEY).filter((item) => item !== id);
    writeIdList(COMPARE_KEY, next);
    setCompareIds(next);
    setCompareNotice('');
  }, []);

  const clearCompare = useCallback(() => {
    writeIdList(COMPARE_KEY, []);
    setCompareIds([]);
    setCompareNotice('');
  }, []);

  const dismissCompareNotice = useCallback(() => {
    setCompareNotice('');
  }, []);

  const isWishlisted = useCallback(
    (courseId) => wishlistIds.includes(Number(courseId)),
    [wishlistIds]
  );

  const isCompared = useCallback(
    (courseId) => compareIds.includes(Number(courseId)),
    [compareIds]
  );

  return {
    wishlistIds,
    compareIds,
    compareNotice,
    isWishlisted,
    isCompared,
    toggleWishlist,
    clearWishlist,
    toggleCompare,
    removeCompare,
    clearCompare,
    dismissCompareNotice,
  };
}
