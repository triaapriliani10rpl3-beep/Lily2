import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  ActivityAction,
  ActivityLog,
  ActivityTargetType,
  Bucket,
  CHUNK_RAW_BYTES,
  DEFAULT_BUCKET_CAPACITY_BYTES,
  DEFAULT_USER_BUCKETS,
  FIELD_LIMITS,
  FIRESTORE_CHUNKS_PREFIX,
  FileChunk,
  FileItem,
  Folder,
  LILY_SEED_DATA,
  SUPPORTED_MIME_TYPES,
  UserProfile,
  UserRole,
  UserStatus,
  isFirestoreChunkedFile,
} from '../types/storage';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  base64ToUint8,
  deleteCachedFileBlob,
  getCachedFileBlob,
  setCachedFileBlob,
  uint8ToBase64,
} from '../utils/fileCache';
import { makeSafeId, toDate, truncateText, validateFileUpload } from '../utils/formatters';

export async function logActivity(params: {
  userId: string;
  userName: string;
  userEmail: string;
  action: ActivityAction;
  targetType: ActivityTargetType;
  targetName: string;
  bucketId?: string;
  details: string;
}): Promise<void> {
  const id = makeSafeId('log');
  const path = `activityLogs/${id}`;
  try {
    await setDoc(doc(db, 'activityLogs', id), {
      id,
      userId: params.userId,
      userName: truncateText(params.userName || 'Pengguna', FIELD_LIMITS.displayNameMax),
      userEmail: truncateText(params.userEmail || 'user@unpam.ac.id', 150),
      action: params.action,
      targetType: params.targetType,
      targetName: truncateText(params.targetName, FIELD_LIMITS.fileNameMax),
      bucketId: truncateText(params.bucketId || 'system', FIELD_LIMITS.idMax),
      details: truncateText(params.details, FIELD_LIMITS.detailsMax),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    // Non-blocking for passive logs unless permissions fail visibly
    console.warn('Activity log write skipped:', error);
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
}): Promise<UserProfile | null> {
  if (!params.emailVerified) {
    return null;
  }
  const isBootAdmin = params.email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();
  const allSeedBucketIds = LILY_SEED_DATA.map((b) => b.id);
  const existing = await fetchUserProfile(params.uid);
  if (existing) {
    if (
      isBootAdmin &&
      (existing.role !== 'admin' ||
        existing.status !== 'active' ||
        allSeedBucketIds.some((id) => !existing.allowedBuckets.includes(id)))
    ) {
      const mergedBuckets = Array.from(new Set([...existing.allowedBuckets, ...allSeedBucketIds])).slice(0, 20);
      try {
        await updateDoc(doc(db, 'users', params.uid), {
          role: 'admin',
          status: 'active',
          allowedBuckets: mergedBuckets,
          updatedAt: serverTimestamp(),
        });
        const refreshed = await fetchUserProfile(params.uid);
        return refreshed || { ...existing, role: 'admin', status: 'active', allowedBuckets: mergedBuckets };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${params.uid}`);
      }
    }
    return existing;
  }

  const role: UserRole = isBootAdmin ? 'admin' : 'user';
  const allowedBuckets = isBootAdmin ? allSeedBucketIds : [...DEFAULT_USER_BUCKETS];

  const payload = {
    uid: params.uid,
    displayName: truncateText(params.displayName || params.email.split('@')[0], FIELD_LIMITS.displayNameMax),
    email: truncateText(params.email, 150),
    role,
    allowedBuckets,
    status: 'active' as UserStatus,
    department: 'Sistem Informasi S-1 — Fakultas Ilmu Komputer, UNPAM',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', params.uid), payload);
    const created = await fetchUserProfile(params.uid);
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${params.uid}`);
  }
}

export async function updateOwnProfile(
  uid: string,
  displayName: string,
  department: string,
  email: string,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: truncateText(displayName, FIELD_LIMITS.displayNameMax),
      department: truncateText(department, FIELD_LIMITS.departmentMax),
      updatedAt: serverTimestamp(),
    });
    await logActivity({
      userId: uid,
      userName: displayName,
      userEmail: email,
      action: 'settings_update',
      targetType: 'settings',
      targetName: displayName,
      details: 'Memperbarui nama tampilan dan unit/program studi.',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllUsers(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, 'users'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as UserProfile)
      .sort((a, b) => toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateUserAccess(
  targetUid: string,
  updates: {
    role: UserRole;
    allowedBuckets: string[];
    status: UserStatus;
  },
  actor: UserProfile,
  targetName: string,
): Promise<void> {
  const path = `users/${targetUid}`;
  try {
    await updateDoc(doc(db, 'users', targetUid), {
      role: updates.role,
      allowedBuckets: updates.allowedBuckets.slice(0, 20),
      status: updates.status,
      updatedAt: serverTimestamp(),
    });
    await logActivity({
      userId: actor.uid,
      userName: actor.displayName,
      userEmail: actor.email,
      action: 'role_update',
      targetType: 'user',
      targetName,
      details: `Role: ${updates.role}, Status: ${updates.status}, Akses Bucket: ${updates.allowedBuckets.length}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function isDemoSeeded(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'systemMeta', 'demoSeeded'));
    return snap.exists() && Boolean(snap.data()?.seeded);
  } catch {
    return false;
  }
}

export async function seedDemoEnvironment(actor: UserProfile): Promise<void> {
  const alreadySeeded = await isDemoSeeded();
  if (alreadySeeded) return;

  const now = serverTimestamp();
  const bucketBatch = writeBatch(db);
  const folderBatch = writeBatch(db);
  const fileBatch = writeBatch(db);

  for (const bSeed of LILY_SEED_DATA) {
    const folderIdsByName: Record<string, string> = {};
    let totalDemoBytes = 0;

    for (const folderName of bSeed.folders) {
      const folderId = `${bSeed.id}__${folderName.toLowerCase()}`;
      folderIdsByName[folderName] = folderId;
      folderBatch.set(doc(db, 'folders', folderId), {
        id: folderId,
        bucketId: bSeed.id,
        name: folderName,
        parentFolderId: 'root',
        createdBy: actor.uid,
        createdByName: actor.displayName,
        isDemo: true,
        createdAt: now,
        updatedAt: now,
      });
    }

    for (let idx = 0; idx < bSeed.demoFiles.length; idx++) {
      const f = bSeed.demoFiles[idx];
      const folderId = folderIdsByName[f.folderName] || 'root';
      const fileId = `demo_${bSeed.id}_${idx + 1}`;
      totalDemoBytes += f.sizeBytes;
      fileBatch.set(doc(db, 'files', fileId), {
        id: fileId,
        bucketId: bSeed.id,
        bucketName: bSeed.name,
        folderId,
        folderName: f.folderName,
        name: f.name,
        extension: f.extension,
        mimeType: f.mimeType,
        sizeBytes: f.sizeBytes,
        storagePath: '',
        downloadURL: '',
        uploaderId: actor.uid,
        uploaderName: actor.displayName,
        uploaderEmail: actor.email,
        status: 'active',
        trashedBy: '',
        isDemo: true,
        createdAt: now,
        updatedAt: now,
      });
    }

    bucketBatch.set(doc(db, 'buckets', bSeed.id), {
      id: bSeed.id,
      name: bSeed.name,
      description: bSeed.description,
      capacityBytes: DEFAULT_BUCKET_CAPACITY_BYTES,
      usedBytes: totalDemoBytes,
      fileCount: bSeed.demoFiles.length,
      folderCount: bSeed.folders.length,
      isDemo: true,
      createdBy: actor.uid,
      createdAt: now,
      updatedAt: now,
    });
  }

  fileBatch.set(doc(db, 'systemMeta', 'demoSeeded'), {
    seeded: true,
    seededBy: actor.uid,
    seededAt: now,
  });

  try {
    // Commit sequentially so Firestore exists() rules see parent buckets & folders!
    await bucketBatch.commit();
    await folderBatch.commit();
    await fileBatch.commit();
    await logActivity({
      userId: actor.uid,
      userName: actor.displayName,
      userEmail: actor.email,
      action: 'create_bucket',
      targetType: 'bucket',
      targetName: '5 Bucket Utama & Data Demo',
      details: 'Inisialisasi 5 bucket utama, 17 folder kategori, dan 15 metadata file demo.',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'systemMeta/demoSeeded');
  }
}

export async function fetchBuckets(profile: UserProfile): Promise<Bucket[]> {
  const path = 'buckets';
  try {
    if (profile.role === 'admin') {
      const q = query(collection(db, 'buckets'), limit(50));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as Bucket).sort((a, b) => a.name.localeCompare(b.name));
    }
    if (!profile.allowedBuckets || profile.allowedBuckets.length === 0) {
      return [];
    }
    const q = query(
      collection(db, 'buckets'),
      where('id', 'in', profile.allowedBuckets.slice(0, 20)),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Bucket).sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createBucket(
  params: { name: string; description: string; capacityGB: number },
  actor: UserProfile,
): Promise<Bucket> {
  const cleanName = params.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const id = cleanName.startsWith('bucket-') ? cleanName : `bucket-${cleanName}`;
  const path = `buckets/${id}`;

  const existing = await getDoc(doc(db, 'buckets', id));
  if (existing.exists()) {
    throw new Error(`Bucket dengan ID "${id}" sudah ada.`);
  }

  try {
    await setDoc(doc(db, 'buckets', id), {
      id,
      name: truncateText(id, FIELD_LIMITS.bucketNameMax),
      description: truncateText(params.description, FIELD_LIMITS.bucketDescMax),
      capacityBytes: Math.max(1, params.capacityGB) * 1024 * 1024 * 1024,
      usedBytes: 0,
      fileCount: 0,
      folderCount: 0,
      isDemo: false,
      createdBy: actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity({
      userId: actor.uid,
      userName: actor.displayName,
      userEmail: actor.email,
      action: 'create_bucket',
      targetType: 'bucket',
      targetName: id,
      bucketId: id,
      details: `Membuat bucket baru "${id}" (${params.capacityGB} GB).`,
    });
    const created = await getDoc(doc(db, 'buckets', id));
    return created.data() as Bucket;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBucketMeta(
  bucketId: string,
  updates: { name: string; description: string; capacityBytes: number },
  actor: UserProfile,
): Promise<void> {
  const path = `buckets/${bucketId}`;
  try {
    await updateDoc(doc(db, 'buckets', bucketId), {
      name: truncateText(updates.name, FIELD_LIMITS.bucketNameMax),
      description: truncateText(updates.description, FIELD_LIMITS.bucketDescMax),
      capacityBytes: updates.capacityBytes,
      updatedAt: serverTimestamp(),
    });
    await logActivity({
      userId: actor.uid,
      userName: actor.displayName,
      userEmail: actor.email,
      action: 'update_bucket',
      targetType: 'bucket',
      targetName: updates.name,
      bucketId,
      details: `Memperbarui metadata bucket "${updates.name}".`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBucket(bucket: Bucket, actor: UserProfile): Promise<void> {
  const path = `buckets/${bucket.id}`;
  try {
    await deleteDoc(doc(db, 'buckets', bucket.id));
    await logActivity({
      userId: actor.uid,
      userName: actor.displayName,
      userEmail: actor.email,
      action: 'delete_bucket',
      targetType: 'bucket',
      targetName: bucket.name,
      bucketId: bucket.id,
      details: `Menghapus bucket "${bucket.name}".`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchFolders(profile: UserProfile, bucketId?: string): Promise<Folder[]> {
  const path = 'folders';
  try {
    if (bucketId) {
      const q = query(collection(db, 'folders'), where('bucketId', '==', bucketId), limit(200));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as Folder).sort((a, b) => a.name.localeCompare(b.name));
    }
    if (profile.role === 'admin') {
      const q = query(collection(db, 'folders'), limit(200));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as Folder).sort((a, b) => a.name.localeCompare(b.name));
    }
    if (!profile.allowedBuckets || profile.allowedBuckets.length === 0) {
      return [];
    }
    const q = query(
      collection(db, 'folders'),
      where('bucketId', 'in', profile.allowedBuckets.slice(0, 20)),
      limit(200),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Folder).sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createFolder(
  bucket: Bucket,
  name: string,
  actor: UserProfile,
): Promise<Folder> {
  const cleanName = truncateText(name.trim(), FIELD_LIMITS.folderNameMax);
  const id = makeSafeId('fld', cleanName);
  const path = `folders/${id}`;

  try {
    await setDoc(doc(db, 'folders', id), {
      id,
      bucketId: bucket.id,
      name: cleanName,
      parentFolderId: 'root',
      createdBy: actor.uid,
      createdByName: actor.displayName,
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'buckets', bucket.id), {
      folderCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await logActivity({
      userId: actor.uid,
      userName: actor.displayName,
      userEmail: actor.email,
      action: 'create_folder',
      targetType: 'folder',
      targetName: cleanName,
      bucketId: bucket.id,
      details: `Membuat folder "${cleanName}" di ${bucket.name}.`,
    });
    const created = await getDoc(doc(db, 'folders', id));
    return created.data() as Folder;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function renameFolder(
  folder: Folder,
  newName: string,
  actor: UserProfile,
): Promise<void> {
  const cleanName = truncateText(newName.trim(), FIELD_LIMITS.folderNameMax);
  const path = `folders/${folder.id}`;
  try {
    await updateDoc(doc(db, 'folders', folder.id), {
      name: cleanName,
      updatedAt: serverTimestamp(),
    });
    await logActivity({
      userId: actor.uid,
      userName: actor.displayName,
      userEmail: actor.email,
      action: 'rename_folder',
      targetType: 'folder',
      targetName: cleanName,
      bucketId: folder.bucketId,
      details: `Mengubah nama folder "${folder.name}" menjadi "${cleanName}".`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFolder(folder: Folder, actor: UserProfile): Promise<void> {
  const path = `folders/${folder.id}`;
  try {
    await deleteDoc(doc(db, 'folders', folder.id));
    await updateDoc(doc(db, 'buckets', folder.bucketId), {
      folderCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    await logActivity({
      userId: actor.uid,
      userName: actor.displayName,
      userEmail: actor.email,
      action: 'delete_folder',
      targetType: 'folder',
      targetName: folder.name,
      bucketId: folder.bucketId,
      details: `Menghapus folder "${folder.name}".`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchFiles(profile: UserProfile, bucketId?: string): Promise<FileItem[]> {
  const path = 'files';
  try {
    let snap;
    if (bucketId) {
      const q = query(collection(db, 'files'), where('bucketId', '==', bucketId), limit(250));
      snap = await getDocs(q);
    } else if (profile.role === 'admin') {
      const q = query(collection(db, 'files'), limit(250));
      snap = await getDocs(q);
    } else {
      if (!profile.allowedBuckets || profile.allowedBuckets.length === 0) {
        return [];
      }
      const q = query(
        collection(db, 'files'),
        where('bucketId', 'in', profile.allowedBuckets.slice(0, 20)),
        limit(250),
      );
      snap = await getDocs(q);
    }

    return snap.docs
      .map((d) => d.data() as FileItem)
      .sort((a, b) => toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function uploadFileToCloud(params: {
  file: File;
  bucket: Bucket;
  folder: Folder | null;
  actor: UserProfile;
  onProgress: (percent: number) => void;
}): Promise<FileItem> {
  const { file, bucket, folder, actor, onProgress } = params;
  const validation = validateFileUpload(file);
  if (!validation.valid) {
    throw new Error(validation.error || 'File tidak valid.');
  }

  const fileId = makeSafeId('file');
  const safeFileName = file.name.replace(/[^\w.\-()\s]/g, '_').slice(0, FIELD_LIMITS.fileNameMax);
  const resolvedMimeType =
    file.type && file.type !== 'application/octet-stream'
      ? file.type
      : SUPPORTED_MIME_TYPES[validation.extension]?.[0] || 'application/octet-stream';

  const arrayBuffer = await file.arrayBuffer();
  const allBytes = new Uint8Array(arrayBuffer);
  const totalChunks = Math.max(1, Math.ceil(allBytes.length / CHUNK_RAW_BYTES));
  const storagePath = `${FIRESTORE_CHUNKS_PREFIX}${totalChunks}`;
  const docPath = `files/${fileId}`;

  onProgress(8);

  try {
    await setDoc(doc(db, 'files', fileId), {
      id: fileId,
      bucketId: bucket.id,
      bucketName: bucket.name,
      folderId: folder ? folder.id : 'root',
      folderName: folder ? folder.name : 'Root',
      name: safeFileName,
      extension: validation.extension,
      mimeType: resolvedMimeType,
      sizeBytes: file.size,
      storagePath,
      downloadURL: '',
      uploaderId: actor.uid,
      uploaderName: actor.displayName,
      uploaderEmail: actor.email,
      status: 'active',
      trashedBy: '',
      isDemo: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  const uploadedChunkIds: string[] = [];
  const BATCH_CHUNK_LIMIT = 4;

  try {
    let batch = writeBatch(db);
    let inBatch = 0;

    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_RAW_BYTES;
      const end = Math.min(start + CHUNK_RAW_BYTES, allBytes.length);
      const slice = allBytes.subarray(start, end);
      const chunkId = `chunk_${i}`;
      const chunkRef = doc(db, 'files', fileId, 'chunks', chunkId);

      batch.set(chunkRef, {
        id: chunkId,
        fileId,
        bucketId: bucket.id,
        index: i,
        data: uint8ToBase64(slice),
        byteLength: slice.byteLength,
        uploaderId: actor.uid,
        createdAt: serverTimestamp(),
      });
      uploadedChunkIds.push(chunkId);
      inBatch += 1;

      if (inBatch >= BATCH_CHUNK_LIMIT || i === totalChunks - 1) {
        await batch.commit();
        batch = writeBatch(db);
        inBatch = 0;
        const pct = 10 + Math.round(((i + 1) / totalChunks) * 82);
        onProgress(Math.min(92, pct));
      }
    }

    await setCachedFileBlob(fileId, file);

    await updateDoc(doc(db, 'buckets', bucket.id), {
      fileCount: increment(1),
      usedBytes: increment(file.size),
      updatedAt: serverTimestamp(),
    });

    await logActivity({
      userId: actor.uid,
      userName: actor.displayName,
      userEmail: actor.email,
      action: 'upload',
      targetType: 'file',
      targetName: safeFileName,
      bucketId: bucket.id,
      details: `Upload ke Cloud Firestore (${totalChunks} potongan) di ${bucket.name}/${folder ? folder.name : 'Root'}.`,
    });

    onProgress(100);
    const created = await getDoc(doc(db, 'files', fileId));
    return created.data() as FileItem;
  } catch (error) {
    // Roll back partial chunks & parent doc so no corrupt record remains
    try {
      for (let i = 0; i < uploadedChunkIds.length; i += 20) {
        const rbBatch = writeBatch(db);
        uploadedChunkIds.slice(i, i + 20).forEach((cid) => {
          rbBatch.delete(doc(db, 'files', fileId, 'chunks', cid));
        });
        await rbBatch.commit();
      }
      await deleteDoc(doc(db, 'files', fileId));
    } catch {
      // Ignore rollback errors
    }
    handleFirestoreError(error, OperationType.CREATE, `${docPath}/chunks`);
  }
}

export async function resolveFileBlob(
  fileItem: FileItem,
): Promise<{ blob: Blob; source: 'indexeddb' | 'firestore' | 'url' }> {
  const cached = await getCachedFileBlob(fileItem.id);
  if (cached) {
    return { blob: cached, source: 'indexeddb' };
  }

  if (isFirestoreChunkedFile(fileItem)) {
    const path = `files/${fileItem.id}/chunks`;
    try {
      const snap = await getDocs(query(collection(db, 'files', fileItem.id, 'chunks'), limit(100)));
      const chunks = snap.docs
        .map((d) => d.data() as FileChunk)
        .sort((a, b) => a.index - b.index);

      if (chunks.length === 0) {
        throw new Error('Potongan data file tidak ditemukan di Cloud Firestore.');
      }

      const byteParts = chunks.map((c) => {
        const decoded = base64ToUint8(c.data);
        const copy = new Uint8Array(decoded.byteLength);
        copy.set(decoded);
        return copy;
      });
      const blob = new Blob(byteParts, {
        type: fileItem.mimeType || 'application/octet-stream',
      });
      await setCachedFileBlob(fileItem.id, blob);
      return { blob, source: 'firestore' };
    } catch (error) {
      if (error instanceof Error && error.message.includes('Potongan data file')) {
        throw error;
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  if (fileItem.downloadURL) {
    const res = await fetch(fileItem.downloadURL);
    if (!res.ok) {
      throw new Error('Gagal mengunduh berkas dari URL cloud.');
    }
    const blob = await res.blob();
    await setCachedFileBlob(fileItem.id, blob);
    return { blob, source: 'url' };
  }

  throw new Error('File ini adalah entri metadata demo dan belum memiliki isi berkas di cloud.');
}

export async function downloadCloudFile(
  fileItem: FileItem,
  actor: UserProfile,
  sourceContext = '',
): Promise<'indexeddb' | 'firestore' | 'url'> {
  const { blob, source } = await resolveFileBlob(fileItem);
  await logActivity({
    userId: actor.uid,
    userName: actor.displayName,
    userEmail: actor.email,
    action: 'download',
    targetType: 'file',
    targetName: fileItem.name,
    bucketId: fileItem.bucketId,
    details: `Mengunduh "${fileItem.name}"${sourceContext ? ` (${sourceContext})` : ''} dari ${
      source === 'indexeddb' ? 'cache IndexedDB' : 'Cloud Firestore'
    }.`,
  });

  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = fileItem.name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);
  return source;
}

export async function renameFile(
  fileItem: FileItem,
  newName: string,
  actor: UserProfile,
): Promise<void> {
  const cleanName = truncateText(newName.trim(), FIELD_LIMITS.fileNameMax);
  const path = `files/${fileItem.id}`;
  try {
    await updateDoc(doc(db, 'files', fileItem.id), {
      name: cleanName,
      updatedAt: serverTimestamp(),
    });
    await logActivity({
      userId: actor.uid,
      userName: actor.displayName,
      userEmail: actor.email,
      action: 'rename',
      targetType: 'file',
      targetName: cleanName,
      bucketId: fileItem.bucketId,
      details: `Mengubah nama "${fileItem.name}" menjadi "${cleanName}".`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function moveFileToFolder(
  fileItem: FileItem,
  targetFolder: Folder | null,
  actor: UserProfile,
): Promise<void> {
  const path = `files/${fileItem.id}`;
  const folderId = targetFolder ? targetFolder.id : 'root';
  const folderName = targetFolder ? targetFolder.name : 'Root';
  try {
    await updateDoc(doc(db, 'files', fileItem.id), {
      folderId,
      folderName,
      updatedAt: serverTimestamp(),
    });
    await logActivity({
      userId: actor.uid,
      userName: actor.displayName,
      userEmail: actor.email,
      action: 'move',
      targetType: 'file',
      targetName: fileItem.name,
      bucketId: fileItem.bucketId,
      details: `Memindahkan file ke folder "${folderName}".`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function trashFile(fileItem: FileItem, actor: UserProfile): Promise<void> {
  const path = `files/${fileItem.id}`;
  try {
    await updateDoc(doc(db, 'files', fileItem.id), {
      status: 'trashed',
      trashedBy: actor.uid,
      updatedAt: serverTimestamp(),
    });
    await logActivity({
      userId: actor.uid,
      userName: actor.displayName,
      userEmail: actor.email,
      action: 'delete',
      targetType: 'file',
      targetName: fileItem.name,
      bucketId: fileItem.bucketId,
      details: `Memindahkan "${fileItem.name}" ke Trash.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function restoreFile(fileItem: FileItem, actor: UserProfile): Promise<void> {
  const path = `files/${fileItem.id}`;
  try {
    await updateDoc(doc(db, 'files', fileItem.id), {
      status: 'active',
      trashedBy: '',
      updatedAt: serverTimestamp(),
    });
    await logActivity({
      userId: actor.uid,
      userName: actor.displayName,
      userEmail: actor.email,
      action: 'restore',
      targetType: 'file',
      targetName: fileItem.name,
      bucketId: fileItem.bucketId,
      details: `Memulihkan "${fileItem.name}" dari Trash.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function permanentlyDeleteFile(fileItem: FileItem, actor: UserProfile): Promise<void> {
  const path = `files/${fileItem.id}`;
  try {
    // Delete chunk subcollection docs BEFORE deleting parent file doc (Master Gate rule checks parent)
    if (isFirestoreChunkedFile(fileItem)) {
      const chunkSnap = await getDocs(query(collection(db, 'files', fileItem.id, 'chunks'), limit(100)));
      const chunkDocs = chunkSnap.docs;
      for (let i = 0; i < chunkDocs.length; i += 20) {
        const delBatch = writeBatch(db);
        chunkDocs.slice(i, i + 20).forEach((d) => delBatch.delete(d.ref));
        await delBatch.commit();
      }
    }

    await deleteCachedFileBlob(fileItem.id);
    await deleteDoc(doc(db, 'files', fileItem.id));
    await updateDoc(doc(db, 'buckets', fileItem.bucketId), {
      fileCount: increment(-1),
      usedBytes: increment(-Math.min(fileItem.sizeBytes, fileItem.sizeBytes)),
      updatedAt: serverTimestamp(),
    });
    await logActivity({
      userId: actor.uid,
      userName: actor.displayName,
      userEmail: actor.email,
      action: 'delete',
      targetType: 'file',
      targetName: fileItem.name,
      bucketId: fileItem.bucketId,
      details: `Menghapus permanen "${fileItem.name}" dari Cloud Firestore & cache lokal.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchActivityLogs(profile: UserProfile): Promise<ActivityLog[]> {
  const path = 'activityLogs';
  try {
    if (profile.role === 'admin') {
      const q = query(collection(db, 'activityLogs'), orderBy('createdAt', 'desc'), limit(100));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as ActivityLog);
    }
    const q = query(
      collection(db, 'activityLogs'),
      where('userId', '==', profile.uid),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ActivityLog)
      .sort((a, b) => toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
