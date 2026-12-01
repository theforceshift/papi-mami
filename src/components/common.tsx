import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Store } from "../lib/store";

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Đóng">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Shows a stored photo (Supabase path or local ref), resolving its URL lazily. */
export function Photo({ store, refId, className, alt }: { store: Store; refId: string; className?: string; alt: string }) {
  const [src, setSrc] = useState<string>(refId.startsWith("blob:") || refId.startsWith("data:") ? refId : "");
  useEffect(() => {
    if (refId.startsWith("blob:") || refId.startsWith("data:")) return setSrc(refId);
    let alive = true;
    store.photoUrl(refId).then((u) => alive && setSrc(u)).catch(() => {});
    return () => {
      alive = false;
    };
  }, [refId, store]);
  return src ? <img src={src} className={className} alt={alt} loading="lazy" /> : <span className={className} aria-label={alt} />;
}

export function CameraIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 7h3l2-3h6l2 3h3v13H4Z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  );
}

export function ImageIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="m21 16-5-5-8 8" />
    </svg>
  );
}

/** Hidden file input + trigger. `capture` opens the camera directly on phones. */
export function useFilePicker(onFiles: (files: File[]) => void, opts: { multiple?: boolean; capture?: boolean } = {}) {
  const ref = useRef<HTMLInputElement>(null);
  const input = (
    <input
      ref={ref}
      className="hidden-input"
      type="file"
      accept="image/*"
      multiple={opts.multiple}
      {...(opts.capture ? { capture: "environment" } : {})}
      onChange={(e) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = "";
        if (files.length) onFiles(files);
      }}
    />
  );
  return { input, open: () => ref.current?.click() };
}

export function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
