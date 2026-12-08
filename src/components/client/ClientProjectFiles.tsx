import { useState } from 'react';
import { Download, Play, Image as ImageIcon, FileText } from 'lucide-react';
import type { BookingOrder, ProjectFileRecord } from '../../types';
import { authorizeMediaUrl } from '../../firebase/storage';

interface ClientProjectFilesProps {
  orders: BookingOrder[];
  files: ProjectFileRecord[];
}

const CATEGORIES = [
  'All Files',
  'Preview Videos',
  'Final Edited Videos',
  'Reference Videos',
  'Project Assets',
];

export function ClientProjectFiles({ orders, files }: ClientProjectFilesProps) {
  const [filter, setFilter] = useState('All Files');
  const [activeMedia, setActiveMedia] = useState<{
    url: string;
    file: ProjectFileRecord;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Security guard on UI side (enforced by Firestore rules as well): never show Raw Footage or unpublished admin files
  const publishedVisible = files.filter(
    (f) => f.category !== 'Raw Footage' && (f.uploaderRole === 'client' || f.isPublished)
  );

  const visible =
    filter === 'All Files'
      ? publishedVisible
      : publishedVisible.filter((f) => f.category === filter);

  const openMedia = async (file: ProjectFileRecord, download = false) => {
    setErrorMsg(null);
    try {
      const authorized = await authorizeMediaUrl(file.storageKey);
      if (download && file.allowDownload) {
        const a = document.createElement('a');
        a.href = `${authorized}&download=${encodeURIComponent(file.fileName)}`;
        a.download = file.fileName;
        a.click();
      } else {
        setActiveMedia({ url: authorized, file });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to authorize file playback.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl uppercase text-white">Project Files</h2>
          <p className="text-sm text-[#888888] mt-1">
            Watch published preview cuts, review final edited masters, and download authorized
            deliverables.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 bg-[#111111] border border-white/10 rounded-lg">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                filter === cat ? 'bg-[#FF6A00] text-white' : 'text-[#9A9A9A] hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded bg-red-950/60 border border-red-500/40 text-sm text-red-200">
          {errorMsg}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="p-10 rounded-xl bg-[#111111] border border-white/10 text-center space-y-2">
          <p className="text-base font-semibold text-white">
            No published files in this category yet.
          </p>
          <p className="text-sm text-[#888888]">
            Once our editors publish preview videos or final exports for your order, they will
            appear here immediately.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visible.map((file) => {
            const order = orders.find((o) => o.id === file.bookingId);
            const isVideo = file.mimeType.startsWith('video/');
            const isImage = file.mimeType.startsWith('image/');
            return (
              <article
                key={file.id}
                className="bg-[#111111] border border-white/10 rounded-xl p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#FF9D42]">
                    <span>{file.category}</span>
                    <span className="font-mono-tabular text-[#888888]">
                      {(file.fileSize / (1024 * 1024)).toFixed(2)} MB
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-white">{file.title}</h3>
                  <p className="text-xs text-[#888888]">
                    {order ? `${order.bookingCode} · ${order.projectTitle}` : file.fileName}
                  </p>
                  {file.description && (
                    <p className="text-xs text-[#B4B4B4]">{file.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => openMedia(file, false)}
                    className="flex-1 py-2 px-3 rounded-md bg-[#1B1B1E] hover:bg-[#FF6A00] text-white text-xs font-semibold uppercase tracking-[0.1em] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isVideo ? (
                      <Play className="w-3.5 h-3.5" />
                    ) : isImage ? (
                      <ImageIcon className="w-3.5 h-3.5" />
                    ) : (
                      <FileText className="w-3.5 h-3.5" />
                    )}
                    <span>{isVideo ? 'Play' : 'View'}</span>
                  </button>

                  {file.allowDownload && (
                    <button
                      type="button"
                      onClick={() => openMedia(file, true)}
                      className="py-2 px-3 rounded-md border border-white/15 hover:border-[#FF6A00] text-white text-xs font-semibold uppercase tracking-[0.1em] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#FF6A00]" />
                      <span>Download</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {activeMedia && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setActiveMedia(null)}
        >
          <div
            className="max-w-4xl w-full bg-[#111111] border border-white/15 rounded-xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#FF9D42]">{activeMedia.file.category}</p>
                <h3 className="text-lg font-semibold text-white">{activeMedia.file.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveMedia(null)}
                className="px-3 py-1.5 rounded border border-white/15 text-xs uppercase text-white hover:border-[#FF6A00] cursor-pointer"
              >
                Close
              </button>
            </div>
            {activeMedia.file.mimeType.startsWith('video/') ? (
              <video
                src={activeMedia.url}
                controls
                autoPlay
                className="w-full max-h-[72vh] rounded bg-black"
              />
            ) : activeMedia.file.mimeType.startsWith('image/') ? (
              <img
                src={activeMedia.url}
                alt={activeMedia.file.title}
                className="w-full max-h-[72vh] object-contain rounded bg-black"
              />
            ) : (
              <a
                href={activeMedia.url}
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
