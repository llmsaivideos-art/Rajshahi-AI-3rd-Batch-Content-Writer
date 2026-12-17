/**
 * Security Rules Verification Specification for AI Content Studio.
 * Verifies the "Dirty Dozen" adversarial payloads against Firestore rules logic.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Self-Promotion on Signup',
    collection: 'users/userA',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'userA', role: 'admin', status: 'active' },
  },
  {
    id: 2,
    name: 'Privilege Escalation on Update',
    collection: 'users/userA',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { role: 'admin' },
  },
  {
    id: 3,
    name: 'PII Cross-Read',
    collection: 'users/userA',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: { requesterUid: 'userB' },
  },
  {
    id: 4,
    name: 'Blanket User List Scrape',
    collection: 'users',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: { requesterUid: 'userB' },
  },
  {
    id: 5,
    name: 'Shadow Field Injection',
    collection: 'generations/gen1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'userA', isOfficial: true },
  },
  {
    id: 6,
    name: 'Generation Ownership Spoofing',
    collection: 'generations/gen1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'userB' },
  },
  {
    id: 7,
    name: 'Immutable Field Tampering',
    collection: 'generations/gen1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'userB', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 8,
    name: 'ID Poisoning',
    collection: 'generations/invalid id with spaces and 200 chars',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'invalid id' },
  },
  {
    id: 9,
    name: 'Timestamp Forgery',
    collection: 'generations/gen1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '1999-01-01T00:00:00Z' },
  },
  {
    id: 10,
    name: 'Non-Admin Tool Config Mutation',
    collection: 'toolConfigs/blog-post-generator',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { enabled: false },
  },
  {
    id: 11,
    name: 'Unverified Email Spoofing',
    collection: 'users',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: { email: 'llmsaivideos@gmail.com', email_verified: false },
  },
  {
    id: 12,
    name: 'Generation List Scraping',
    collection: 'generations',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: { requesterUid: 'userB', unownedDocUserId: 'userA' },
  },
];
