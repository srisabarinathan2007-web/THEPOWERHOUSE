import { useState } from 'react';
import { Upload, Eye, EyeOff, Trash2, Loader2, CheckCircle2, Lock } from 'lucide-react';
import {
  ADMIN_UPLOAD_CATEGORIES,
  type BookingOrder,
  type FileCategory,
  type ProjectFileRecord,
  type UserProfile,
} from '../../types';
import {
  createProjectFileRecord,
  deleteProjectFileRecord,
  updateProjectFileVisibility,
} from '../../firebase/firestore';
import {
  authorizeMediaUrl,
  deleteStoredMedia,
  uploadFileWithProgress,
  validateProjectFile,
} from '../../firebase/storage';

interface AdminFileUploadManagerProps {
  mode: 'references' | 'uploads';
  clients: UserProfile[];
  bookings: BookingOrder[];
  files: ProjectFileRecord[];
  adminToken: string;
}

export function AdminFileUploadManager({
  mode,
  clients,
  bookings,
  files,
  adminToken,
}: AdminFileUploadManagerProps) {
  const [selectedClientUid, setSelectedClientUid] = useState(clients[0]?.uid || '');
  const clientOrders = bookings.filter(
    (b) => !selectedClientUid || b.clientUid === selectedClientUid
  );
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [category, setCategory] = useState<FileCategory>('Preview Videos');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [publishImmediately, setPublishImmediately] = useState(false);
  const [allowDownload, setAllowDownload] = useState(true);
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewMedia, setPreviewMedia] = useState<{
    url: string;
    file: ProjectFileRecord;
  } | null>(null);

  const activeClientUid = selectedClientUid || clients[0]?.uid || bookings[0]?.clientUid || '';
  const filteredBookings = bookings.filter((b) => b.clientUid === activeClientUid);
  const activeBookingId =
    (filteredBookings.some((b) => b.id === selectedBookingId) ? selectedBookingId : '') ||
    filteredBookings[0]?.id ||
    '';

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setErrorMsg(null);

    if (!activeClientUid || !activeBookingId) {
      setErrorMsg('Select a client and project order first.');
      return;
    }
    if (queuedFiles.length === 0) {
      setErrorMsg('Choose one or more files to upload.');
      return;
    }

    for (const f of queuedFiles) {
      const err = validateProjectFile(f);
      if (err) {
        setErrorMsg(`${f.name}: ${err}`);
        return;
      }
    }

    setUploading(true);
    try {
      const isRaw = category === 'Raw Footage';
      for (let i = 0; i < queuedFiles.length; i++) {
        const file = queuedFiles[i];
        const uploaded = await uploadFileWithProgress(file, {
          adminToken,
          onProgress: (pct) => setProgress(Math.round(((i + pct / 100) / queuedFiles.length) * 100)),
        });

        await createProjectFileRecord({
          bookingId: activeBookingId,
          clientUid: activeClientUid,
          uploadedByUid: 'admin',
          uploaderRole: 'admin',
          category,
          title: title.trim() ? `${title.trim()} (${file.name})` : file.name,
          description: description.trim(),
          fileName: uploaded.fileName,
          mimeType: uploaded.mimeType,
          fileSize: uploaded.fileSize,
          storageKey: uploaded.storageKey,
          isPublished: isRaw ? false : publishImmediately,
          allowDownload,
        });
      }

      setMessage(
        isRaw
          ? 'Raw footage saved privately (clients cannot view Raw Footage).'
          : `${queuedFiles.length} file(s) uploaded.`
      );
      setQueuedFiles([]);
      setTitle('');
      setDescription('');
      setProgress(0);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handlePreview = async (file: ProjectFileRecord) => {
    try {
      const url = await authorizeMediaUrl(file.storageKey, adminToken);
      setPreviewMedia({ url, file });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to preview file.');
    }
  };

  const handleDelete = async (file: ProjectFileRecord) => {
    await deleteProjectFileRecord(file.id);
    await deleteStoredMedia(file.storageKey, adminToken);
  };

  const displayFiles =
    mode === 'references' ? files.filter((f) => f.uploaderRole === 'client') : files;

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl uppercase text-white">
          {mode === 'references' ? 'Client Reference Uploads' : 'Video & File Uploads'}
        </h2>
        <p className="text-sm text-[#888888] mt-1">
          {mode === 'references'
            ? 'Inspect all reference videos, inspiration images, and documents uploaded by clients.'
            : 'Upload Raw Footage (private by default), Preview Videos, Final Edited Videos, and Project Assets.'}
        </p>
      </div>

      {mode === 'uploads' && (
        <form
          onSubmit={handleUpload}
          className="bg-[#111111] border border-white/10 rounded-xl p-6 space-y-5"
        >
          {errorMsg && (
            <div className="p-3.5 rounded bg-red-950/60 border border-red-500/40 text-sm text-red-200">
              {errorMsg}
            </div>
          )}
          {message && (
            <div className="p-3.5 rounded bg-emerald-950/60 border border-emerald-500/40 text-sm text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          <div className="grid sm:grid-cols-3 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">1. Select Client</span>
              <select
                value={activeClientUid}
                onChange={(e) => setSelectedClientUid(e.target.value)}
                className="w-full px-3 py-2.5 rounded-md bg-[#080808] border border-white/15 text-sm text-white"
              >
                {clients.map((c) => (
                  <option key={c.uid} value={c.uid}>
                    {c.displayName} ({c.email})
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">2. Select Project</span>
              <select
                value={activeBookingId}
                onChange={(e) => setSelectedBookingId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-md bg-[#080808] border border-white/15 text-sm text-white"
              >
                {clientOrders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.bookingCode} — {o.projectTitle}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">3. File Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FileCategory)}
                className="w-full px-3 py-2.5 rounded-md bg-[#080808] border border-white/15 text-sm text-white"
              >
                {ADMIN_UPLOAD_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title (e.g., Cut v1 Preview / Master 4K)"
              className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 text-sm text-white"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description / Version notes"
              className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 text-sm text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#C4C4C4]">
            {category === 'Raw Footage' ? (
              <span className="inline-flex items-center gap-1.5 text-[#FF9D42]">
                <Lock className="w-3.5 h-3.5" />
                <span>Raw Footage is locked private from clients.</span>
              </span>
            ) : (
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={publishImmediately}
                  onChange={(e) => setPublishImmediately(e.target.checked)}
                  className="accent-[#FF6A00]"
                />
                <span>Publish to client immediately</span>
              </label>
            )}
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={allowDownload}
                onChange={(e) => setAllowDownload(e.target.checked)}
                className="accent-[#FF6A00]"
              />
              <span>Allow client download when published</span>
            </label>
          </div>

          <label className="block p-5 rounded-lg bg-[#080808] border border-dashed border-white/20 hover:border-[#FF6A00] text-center cursor-pointer">
            <Upload className="w-5 h-5 text-[#FF6A00] mx-auto mb-1.5" />
            <span className="text-sm text-[#D4D4D4]">
              {queuedFiles.length > 0
                ? `${queuedFiles.length} file(s) ready: ${queuedFiles.map((f) => f.name).join(', ')}`
                : 'Select one or multiple files to upload'}
            </span>
            <input
              type="file"
              multiple
              onChange={(e) => setQueuedFiles(Array.from(e.target.files || []))}
              className="sr-only"
            />
          </label>

          {uploading && (
            <div className="h-2 w-full bg-[#080808] rounded-full overflow-hidden">
              <div className="h-full bg-[#FF6A00]" style={{ width: `${progress}%` }} />
            </div>
          )}

          <button
            type="submit"
            disabled={uploading}
            className="px-6 py-3 bg-[#FF6A00] hover:bg-[#FF9D42] text-white text-xs font-bold uppercase tracking-[0.14em] rounded-md inline-flex items-center gap-2 cursor-pointer"
          >
            {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{uploading ? `UPLOADING ${progress}%` : 'UPLOAD PROJECT FILES'}</span>
          </button>
        </form>
      )}

      {/* Files Table */}
      <div className="bg-[#111111] border border-white/10 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#0B0B0C] border-b border-white/10 text-xs uppercase tracking-[0.12em] text-[#888888]">
              <tr>
                <th className="py-3.5 px-4">File</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Order</th>
                <th className="py-3.5 px-4">Visibility</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {displayFiles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-[#888888]">
                    No files found.
                  </td>
                </tr>
              ) : (
                displayFiles.map((f) => {
                  const order = bookings.find((b) => b.id === f.bookingId);
                  return (
                    <tr key={f.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4">
                        <p className="font-medium text-white">{f.title}</p>
                        <p className="text-xs text-[#888888] font-mono-tabular">
                          {f.fileName} · {(f.fileSize / (1024 * 1024)).toFixed(2)} MB
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#FF9D42]">{f.category}</td>
                      <td className="py-3 px-4 text-xs font-mono-tabular text-[#D4D4D4]">
                        {order?.bookingCode || f.bookingId}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {f.category === 'Raw Footage' ? (
                          <span className="text-[#888888]">Private Raw</span>
                        ) : f.isPublished ? (
                          <span className="text-emerald-400">Published</span>
                        ) : (
                          <span className="text-amber-400">Draft / Hidden</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handlePreview(f)}
                            className="p-1.5 rounded bg-[#1A1A1D] hover:text-[#FF6A00] text-white cursor-pointer"
                            title="Preview"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {f.category !== 'Raw Footage' && f.uploaderRole === 'admin' && (
                            <button
                              type="button"
                              onClick={() =>
                                updateProjectFileVisibility(f, { isPublished: !f.isPublished })
                              }
                              className="px-2.5 py-1 rounded bg-[#1A1A1D] hover:bg-[#FF6A00] text-xs text-white cursor-pointer inline-flex items-center gap-1"
                            >
                              {f.isPublished ? (
                                <>
                                  <EyeOff className="w-3.5 h-3.5" />
                                  <span>Unpublish</span>
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Publish</span>
                                </>
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(f)}
                            className="p-1.5 rounded bg-[#1A1A1D] hover:text-red-400 text-white cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {previewMedia && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setPreviewMedia(null)}
        >
          <div
            className="max-w-4xl w-full bg-[#111111] border border-white/15 rounded-xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="font-semibold text-white">{previewMedia.file.title}</p>
              <button
                type="button"
                onClick={() => setPreviewMedia(null)}
                className="text-xs uppercase text-[#FF6A00] cursor-pointer"
              >
                Close
              </button>
            </div>
            {previewMedia.file.mimeType.startsWith('video/') ? (
              <video src={previewMedia.url} controls autoPlay className="w-full max-h-[70vh] rounded" />
            ) : previewMedia.file.mimeType.startsWith('image/') ? (
              <img src={previewMedia.url} alt={previewMedia.file.title} className="w-full max-h-[70vh] object-contain rounded" />
            ) : (
              <a
                href={previewMedia.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block px-4 py-2 bg-[#FF6A00] text-white text-xs font-bold rounded"
              >
                Open File
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
