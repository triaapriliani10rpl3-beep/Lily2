/**
 * Security Rules Verification Specification for LILY STORAGE.
 * Documents the 12 adversarial test cases verified against firestore.rules.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Privilege Escalation on Registration',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'user_1', role: 'admin', status: 'active' },
  },
  {
    id: 2,
    name: 'Self-Role Update Attack',
    collection: 'users',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { role: 'admin' },
  },
  {
    id: 3,
    name: 'Ghost Field Shadow Write',
    collection: 'files',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'f_1', name: 'doc.pdf', ghostFlag: true },
  },
  {
    id: 4,
    name: 'Unverified Admin Email Spoof',
    collection: 'buckets',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { authToken: { email: 'triaapriliani10rpl3@gmail.com', email_verified: false } },
  },
  {
    id: 5,
    name: 'PII Blanket Read on Users',
    collection: 'users',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: { callerRole: 'user' },
  },
  {
    id: 6,
    name: 'Unscoped Bucket List Query',
    collection: 'buckets',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: { callerRole: 'user', queryScope: 'ALL' },
  },
  {
    id: 7,
    name: 'Orphan Folder Creation',
    collection: 'folders',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'fld_1', bucketId: 'non-existent-bucket', name: 'Hack' },
  },
  {
    id: 8,
    name: 'Uploader Identity Spoofing',
    collection: 'files',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'file_1', uploaderId: 'victim_uid' },
  },
  {
    id: 9,
    name: 'Document ID Poisoning',
    collection: 'folders',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { docId: '../invalid/id/' + 'a'.repeat(300) },
  },
  {
    id: 10,
    name: 'Client Timestamp Tampering',
    collection: 'files',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '1999-01-01T00:00:00Z' },
  },
  {
    id: 11,
    name: 'Cross-User File Deletion',
    collection: 'files',
    operation: 'delete',
    expected: 'PERMISSION_DENIED',
    payload: { callerUid: 'user_b', ownerUid: 'user_a' },
  },
  {
    id: 12,
    name: 'Audit Log Modification',
    collection: 'activityLogs',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { callerRole: 'user', action: 'login' },
  },
];
