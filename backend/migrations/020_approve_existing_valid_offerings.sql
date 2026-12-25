-- Phase 24: Promote existing active seeded/valid offerings from 'sample' to 'approved'
-- so public catalogue visibility can strictly enforce offering_review_status = 'approved'
-- without hiding existing valid published programmes.

UPDATE university_programme_offerings
SET offering_review_status = 'approved'
WHERE is_active = 1
  AND offering_review_status = 'sample';
