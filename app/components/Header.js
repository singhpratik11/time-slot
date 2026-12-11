"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAdmin } from "./useAdmin";

export default function Header() {
  const { admin, login, logout } = useAdmin();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const menuRef = useRef(null);
  const btnRef = useRef(null);

  // Close the menu on outside click / Escape.
  useEffect(() => {
    if (!menu) return;
    const onDown = (e) => !menuRef.current?.contains(e.target) && setMenu(false);
    const onKey = (e) => e.key === "Escape" && (setMenu(false), btnRef.current?.focus());
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  // Other pages can ask for the sign-in dialog.
  useEffect(() => {
    const open = () => openDialog();
    window.addEventListener("ts-open-login", open);
    return () => window.removeEventListener("ts-open-login", open);
  }, []);

  useEffect(() => {
    if (!dialog) return;
    const onKey = (e) => e.key === "Escape" && closeDialog();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [dialog]);

  function openDialog() {
    setMenu(false);
    setPw("");
    setErr("");
    setDialog(true);
  }
  function closeDialog() {
    setDialog(false);
    btnRef.current?.focus();
  }

  async function submit(e) {
    e.preventDefault();
    if (!pw) return setErr("Enter the admin password.");
    setBusy(true);
    try {
      await login(pw);
      setDialog(false);
      router.push("/admin");
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setMenu(false);
    await logout();
    router.push("/");
  }

  const label = admin ? "Admin" : "Guest";

  return (
    <header className="top">
      <Link href="/" className="brand">
        Time slot
      </Link>

      <div className="profile" ref={menuRef}>
        <button
          ref={btnRef}
          className="who-btn"
          aria-haspopup="menu"
          aria-expanded={menu}
          onClick={() => setMenu((m) => !m)}
          disabled={admin === null}
        >
          <span className={`avatar${admin ? " on" : ""}`} aria-hidden="true">
            {label[0]}
          </span>
          <span>{admin === null ? "…" : label}</span>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>

        {menu && (
          <div className="menu" role="menu">
            <p className="menu-h">Profile</p>
            <button role="menuitemradio" aria-checked={!admin} onClick={admin ? signOut : () => setMenu(false)}>
              <span className="avatar">G</span> Guest
              <small>Vote on counters</small>
            </button>
            <button role="menuitemradio" aria-checked={!!admin} onClick={admin ? () => setMenu(false) : openDialog}>
              <span className="avatar on">A</span> Admin
              <small>{admin ? "Signed in" : "Password required"}</small>
            </button>
            {admin && (
              <>
                <hr />
                <Link role="menuitem" href="/admin" className="menu-link" onClick={() => setMenu(false)}>
                  Manage counters
                </Link>
                <button role="menuitem" className="menu-link" onClick={signOut}>
                  Sign out of admin
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {dialog && (
        <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && closeDialog()}>
          <form className="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-h" onSubmit={submit}>
            <h2 id="dlg-h">Switch to admin</h2>
            <p className="mute small">Admins can create, rename and delete counters.</p>
            <label htmlFor="pw">Admin password</label>
            <input
              id="pw"
              type="password"
              autoFocus
              autoComplete="current-password"
              value={pw}
              onChange={(e) => {
                setPw(e.target.value);
                setErr("");
              }}
            />
            <div className="err">{err}</div>
            <div className="actions">
              <button type="button" className="btn ghost" onClick={closeDialog}>
                Cancel
              </button>
              <button type="submit" className="btn" disabled={busy}>
                {busy ? "Checking…" : "Sign in as admin"}
              </button>
            </div>
          </form>
        </div>
      )}
    </header>
  );
}
