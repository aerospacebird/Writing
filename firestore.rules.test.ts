/**
 * Security rules specification test cases (Dirty Dozen)
 * Run against Firebase Emulator Suite using @firebase/rules-unit-testing.
 */
export const dirtyDozenCases = [
  { id: 1, name: 'Identity Spoofing on Essay Create', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-User Profile Read', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Unverified Email Write', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Shadow Field Injection on Profile Create (isAdmin)', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow Field Injection on Essay Update', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Client Timestamp Forgery', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'ID Poisoning (>128 chars or spaces)', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Score Range Poisoning (150 or -5)', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Array Overflow (>6 strengths)', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Immutable Owner Mutation on Essay Update', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Terminal State Reversal on Completed Drill', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Denial-of-Wallet Essay Content (>12000 chars)', expected: 'PERMISSION_DENIED' },
];
