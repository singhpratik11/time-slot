"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PARTS, pollDays, slotKey, rangeLabel, hourLabel, voterId, tally } from "@/lib/slots";

const STEPS = [
  ["home", "Consensus"],
  ["name", "Name"],
  ["day", "Day"],
  ["part", "Time of day"],
  ["slot", "Hours"],
];
const POLL_MS = 5000;
const NAME_KEY = "ts-name";
const picksKey = (id) => `ts-picks:${id}`;

export default function CounterPage() {
  const { id } = useParams();
  const [poll, setPoll] = useState(null);
  const [votes, setVotes] = useState({});
  const [missing, setMissing] = useState(false);
  const [loadErr, setLoadErr] = useState("");
  const [view, setView] = useState("home");
  const [name, setName] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [nameErr, setNameErr] = useState("");
  const [mine, setMine] = useState(() => new Set());
  const [day, setDay] = useState(null);
  const [part, setPart] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState("");
  const restored = useRef(false);
  const headRef = useRef(null);

  // Restore this browser's name and unsaved picks for this counter.
  useEffect(() => {
    try {
      setName(localStorage.getItem(NAME_KEY) || "");
      setMine(new Set(JSON.parse(localStorage.getItem(picksKey(id)) || "[]")));
    } catch {}
    restored.current = true;
  }, [id]);

  useEffect(() => {
    if (!restored.current) return;
    try {
      localStorage.setItem(NAME_KEY, name);
      localStorage.setItem(picksKey(id), JSON.stringify([...mine]));
    } catch {}
  }, [id, name, mine]);

  const load = useCallback(async () => {
    try {
      const r = await fetch(`/api/polls/${encodeURIComponent(id)}`, { cache: "no-store" });
      if (r.status === 404) return setMissing(true);
      if (!r.ok) throw new Error();
      const j = await r.json();
      setPoll(j.poll);
      setVotes(j.votes || {});
      setLoadErr("");
    } catch {
      setLoadErr("Can't reach the server right now. Retrying…");
    }
  }, [id]);

  useEffect(() => {
    load();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (view !== "home") headRef.current?.focus({ preventScroll: true });
  }, [view]);

  const days = useMemo(() => (poll ? pollDays(poll.startDate, poll.days) : []), [poll]);
  const dayIds = useMemo(() => new Set(days.map((d) => d.id)), [days]);
  const { counts, who, ranked, people } = useMemo(() => tally(votes, dayIds), [votes, dayIds]);

  if (missing)
    return (
      <main className="wrap">
        <Link href="/" className="back">← All counters</Link>
        <h1>Counter not found</h1>
        <p className="mute">It may have been deleted. Pick another one from the list.</p>
        <Link href="/" className="btn" style={{ display: "inline-grid", placeItems: "center" }}>
          See all counters
        </Link>
      </main>
    );

  const best = ranked[0];
  const max = Math.max(1, ...Object.values(counts));
  const savedMine = new Set(votes[voterId(name)]?.slots || []);
  const slotText = (k) => {
    const d = days.find((x) => x.id === k.slice(0, 10));
    return `${d ? d.short : k.slice(0, 10)} ${rangeLabel(+k.slice(11))}`;
  };
  const toggle = (k) =>
    setMine((s) => {
      const n = new Set(s);
      n.has(k) ? n.delete(k) : n.add(k);
      return n;
    });

  const submitName = () => {
    const v = nameInput.trim();
    if (!v) return setNameErr("Add your name so others can see who is free.");
    if (voterId(v) !== voterId(name) || !mine.size) setMine(new Set(votes[voterId(v)]?.slots || []));
    setName(v);
    setNameErr("");
    setView("day");
  };

  const save = async () => {
    setSaving(true);
    setSaveErr("");
    try {
      const slots = [...mine].filter((k) => dayIds.has(k.slice(0, 10)));
      const r = await fetch(`/api/polls/${encodeURIComponent(id)}/votes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, slots }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error);
      setVotes(j.votes || {});
      setView("home");
    } catch (e) {
      setSaveErr(`${e.message || "Your picks could not be saved just now."} They're kept here; try Save again.`);
    } finally {
      setSaving(false);
    }
  };

  const stepIdx = STEPS.findIndex(([v]) => v === view);
  const curDay = days.find((d) => d.id === day);
  const curPart = PARTS.find((p) => p.id === part);
  const countIn = (pred) => [...mine].filter(pred).length;

  return (
    <main className="wrap">
      <Link href="/" className="back">← All counters</Link>
      <h1>{poll ? poll.name : "Loading…"}</h1>
      <p className="mute">
        Pick the hours that work for you
        {days.length ? ` between ${days[0].weekday}, ${days[0].date} and ${days.at(-1).weekday}, ${days.at(-1).date}` : ""}.
        Everyone&apos;s picks add up to the consensus below.
      </p>
      <ol className="steps">
        {STEPS.map(([v, label], i) => (
          <li key={v} className={i === stepIdx ? "on" : i < stepIdx ? "done" : ""}>
            {label}
          </li>
        ))}
      </ol>

      {view === "home" && (
        <section>
          <div className="hero">
            {!poll ? (
              <>
                <div className="k">Loading the latest picks…</div>
                <div className="big">&nbsp;</div>
              </>
            ) : best ? (
              <>
                <div className="k">
                  Current best time · {counts[best]} of {people} {people === 1 ? "person" : "people"} free
                </div>
                <div className="big">{slotText(best)}</div>
                <div className="who">{who[best].join(", ")}</div>
              </>
            ) : (
              <>
                <div className="k">No consensus yet</div>
                <div className="big">Be the first</div>
                <div className="who">Add your hours to start the count.</div>
              </>
            )}
          </div>

          {poll && !ranked.length && (
            <div className="empty">Nobody has picked a time yet. The best slot will appear here as soon as someone does.</div>
          )}
          {ranked.length > 0 &&
            days.map((d) => {
              const rows = ranked.filter((k) => k.startsWith(d.id)).sort();
              return (
                <div key={d.id}>
                  <div className="day">
                    {d.weekday}, {d.date}
                  </div>
                  {!rows.length && <p className="mute small">No picks yet.</p>}
                  {rows.map((k) => (
                    <div key={k} className={`row${savedMine.has(k) ? " mine" : ""}`} title={who[k].join(", ")}>
                      <span className="t">{rangeLabel(+k.slice(11))}</span>
                      <span className="bar">
                        <i style={{ width: `${(counts[k] / max) * 100}%` }} />
                      </span>
                      <span className="n">{counts[k]}</span>
                    </div>
                  ))}
                </div>
              );
            })}

          <div className="actions">
            <button
              className="btn"
              disabled={!poll}
              onClick={() => {
                setNameInput(name);
                setView("name");
              }}
            >
              {savedMine.size ? "Change my availability" : "Add my availability"}
            </button>
          </div>
        </section>
      )}

      {view === "name" && (
        <section>
          <h2 ref={headRef} tabIndex={-1}>Who are you?</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitName();
            }}
          >
            <label htmlFor="nm">Your name</label>
            <input
              id="nm"
              type="text"
              autoComplete="name"
              maxLength={40}
              autoFocus
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                setNameErr("");
              }}
            />
            <div className="err">{nameErr}</div>
            <div className="actions">
              <button type="button" className="btn ghost" onClick={() => setView("home")}>Back</button>
              <button type="submit" className="btn">Continue</button>
            </div>
          </form>
        </section>
      )}

      {view === "day" && (
        <section>
          <h2 ref={headRef} tabIndex={-1}>Which day works?</h2>
          <div className="grid">
            {days.map((d) => {
              const n = countIn((k) => k.startsWith(d.id));
              return (
                <button
                  key={d.id}
                  className="opt"
                  aria-pressed={day === d.id}
                  onClick={() => {
                    setDay(d.id);
                    setPart(null);
                    setView("part");
                  }}
                >
                  <b>{d.weekday}</b>
                  <span>
                    {d.date}
                    {n ? ` · ${n} picked` : ""}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="actions">
            <button className="btn ghost" onClick={() => setView("name")}>Back</button>
            {mine.size > 0 && (
              <button className="btn" onClick={save} disabled={saving}>
                {saving ? "Saving…" : `Save my ${mine.size} ${mine.size === 1 ? "pick" : "picks"}`}
              </button>
            )}
          </div>
          <div className="err">{saveErr}</div>
        </section>
      )}

      {view === "part" && curDay && (
        <section>
          <h2 ref={headRef} tabIndex={-1}>{curDay.weekday}: what time of day?</h2>
          <div className="grid">
            {PARTS.map((p) => {
              const n = countIn((k) => k.startsWith(day) && +k.slice(11) >= p.from && +k.slice(11) < p.to);
              return (
                <button
                  key={p.id}
                  className="opt"
                  aria-pressed={part === p.id}
                  onClick={() => {
                    setPart(p.id);
                    setView("slot");
                  }}
                >
                  <b>{p.name}</b>
                  <span>
                    {hourLabel(p.from)}–{hourLabel(p.to)}
                    {n ? ` · ${n} picked` : ""}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="actions">
            <button className="btn ghost" onClick={() => setView("day")}>Back</button>
          </div>
        </section>
      )}

      {view === "slot" && curDay && curPart && (
        <section>
          <h2 ref={headRef} tabIndex={-1}>
            {curDay.weekday} {curPart.name.toLowerCase()}: pick your hours
          </h2>
          <p className="mute small">Tap every hour you can make. Tap again to remove it.</p>
          <div className="grid">
            {Array.from({ length: curPart.to - curPart.from }, (_, i) => curPart.from + i).map((h) => {
              const k = slotKey(day, h);
              const n = counts[k] || 0;
              return (
                <button key={k} className="opt" aria-pressed={mine.has(k)} onClick={() => toggle(k)}>
                  <b>{rangeLabel(h)}</b>
                  <span>{n ? `${n} free so far` : "No one yet"}</span>
                </button>
              );
            })}
          </div>
          {mine.size > 0 && (
            <>
              <p className="small mute" style={{ marginTop: 16 }}>Your picks ({mine.size})</p>
              <div className="chips">
                {[...mine].sort().map((k) => (
                  <span key={k} className="chip">{slotText(k)}</span>
                ))}
              </div>
            </>
          )}
          <div className="actions">
            <button className="btn ghost" onClick={() => setView("part")}>Back</button>
            <button className="btn ghost" onClick={() => setView("day")}>Add another time</button>
            <button className="btn" onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save my availability"}
            </button>
          </div>
          <div className="err">{saveErr}</div>
        </section>
      )}

      <p className="status">
        {loadErr ||
          (poll
            ? `${people} ${people === 1 ? "person has" : "people have"} voted. Updates every few seconds.`
            : "Connecting…")}
      </p>
    </main>
  );
}
