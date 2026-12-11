"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { pollDays, dateRangeLabel, tally, rangeLabel } from "@/lib/slots";
import { useAdmin, openLogin } from "./components/useAdmin";

export default function Home() {
  const [polls, setPolls] = useState(null);
  const [err, setErr] = useState("");
  const { admin } = useAdmin();

  useEffect(() => {
    let live = true;
    const load = async () => {
      try {
        const r = await fetch("/api/polls", { cache: "no-store" });
        if (!r.ok) throw new Error();
        const j = await r.json();
        if (live) {
          setPolls(j.polls || []);
          setErr("");
        }
      } catch {
        if (live) setErr("Can't reach the server right now. Retrying…");
      }
    };
    load();
    const t = setInterval(load, 10000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, []);

  return (
    <main className="wrap">
      <h1>Pick a counter</h1>
      <p className="mute">Each counter is one meeting to schedule. Open one to add the hours that work for you.</p>

      {polls === null && !err && <p className="mute">Loading counters…</p>}
      {err && <p className="err">{err}</p>}

      {polls?.length === 0 && (
        <div className="empty" style={{ marginTop: 18 }}>
          <p>No counters yet.</p>
          {admin ? (
            <Link className="btn" href="/admin" style={{ display: "inline-grid", placeItems: "center" }}>
              Create a counter
            </Link>
          ) : (
            <button className="btn ghost" onClick={openLogin}>
              Switch to admin to create one
            </button>
          )}
        </div>
      )}

      {polls?.length > 0 && (
        <div className="cards">
          {polls.map((p) => {
            const days = pollDays(p.startDate, p.days);
            const t = tally(p.votes, new Set(days.map((d) => d.id)));
            const best = t.ranked[0];
            const bestDay = best && days.find((d) => d.id === best.slice(0, 10));
            return (
              <Link key={p.id} href={`/c/${p.id}`} className="card">
                <h3>{p.name}</h3>
                <div className="mute small">
                  {dateRangeLabel(p.startDate, p.days)} · {t.people} {t.people === 1 ? "person" : "people"} voted
                </div>
                <div className="best">
                  {best
                    ? `Best so far: ${bestDay.short} ${rangeLabel(+best.slice(11))} (${t.counts[best]} free)`
                    : "No picks yet"}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
