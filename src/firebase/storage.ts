import { getFirebaseIdToken } from './auth';

export interface UploadedFilePayload {
  storageKey: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
}

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([
  'mp4', 'mov', 'webm', 'mkv', 'avi',
  'jpg', 'jpeg', 'png', 'webp', 'gif',
  'mp3', 'wav', 'aac', 'm4a', 'ogg',
  'pdf', 'doc', 'docx', 'txt',
]);

export function validateProjectFile(file: File): string | null {
  if (file.size <= 0) return 'Selected file is empty.';
  if (file.size > MAX_UPLOAD_BYTES) return 'File exceeds the 100 MB limit.';
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return `Unsupported file format (.${ext}). Allowed: video, image, audio, or document files.`;
  }
  return null;
}

export async function uploadFileWithProgress(
  file: File,
  options: { adminToken?: string | null; onProgress?: (pct: number) => void }
): Promise<UploadedFilePayload> {
  const validationError = validateProjectFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const fbToken = options.adminToken ? null : await getFirebaseIdToken();
  if (!options.adminToken && !fbToken) {
    throw new Error('You must be authenticated to upload files.');
  }

  const formData = new FormData();
  formData.append('file', file);

  return new Promise<UploadedFilePayload>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/files/upload');
    if (options.adminToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${options.adminToken}`);
    } else if (fbToken) {
      xhr.setRequestHeader('Authorization', `Bearer ${fbToken}`);
    }

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && options.onProgress) {
        options.onProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && parsed.ok) {
          resolve({
            storageKey: parsed.storageKey,
            fileName: parsed.fileName,
            mimeType: parsed.mimeType,
            fileSize: parsed.fileSize,
          });
        } else {
          reject(new Error(parsed.error || 'Upload failed.'));
        }
      } catch {
        reject(new Error('Unexpected response during file upload.'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error while uploading file.'));
    xhr.send(formData);
  });
}

export async function authorizeMediaUrl(
  storageKey: string,
  adminToken?: string | null
): Promise<string> {
  const fbToken = adminToken ? null : await getFirebaseIdToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (adminToken) {
    headers.Authorization = `Bearer ${adminToken}`;
  } else if (fbToken) {
    headers.Authorization = `Bearer ${fbToken}`;
  }
  const res = await fetch('/api/files/authorize', {
    method: 'POST',
    headers,
    body: JSON.stringify({ storageKey }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to authorize file stream.');
  }
  return data.url as string;
}

export async function deleteStoredMedia(
  storageKey: string,
  adminToken?: string | null
): Promise<void> {
  const fbToken = adminToken ? null : await getFirebaseIdToken();
  const headers: Record<string, string> = {};
  if (adminToken) {
    headers.Authorization = `Bearer ${adminToken}`;
  } else if (fbToken) {
    headers.Authorization = `Bearer ${fbToken}`;
  }
  await fetch(`/api/files/${encodeURIComponent(storageKey)}`, {
    method: 'DELETE',
    headers,
  });
}
