import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { errorText } from "./common";

export function Login({ sb }: { sb: SupabaseClient }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const redirectTo = window.location.origin + import.meta.env.BASE_URL;

  async function sendLink() {
    setBusy(true);
    setError("");
    const { error } = await sb.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: redirectTo } });
    setBusy(false);
    if (error) setError(errorText(error));
    else setSent(true);
  }

  async function google() {
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
    if (error) setError(errorText(error));
  }

  return (
    <div className="login">
      <div className="modal" style={{ maxWidth: 400 }}>
        <div>
          <div className="logo">papi·mami</div>
          <h1 style={{ fontSize: 28, fontWeight: 300, marginTop: 16 }}>Chào mừng về nhà</h1>
          <p className="msg" style={{ marginTop: 6 }}>Chỉ Papi và Mami đăng nhập được. Đăng nhập một lần, app sẽ nhớ trên điện thoại này.</p>
        </div>
        {error && <div className="error">{error}</div>}
        {sent ? (
          <div className="banner">Đã gửi link đăng nhập tới <b>{email}</b>. Mở email trên chính điện thoại này và bấm vào link nhé.</div>
        ) : (
          <>
            <button className="btn" style={{ minHeight: 50 }} onClick={google}>Đăng nhập bằng Google</button>
            <div className="form">
              <div className="field">
                <label htmlFor="lg-email">Hoặc nhận link qua email</label>
                <input id="lg-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@cua-ban.com" />
              </div>
            </div>
            <button className="btn dark" style={{ minHeight: 50 }} onClick={sendLink} disabled={busy || !email.includes("@")}>
              {busy ? "Đang gửi..." : "Gửi link đăng nhập"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
