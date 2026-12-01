import type { PdfDocumentRecord } from '../types';

export const POLYTECHNIC_OPTIONS = [
  'Dhaka Polytechnic Institute',
  'Chattogram Polytechnic Institute',
  'Rajshahi Polytechnic Institute',
  'Khulna Polytechnic Institute',
  'Sylhet Polytechnic Institute',
  'Cumilla Polytechnic Institute',
  'Mymensingh Polytechnic Institute',
  'Rangpur Polytechnic Institute',
  'Barishal Polytechnic Institute',
  'Bogura Polytechnic Institute',
  'Dinajpur Polytechnic Institute',
  'Pabna Polytechnic Institute',
  'Tangail Polytechnic Institute',
  'Faridpur Polytechnic Institute',
  'Kushtia Polytechnic Institute',
  'Feni Polytechnic Institute',
  'Jessore Polytechnic Institute',
  'Patuakhali Polytechnic Institute',
  'Dhaka Mohila Polytechnic Institute',
] as const;

export const DEPARTMENT_OPTIONS = [
  'Computer Science & Technology',
  'Civil Technology',
  'Electrical Technology',
  'Electronics Technology',
  'Mechanical Technology',
  'Power Technology',
  'Architecture Technology',
  'Automobile Technology',
  'RAC Technology',
  'Food Technology',
  'Textile Technology',
] as const;

export const SEMESTER_OPTIONS = [
  '1st Semester',
  '2nd Semester',
  '3rd Semester',
  '4th Semester',
  '5th Semester',
  '6th Semester',
  '7th Semester',
  '8th Semester',
] as const;

export const BATCH_OPTIONS = [
  '2021-22',
  '2022-23',
  '2023-24',
  '2024-25',
  '2025-26',
  '2026-27',
] as const;

export interface AcademicProfile {
  polytechnic: string;
  department: string;
  semester: string;
  batch: string;
}

export function getAcademicMatchScore(
  doc: PdfDocumentRecord,
  profile: AcademicProfile
): { score: number; reasons: Array<'sameBatchSemester' | 'samePolytechnic' | 'sameSemester' | 'sameDepartment'> } {
  const reasons: Array<'sameBatchSemester' | 'samePolytechnic' | 'sameSemester' | 'sameDepartment'> = [];
  let score = 0;

  const pPoly = profile.polytechnic.trim().toLowerCase();
  const pDept = profile.department.trim().toLowerCase();
  const pSem = profile.semester.trim().toLowerCase();
  const pBatch = profile.batch.trim().toLowerCase();

  const dPoly = (doc.polytechnic || '').trim().toLowerCase();
  const dDept = (doc.department || '').trim().toLowerCase();
  const dSem = (doc.semester || '').trim().toLowerCase();
  const dBatch = (doc.batch || '').trim().toLowerCase();

  const matchesSemester = Boolean(pSem && dSem && pSem === dSem);
  const matchesBatch = Boolean(pBatch && dBatch && pBatch === dBatch);
  const matchesPoly = Boolean(pPoly && dPoly && pPoly === dPoly);
  const matchesDept = Boolean(pDept && dDept && pDept === dDept);

  if (matchesSemester && matchesBatch) {
    score += 50;
    reasons.push('sameBatchSemester');
  } else if (matchesSemester) {
    score += 25;
    reasons.push('sameSemester');
  }

  if (matchesPoly && (matchesSemester || matchesDept)) {
    score += 20;
    reasons.push('samePolytechnic');
  }

  if (matchesDept) {
    score += 15;
    reasons.push('sameDepartment');
  }

  // If user only picked a polytechnic or only a batch without semester, match direct semester/batch overlap too
  if (!pSem && matchesBatch) {
    score += 20;
    reasons.push('sameBatchSemester');
  }
  if (!pSem && !pDept && matchesPoly) {
    score += 15;
    reasons.push('samePolytechnic');
  }

  return { score, reasons };
}
