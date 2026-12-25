import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { usePlatform } from '../context/PlatformContext';
import { PROGRAMS } from '../data/programs';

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

function resolveCourseSlug(courseOrIdOrSlug, savedCourses = []) {
  if (courseOrIdOrSlug && typeof courseOrIdOrSlug === 'object') {
    const objSlug = String(courseOrIdOrSlug.slug || '').trim().toLowerCase();
    if (objSlug) return objSlug;
    if (courseOrIdOrSlug.dbId !== undefined) {
      return resolveCourseSlug(courseOrIdOrSlug.dbId, savedCourses);
    }
    return resolveCourseSlug(courseOrIdOrSlug.id, savedCourses);
  }
  if (typeof courseOrIdOrSlug === 'string' && Number.isNaN(Number(courseOrIdOrSlug))) {
    return courseOrIdOrSlug.trim().toLowerCase();
  }
  const num = Number(courseOrIdOrSlug);
  if (!Number.isFinite(num)) return '';

  // Prefer matching real API saved course DB IDs first (1-based MySQL IDs)
  const savedMatch = (savedCourses || []).find(
    (c) => Number(c.id) === num || Number(c.dbId) === num
  );
  if (savedMatch?.slug) return String(savedMatch.slug).trim().toLowerCase();

  // Fallback for 0-based static PROGRAMS IDs (0..9) or 1-based offset (1..10)
  const byLocalId = PROGRAMS.find((p) => p.id === num);
  if (byLocalId) return byLocalId.slug;
  const byDbOffset = PROGRAMS[num - 1];
  return byDbOffset ? byDbOffset.slug : '';
}

/**
 * Database-backed Saved Programmes for authenticated users (via PlatformContext)
 * plus temporary side-by-side comparison state (up to 3 courses).
 */
export function useCourseActions() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isApiSession, savedCourses, toggleSavedCourse } = usePlatform();

  const [compareIds, setCompareIds] = useState(() =>
    readIdList(COMPARE_KEY).slice(0, MAX_COMPARE_COURSES)
  );
  const [compareNotice, setCompareNotice] = useState('');

  useEffect(() => {
    const syncFromStorage = () => {
      setCompareIds(readIdList(COMPARE_KEY).slice(0, MAX_COMPARE_COURSES));
    };

    window.addEventListener('storage', syncFromStorage);
    window.addEventListener(SYNC_EVENT, syncFromStorage);
    return () => {
      window.removeEventListener('storage', syncFromStorage);
      window.removeEventListener(SYNC_EVENT, syncFromStorage);
    };
  }, []);

  const savedSlugs = useMemo(
    () => new Set((savedCourses || []).map((c) => String(c.slug || '').toLowerCase())),
    [savedCourses]
  );

  const wishlistIds = useMemo(
    () =>
      (savedCourses || [])
        .map((c) => Number(c.id))
        .filter((id) => Number.isFinite(id)),
    [savedCourses]
  );

  const toggleWishlist = useCallback(
    async (courseIdOrSlug) => {
      if (!isApiSession) {
        const nextPath = `${location.pathname}${location.search}`;
        navigate(`/login?next=${encodeURIComponent(nextPath)}`, {
          state: { from: nextPath },
        });
        return null;
      }

      const slug = resolveCourseSlug(courseIdOrSlug, savedCourses);
      if (!slug) return false;
      try {
        return await toggleSavedCourse(slug, 'toggle');
      } catch {
        return false;
      }
    },
    [isApiSession, location.pathname, location.search, navigate, savedCourses, toggleSavedCourse]
  );

  const clearWishlist = useCallback(async () => {
    if (!isApiSession) return;
    for (const course of savedCourses || []) {
      await toggleSavedCourse(course.slug, 'remove').catch(() => {});
    }
  }, [isApiSession, savedCourses, toggleSavedCourse]);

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
    (courseIdOrSlug) => {
      if (!isApiSession) return false;
      const slug = resolveCourseSlug(courseIdOrSlug, savedCourses);
      return slug ? savedSlugs.has(slug) : false;
    },
    [isApiSession, savedCourses, savedSlugs]
  );

  const isCompared = useCallback(
    (courseId) => compareIds.includes(Number(courseId)),
    [compareIds]
  );

  return {
    wishlistIds,
    savedSlugs,
    savedCourses,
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
