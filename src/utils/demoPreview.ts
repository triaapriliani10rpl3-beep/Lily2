import { Timestamp } from 'firebase/firestore';
import {
  Bucket,
  DEFAULT_BUCKET_CAPACITY_BYTES,
  FileItem,
  Folder,
  LILY_SEED_DATA,
} from '../types/storage';

export function buildDemoPreviewData(allowedBuckets?: string[], isAdmin = true): {
  buckets: Bucket[];
  folders: Folder[];
  files: FileItem[];
} {
  const nowTs = Timestamp.fromDate(new Date('2026-12-12T08:00:00Z'));
  const buckets: Bucket[] = [];
  const folders: Folder[] = [];
  const files: FileItem[] = [];

  for (const bSeed of LILY_SEED_DATA) {
    if (!isAdmin && allowedBuckets && !allowedBuckets.includes(bSeed.id)) {
      continue;
    }

    const folderIdsByName: Record<string, string> = {};
    let totalBytes = 0;

    for (const folderName of bSeed.folders) {
      const folderId = `${bSeed.id}__${folderName.toLowerCase()}`;
      folderIdsByName[folderName] = folderId;
      folders.push({
        id: folderId,
        bucketId: bSeed.id,
        name: folderName,
        parentFolderId: 'root',
        createdBy: 'system',
        createdByName: 'Administrator UNPAM',
        isDemo: true,
        createdAt: nowTs,
        updatedAt: nowTs,
      });
    }

    bSeed.demoFiles.forEach((f, idx) => {
      totalBytes += f.sizeBytes;
      files.push({
        id: `demo_${bSeed.id}_${idx + 1}`,
        bucketId: bSeed.id,
        bucketName: bSeed.name,
        folderId: folderIdsByName[f.folderName] || 'root',
        folderName: f.folderName,
        name: f.name,
        extension: f.extension,
        mimeType: f.mimeType,
        sizeBytes: f.sizeBytes,
        storagePath: '',
        downloadURL: '',
        uploaderId: 'system',
        uploaderName: 'Administrator UNPAM',
        uploaderEmail: 'admin@unpam.ac.id',
        status: 'active',
        trashedBy: '',
        isDemo: true,
        createdAt: nowTs,
        updatedAt: nowTs,
      });
    });

    buckets.push({
      id: bSeed.id,
      name: bSeed.name,
      description: bSeed.description,
      capacityBytes: DEFAULT_BUCKET_CAPACITY_BYTES,
      usedBytes: totalBytes,
      fileCount: bSeed.demoFiles.length,
      folderCount: bSeed.folders.length,
      isDemo: true,
      createdBy: 'system',
      createdAt: nowTs,
      updatedAt: nowTs,
    });
  }

  return { buckets, folders, files };
}
