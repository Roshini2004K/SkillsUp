/**
 * Shared candidate profile completion calculator.
 * Mirrors backend UserModel::computeCompletion() so dashboard and profile views stay synchronized.
 * Mobile number, gender, field of study, GPA, and career details remain optional.
 */
export function computeCandidateProfileCompletion(user) {
  if (!user) {
    return { percent: 0, completed: 0, total: 11, missing: [] };
  }

  const checks = [
    ['Full Name', String(user.fullName || '').trim() !== ''],
    ['Email', String(user.email || '').trim() !== ''],
    ['Date of Birth', String(user.dateOfBirth || '').trim() !== ''],
    ['Address', String(user.addressLine || '').trim() !== ''],
    ['City', String(user.city || '').trim() !== ''],
    ['State / Province', String(user.stateRegion || '').trim() !== ''],
    ['Country', String(user.countryCode || '').trim() !== ''],
    ['Postal Code', String(user.postalCode || '').trim() !== ''],
    ['Highest Qualification', String(user.highestQualification || '').trim() !== ''],
    ['Institution Name', String(user.institution || '').trim() !== ''],
    ['Graduation Year', String(user.graduationYear || '').trim() !== ''],
  ];

  const completed = checks.filter(([, ok]) => ok).length;
  const missing = checks.filter(([, ok]) => !ok).map(([label]) => label);

  return {
    percent: Math.round((completed / checks.length) * 100),
    completed,
    total: checks.length,
    missing,
  };
}
