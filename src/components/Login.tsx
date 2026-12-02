import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { errorText } from "./common";

// The whole family shares one Supabase account; the numpad only asks for its password.
// The password itself is never in the app code: Supabase checks it on the server.
// Supabase remembers the session on this device, so the numpad shows only once per device.
export const FAMILY_EMAIL = "family@papi-mami.app";
const LENGTH = 6;
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"];

export function Login({ sb }: { sb: SupabaseClient }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(false);

  function press(k: string) {
    if (busy) return;
    setError("");
    if (k === "del") setCode((c) => c.slice(0, -1));
    else if (k) setCode((c) => (c.length < LENGTH ? c + k : c));
  }

  useEffect(() => {
    if (code.length !== LENGTH) return;
    let cancelled = false;
    (async () => {
      setBusy(true);
      const { error } = await sb.auth.signInWithPassword({ email: FAMILY_EMAIL, password: code });
      if (cancelled) return;
      setBusy(false);
      if (error) {
        setError(/invalid login/i.test(error.message) ? "Sai mật khẩu rồi, thử lại nhé" : errorText(error));
        setShake(true);
        setTimeout(() => setShake(false), 400);
        setCode("");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [code, sb]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") press("del");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="login">
      <div className="pin">
        <div className="logo">papi·mami</div>
        <h1 className="pin-title">Nhập mật khẩu</h1>
        <p className="msg">Chỉ cần nhập một lần, lần sau app tự nhớ.</p>
        <div className={`pin-dots ${shake ? "shake" : ""}`} aria-label={`Đã nhập ${code.length} trên ${LENGTH} số`}>
          {Array.from({ length: LENGTH }, (_, i) => (
            <span key={i} className={`pin-dot ${i < code.length ? "on" : ""}`} />
          ))}
        </div>
        <div className="pin-status" role="status">
          {busy ? <span className="msg"><span className="spinner" /> Đang mở cửa...</span> : error ? <span className="pin-error">{error}</span> : null}
        </div>
        <div className="pin-pad">
          {KEYS.map((k, i) =>
            k === "" ? (
              <span key={i} />
            ) : (
              <button
                key={i}
                className={`pin-key ${k === "del" ? "ghost" : ""}`}
                onClick={() => press(k)}
                disabled={busy}
                aria-label={k === "del" ? "Xóa" : k}
              >
                {k === "del" ? (
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z" /><path d="m12 10 4 4m0-4-4 4" /></svg>
                ) : (
                  k
                )}
              </button>
            ),
          )}
        </div>
      </div>
    </div>
  );
}
