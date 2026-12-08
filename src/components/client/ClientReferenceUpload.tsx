import { useState } from 'react';
import { Upload, Trash2, CheckCircle2, FileText, Film, Image as ImageIcon, Music, Loader2, Eye } from 'lucide-react';
import {
  CLIENT_REFERENCE_CATEGORIES,
  type BookingOrder,
  type FileCategory,
  type ProjectFileRecord,
} from '../../types';
import {
  createProjectFileRecord,
  deleteProjectFileRecord,
} from '../../firebase/firestore';
import {
  authorizeMediaUrl,
  deleteStoredMedia,
  uploadFileWithProgress,
  validateProjectFile,
} from '../../firebase/storage';

interface ClientReferenceUploadProps {
  clientUid: string;
  orders: BookingOrder[];
  referenceFiles: ProjectFileRecord[];
}

export function ClientReferenceUpload({
  clientUid,
  orders,
  referenceFiles,
}: ClientReferenceUploadProps) {
  const [selectedBookingId, setSelectedBookingId] = useState(orders[0]?.id || '');
  const [category, setCategory] = useState<FileCategory>('Reference Videos');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [queuedFiles, setQueuedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<{ url: string; mime: string; name: string } | null>(null);

  const activeBookingId = selectedBookingId || orders[0]?.id || '';

  const handleSelectFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const chosen = Array.from(e.target.files || []);
    for (const f of chosen) {
      const err = validateProjectFile(f);
      if (err) {
        setErrorMsg(`${f.name}: ${err}`);
        return;
      }
    }
    setQueuedFiles(chosen);
  };

  const handleUploadAll = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMessage(null);

    if (!activeBookingId) {
      setErrorMsg('Please select a project order first.');
      return;
    }
    if (queuedFiles.length === 0) {
      setErrorMsg('Please choose one or more reference files to upload.');
      return;
    }

    setUploading(true);
    try {
      for (let i = 0; i < queuedFiles.length; i++) {
        const file = queuedFiles[i];
        const uploaded = await uploadFileWithProgress(file, {
          onProgress: (pct) => setProgress(Math.round(((i + pct / 100) / queuedFiles.length) * 100)),
        });

        await createProjectFileRecord({
          bookingId: activeBookingId,
          clientUid,
          uploadedByUid: clientUid,
          uploaderRole: 'client',
          category,
          title: title.trim() ? `${title.trim()} (${file.name})` : file.name,
          description: description.trim(),
          fileName: uploaded.fileName,
          mimeType: uploaded.mimeType,
          fileSize: uploaded.fileSize,
          storageKey: uploaded.storageKey,
          isPublished: true,
          allowDownload: true,
        });
      }

      setStatusMessage(
        `${queuedFiles.length} reference file(s) uploaded securely and shared with our producers.`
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

  const handlePreview = async (item: ProjectFileRecord) => {
    try {
      const url = await authorizeMediaUrl(item.storageKey);
      setPreviewUrl({ url, mime: item.mimeType, name: item.fileName });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to open file preview.');
    }
  };

  const handleDelete = async (item: ProjectFileRecord) => {
    try {
      await deleteProjectFileRecord(item.id);
      await deleteStoredMedia(item.storageKey);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete file.');
    }
  };

  const clientUploadedOnly = referenceFiles.filter((f) => f.uploaderRole === 'client');

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl uppercase text-white">Upload References</h2>
        <p className="text-sm text-[#888888] mt-1">
          Attach reference videos, inspiration photography, audio stems, or creative briefs directly
          to a specific project order.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="p-8 rounded-xl bg-[#111111] border border-white/10 text-sm text-[#A8A8A8]">
          Create a project booking first so your reference uploads can be attached to an active
          order.
        </div>
      ) : (
        <form
          onSubmit={handleUploadAll}
          className="bg-[#111111] border border-white/10 rounded-xl p-6 space-y-5"
        >
          {errorMsg && (
            <div className="p-3.5 rounded bg-red-950/60 border border-red-500/40 text-sm text-red-200">
              {errorMsg}
            </div>
          )}
          {statusMessage && (
            <div className="p-3.5 rounded bg-emerald-950/60 border border-emerald-500/40 text-sm text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
                Target Project / Order
              </span>
              <select
                value={activeBookingId}
                onChange={(e) => setSelectedBookingId(e.target.value)}
                className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
              >
                {orders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.bookingCode} — {o.projectTitle}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
                Reference Category
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FileCategory)}
                className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
              >
                {CLIENT_REFERENCE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
                Reference Title (Optional)
              </span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Moodboard Cut / Color Tone"
                className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs uppercase tracking-[0.12em] text-[#A8A8A8]">
                Notes for Editor
              </span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Specific pacing, shot, or audio notes"
                className="w-full px-4 py-2.5 rounded-md bg-[#080808] border border-white/15 focus:border-[#FF6A00] focus:outline-none text-sm text-white"
              />
            </label>
          </div>

          <label className="block p-6 rounded-lg bg-[#080808] border border-dashed border-white/20 hover:border-[#FF6A00] transition-colors cursor-pointer text-center space-y-2">
            <Upload className="w-6 h-6 text-[#FF6A00] mx-auto" />
            <p className="text-sm text-white font-medium">
              {queuedFiles.length > 0
                ? `${queuedFiles.length} file(s) selected: ${queuedFiles.map((f) => f.name).join(', ')}`
                : 'Select one or multiple reference files (Video, Image, Audio, PDF · max 100 MB each)'}
            </p>
            <input
              type="file"
              multiple
              onChange={handleSelectFiles}
              accept="video/*,image/*,audio/*,.pdf,.doc,.docx,.txt"
              className="sr-only"
            />
          </label>

          {uploading && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono-tabular text-[#FF9D42]">
                <span>Uploading securely...</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 w-full bg-[#080808] rounded-full overflow-hidden">
                <div className="h-full bg-[#FF6A00] transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={uploading}
            className="px-6 py-3 bg-[#FF6A00] hover:bg-[#FF9D42] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-[0.14em] rounded-md transition-colors inline-flex items-center gap-2 cursor-pointer"
          >
            {uploading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{uploading ? 'UPLOADING...' : 'UPLOAD REFERENCES'}</span>
          </button>
        </form>
      )}

      {/* Uploaded Client References List */}
      <div className="space-y-4">
        <h3 className="font-display text-2xl uppercase text-white">Your Uploaded References</h3>
        {clientUploadedOnly.length === 0 ? (
          <p className="text-sm text-[#888888]">No reference files uploaded yet.</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {clientUploadedOnly.map((item) => {
              const Icon = item.mimeType.startsWith('video/')
                ? Film
                : item.mimeType.startsWith('image/')
                ? ImageIcon
                : item.mimeType.startsWith('audio/')
                ? Music
                : FileText;
              const matchedOrder = orders.find((o) => o.id === item.bookingId);
              return (
                <article
                  key={item.id}
                  className="p-4 rounded-xl bg-[#111111] border border-white/10 flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-[#1A1A1D] border border-white/10 flex items-center justify-center text-[#FF6A00] shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-semibold text-white truncate">{item.title}</p>
                      <p className="text-xs text-[#888888] truncate">
                        {item.category} · {matchedOrder?.bookingCode || 'Order'} ·{' '}
                        <span className="font-mono-tabular">
                          {(item.fileSize / (1024 * 1024)).toFixed(2)} MB
                        </span>
                      </p>
                      {item.description && (
                        <p className="text-xs text-[#A8A8A8]">{item.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handlePreview(item)}
                      aria-label="Preview file"
                      className="p-2 rounded bg-[#1A1A1D] hover:text-[#FF6A00] text-white/80 cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      aria-label="Delete reference file"
                      className="p-2 rounded bg-[#1A1A1D] hover:text-red-400 text-white/80 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {previewUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setPreviewUrl(null)}
        >
          <div
            className="max-w-3xl w-full bg-[#111111] border border-white/15 rounded-xl p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-white truncate">{previewUrl.name}</p>
              <button
                type="button"
                onClick={() => setPreviewUrl(null)}
                className="text-xs uppercase tracking-[0.14em] text-[#FF6A00] cursor-pointer"
              >
                Close
              </button>
            </div>
            {previewUrl.mime.startsWith('video/') ? (
              <video src={previewUrl.url} controls autoPlay className="w-full max-h-[70vh] rounded" />
            ) : previewUrl.mime.startsWith('image/') ? (
              <img src={previewUrl.url} alt={previewUrl.name} className="w-full max-h-[70vh] object-contain rounded" />
            ) : previewUrl.mime.startsWith('audio/') ? (
              <audio src={previewUrl.url} controls autoPlay className="w-full" />
            ) : (
              <a
                href={previewUrl.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block px-4 py-2 bg-[#FF6A00] text-white text-xs font-bold rounded"
              >
                Open Document
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
