"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { MAX_DAYS, tomorrow, dateRangeLabel, pollDays, tally } from "@/lib/slots";
import { useAdmin, openLogin } from "../components/useAdmin";

async function api(path, opts = {}) {
  const r = await fetch(path, {
    ...opts,
    headers: { "Content-Type": "application/json" },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `The server returned an error (${r.status}). Check the server logs, then try again.`);
  return j;
}

function Fields({ v, set, idp }) {
  return (
    <div className="fields">
      <div className="f-name">
        <label htmlFor={`${idp}-name`}>Counter name</label>
        <input
          id={`${idp}-name`}
          type="text"
          maxLength={60}
          value={v.name}
          onChange={(e) => set({ ...v, name: e.target.value })}
        />
      </div>
      <div>
        <label htmlFor={`${idp}-start`}>First day</label>
        <input id={`${idp}-start`} type="date" value={v.startDate} onChange={(e) => set({ ...v, startDate: e.target.value })} />
      </div>
      <div>
        <label htmlFor={`${idp}-days`}>Days</label>
        <input
          id={`${idp}-days`}
          type="number"
          min={1}
          max={MAX_DAYS}
          value={v.days}
          onChange={(e) => set({ ...v, days: e.target.value })}
        />
      </div>
    </div>
  );
}

function CounterRow({ p, onChanged }) {
  const [v, setV] = useState({ name: p.name, startDate: p.startDate, days: p.days });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [confirm, setConfirm] = useState(null); // "reset" | "delete"
  const [busy, setBusy] = useState(false);
  const days = pollDays(p.startDate, p.days);
  const t = tally(p.votes, new Set(days.map((d) => d.id)));
  const dirty = v.name !== p.name || v.startDate !== p.startDate || String(v.days) !== String(p.days);
  const link = typeof window !== "undefined" ? `${window.location.origin}/c/${p.id}` : `/c/${p.id}`;

  const run = async (fn, okMsg) => {
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      await fn();
      setMsg(okMsg);
      setConfirm(null);
      onChanged();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-row">
      <Fields v={v} set={(x) => (setV(x), setMsg(""))} idp={p.id} />
      <p className="mute small" style={{ margin: "8px 0 0" }}>
        {dateRangeLabel(p.startDate, p.days)} · {t.people} {t.people === 1 ? "person" : "people"} voted
      </p>
      <div className="row-actions">
        <button
          className="btn sm"
          disabled={!dirty || busy}
          onClick={() => run(() => api(`/api/polls/${p.id}`, { method: "PATCH", body: { ...v, days: Number(v.days) } }), "Saved.")}
        >
          Save changes
        </button>
        <Link className="btn sm ghost" href={`/c/${p.id}`} style={{ display: "inline-grid", placeItems: "center" }}>
          Open
        </Link>
        <button
          className="btn sm ghost"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setMsg("Link copied.");
            } catch {
              setMsg(`Link: ${link}`);
            }
          }}
        >
          Copy link
        </button>
        <button className="btn sm ghost" onClick={() => setConfirm("reset")} disabled={!t.people}>
          Reset votes
        </button>
        <button className="btn sm danger ghost" onClick={() => setConfirm("delete")}>
          Delete
        </button>
        <span className="ok" role="status">{msg}</span>
      </div>
      {confirm && (
        <div className="confirm">
          <span>
            {confirm === "reset"
              ? `Clear all ${t.people} votes on “${p.name}”?`
              : `Delete “${p.name}” and all its votes? This can't be undone.`}
          </span>
          <button className="btn sm ghost" onClick={() => setConfirm(null)}>Keep it</button>
          <button
            className="btn sm danger"
            disabled={busy}
            onClick={() =>
              confirm === "reset"
                ? run(() => api(`/api/polls/${p.id}`, { method: "PATCH", body: { resetVotes: true } }), "Votes cleared.")
                : run(() => api(`/api/polls/${p.id}`, { method: "DELETE" }), "")
            }
          >
            {confirm === "reset" ? "Clear votes" : `Delete ${p.name}`}
          </button>
        </div>
      )}
      <div className="err">{err}</div>
    </div>
  );
}

export default function AdminPage() {
  const { admin } = useAdmin();
  const [polls, setPolls] = useState(null);
  const [storage, setStorage] = useState(null);
  const [draft, setDraft] = useState({ name: "", startDate: "", days: 2 });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => setDraft((d) => ({ ...d, startDate: d.startDate || tomorrow() })), []);

  const load = useCallback(async () => {
    try {
      const j = await api("/api/polls");
      setPolls(j.polls || []);
      setStorage(j.storage || null);
    } catch (e) {
      setErr(e.message);
    }
  }, []);
  useEffect(() => {
    if (admin) load();
  }, [admin, load]);

  if (admin === null) return <main className="wrap"><p className="mute">Checking access…</p></main>;
  if (!admin)
    return (
      <main className="wrap">
        <h1>Admin only</h1>
        <p className="mute">Switch to the admin profile (top right) to create and manage counters.</p>
        <button className="btn" onClick={openLogin}>Switch to admin</button>
      </main>
    );

  const create = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await api("/api/polls", { method: "POST", body: { ...draft, days: Number(draft.days) } });
      setDraft({ name: "", startDate: tomorrow(), days: 2 });
      load();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="wrap">
      <h1>Manage counters</h1>
      <p className="mute">Create a counter for each meeting you need to schedule, then share its link.</p>

      {storage && !storage.ok && (
        <div className="warn" role="alert">
          <b>No database connected.</b> Counters and votes can&apos;t be saved on this deployment. In Vercel, open the
          project&apos;s <b>Storage</b> tab, add <b>Upstash Redis</b>, connect it to this project, then redeploy.
        </div>
      )}

      <form className="panel" onSubmit={create}>
        <h2>New counter</h2>
        <Fields v={draft} set={(x) => (setDraft(x), setErr(""))} idp="new" />
        <div className="actions">
          <button className="btn" type="submit" disabled={busy}>{busy ? "Creating…" : "Create counter"}</button>
        </div>
        <div className="err">{err}</div>
      </form>

      <h2>Your counters{polls ? ` (${polls.length})` : ""}</h2>
      {polls === null && <p className="mute">Loading…</p>}
      {polls?.length === 0 && <div className="empty">No counters yet. Create your first one above.</div>}
      {polls?.map((p) => (
        <CounterRow key={p.id} p={p} onChanged={load} />
      ))}
    </main>
  );
}
