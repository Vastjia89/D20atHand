import { useEffect, useMemo, useState } from "react";
import { useApp } from "../../app/providers/useApp";
import type {
  AbilityKey,
  NpcAttitude,
  RosterEntity,
  RosterEntityType,
} from "../../app/state/app.types";

const API_BASE = "https://www.dnd5eapi.co/api";

// ===== Utils =====
function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}
function isRosterType(v: string): v is RosterEntityType {
  return v === "pc" || v === "npc" || v === "mob";
}
function rollD20(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return (buf[0] % 20) + 1;
}
function abilityMod(score: number) {
  return Math.floor((score - 10) / 2);
}
function avgHitDie(hitDie: number) {
  return Math.floor(hitDie / 2) + 1;
}

// ===== API Types (minimi) =====
type ApiListItem = { index: string; name: string; url: string };
type ApiListResponse = { count: number; results: ApiListItem[] };

type ClassDetail = {
  index: string;
  name: string;
  hit_die: number;
  saving_throws: Array<{ index: string; name: string }>;
  spellcasting?: {
    spellcasting_ability: { index: string; name: string };
  };
};

async function fetchList(path: string, signal?: AbortSignal): Promise<ApiListItem[]> {
  const res = await fetch(`${API_BASE}${path}`, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${path}`);
  const data = (await res.json()) as ApiListResponse;
  return data.results ?? [];
}

export default function RosterPage() {
  const { state, dispatch } = useApp();
  const rosterEntities = state.roster?.entities;

  // ===== Create form base =====
  const [type, setType] = useState<RosterEntityType>("pc");
  const [name, setName] = useState("");

  const [level, setLevel] = useState(1);
  const [cr, setCr] = useState<number>(1);

  const [hpMax, setHpMax] = useState(10);
  const [hpCurrent, setHpCurrent] = useState<number>(10);
  const [ac, setAc] = useState<number>(13);
  const [walk, setWalk] = useState<number>(30);
  const [initiativeBonus, setInitiativeBonus] = useState(0);

  const [alignment, setAlignment] = useState("");
  const [race, setRace] = useState("");
  const [className, setClassName] = useState("");
  const [background, setBackground] = useState("");

  const [abilities, setAbilities] = useState<Record<AbilityKey, number>>({
    str: 10,
    dex: 10,
    con: 10,
    int: 10,
    wis: 10,
    cha: 10,
  });

  const [notes, setNotes] = useState("");
  const [query, setQuery] = useState("");

  // ===== NPC Quick Block =====
  const [role, setRole] = useState("");
  const [attitude, setAttitude] = useState<NpcAttitude>("neutral");
  const [goal, setGoal] = useState("");
  const [hook, setHook] = useState("");
  const [quirk, setQuirk] = useState("");
  const [secret, setSecret] = useState("");
  const [attackBonus, setAttackBonus] = useState<number>(0);
  const [damageNote, setDamageNote] = useState("");
  const [abilitiesNote, setAbilitiesNote] = useState("");

  // ===== Lists from API (races/alignments/backgrounds) =====
  const [races, setRaces] = useState<ApiListItem[]>([]);
  const [alignments, setAlignments] = useState<ApiListItem[]>([]);
  const [backgrounds, setBackgrounds] = useState<ApiListItem[]>([]);
  const [metaError, setMetaError] = useState<string>("");

  useEffect(() => {
    const ctrl = new AbortController();

    async function loadMeta() {
      try {
        setMetaError("");

        const [r, a] = await Promise.all([
          fetchList("/races", ctrl.signal),
          fetchList("/alignments", ctrl.signal),
        ]);

        setRaces(r);
        setAlignments(a);

        // Backgrounds: alcuni mirror/varianti potrebbero non averlo.
        try {
          const b = await fetchList("/backgrounds", ctrl.signal);
          setBackgrounds(b);
        } catch {
          setBackgrounds([]);
        }
      } catch (e) {
        if (ctrl.signal.aborted) return;
        setMetaError(e instanceof Error ? e.message : "Failed to load meta lists");
      }
    }

    loadMeta();
    return () => ctrl.abort();
  }, []);

  // ===== Class API state =====
  const [classIndex, setClassIndex] = useState<string>("");
  const [classes, setClasses] = useState<ApiListItem[]>([]);
  const [classLoading, setClassLoading] = useState(false);
  const [classError, setClassError] = useState<string>("");
  const [classDetail, setClassDetail] = useState<ClassDetail | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();

    async function loadClasses() {
      try {
        setClassError("");
        const list = await fetchList("/classes", ctrl.signal);
        setClasses(list);
      } catch (e) {
        if (ctrl.signal.aborted) return;
        setClassError(e instanceof Error ? e.message : "Failed to load classes");
      }
    }

    loadClasses();
    return () => ctrl.abort();
  }, []);

  useEffect(() => {
    if (!classIndex) {
      setClassDetail(null);
      return;
    }

    const ctrl = new AbortController();

    async function loadDetail() {
      try {
        setClassLoading(true);
        setClassError("");
        const res = await fetch(`${API_BASE}/classes/${classIndex}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as ClassDetail;
        setClassDetail(data);
        setClassName(data.name ?? "");
      } catch (e) {
        if (ctrl.signal.aborted) return;
        setClassError(e instanceof Error ? e.message : "Failed to load class detail");
        setClassDetail(null);
      } finally {
        if (!ctrl.signal.aborted) setClassLoading(false);
      }
    }

    loadDetail();
    return () => ctrl.abort();
  }, [classIndex]);

  function setAbility(key: AbilityKey, value: number) {
    // NB: così puoi anche cancellare temporaneamente il campo mentre scrivi
    if (Number.isNaN(value)) return;
    setAbilities((prev) => ({ ...prev, [key]: clamp(value, 1, 30) }));
  }

  // ===== Derived class-based helpers =====
  const conMod = useMemo(() => abilityMod(abilities.con), [abilities.con]);

  const suggestedHp = useMemo(() => {
    if (!classDetail) return null;
    const lvl = clamp(Number(level) || 1, 1, 20);
    const d = classDetail.hit_die;
    const base = d + (lvl - 1) * avgHitDie(d);
    const total = base + conMod * lvl;
    return clamp(total, 1, 9999);
  }, [classDetail, level, conMod]);

  const savingThrows = useMemo(() => {
    if (!classDetail) return [];
    return classDetail.saving_throws?.map((s) => s.name) ?? [];
  }, [classDetail]);

  const spellcastingAbility = useMemo(() => {
    return classDetail?.spellcasting?.spellcasting_ability?.name ?? null;
  }, [classDetail]);

  // ===== Filter roster =====
  const filtered = useMemo(() => {
    const list = rosterEntities ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((x) => x.name.toLowerCase().includes(q));
  }, [rosterEntities, query]);

  // ===== Actions =====
  function addToRoster() {
    const trimmed = name.trim();
    if (!trimmed) return;

    const maxHp = clamp(Number(hpMax) || 1, 1, 9999);
    const curHp = clamp(Number(hpCurrent) || maxHp, 0, maxHp);

    const entity: RosterEntity = {
      id: crypto.randomUUID(),
      type,
      name: trimmed,

      level: type !== "mob" ? clamp(Number(level) || 1, 1, 20) : undefined,
      cr: type === "mob" ? Math.max(0, Number(cr) || 0) : undefined,

      hpMax: maxHp,
      hpCurrent: curHp,
      ac: clamp(Number(ac) || 10, 1, 30),
      speed: { walk: clamp(Number(walk) || 0, 0, 120) },

      abilities,
      initiativeBonus: clamp(Number(initiativeBonus) || 0, -20, 20),

      alignment: alignment.trim() || undefined,
      race: race.trim() || undefined,
      className: className.trim() || undefined,
      background: background.trim() || undefined,

      // NPC/DM fields
      role: role.trim() || undefined,
      attitude: type === "pc" ? undefined : attitude,
      goal: goal.trim() || undefined,
      hook: hook.trim() || undefined,
      quirk: quirk.trim() || undefined,
      secret: secret.trim() || undefined,
      attackBonus: type === "pc" ? undefined : (Number.isFinite(attackBonus) ? attackBonus : undefined),
      damageNote: damageNote.trim() || undefined,
      abilitiesNote: abilitiesNote.trim() || undefined,

      notes: notes.trim() ? notes.trim() : undefined,
    };

    dispatch({ type: "ROSTER_ADD", payload: entity });

    setName("");
    setNotes("");
  }

  function addRosterToEncounter(entity: RosterEntity) {
    const init = rollD20() + (entity.initiativeBonus ?? 0);

    const maxHp = clamp(Number(entity.hpMax) || 1, 1, 9999);
    const currentHp = clamp(Number(entity.hpCurrent) || maxHp, 0, maxHp);

    dispatch({
      type: "ENCOUNTER_ADD",
      payload: {
        id: crypto.randomUUID(),
        name: entity.name,
        type: entity.type === "pc" ? "pc" : "monster",
        initiative: init,
        hpMax: maxHp,
        hpCurrent: currentHp,
        conditions: [],
        source: { rosterId: entity.id },
      },
    });

    dispatch({ type: "ENCOUNTER_SORT_BY_INITIATIVE" });
  }

  const ABILITIES: Array<{ key: AbilityKey; label: string }> = [
    { key: "str", label: "STR" },
    { key: "dex", label: "DEX" },
    { key: "con", label: "CON" },
    { key: "int", label: "INT" },
    { key: "wis", label: "WIS" },
    { key: "cha", label: "CHA" },
  ];

  const isNpcOrMob = type === "npc" || type === "mob";

  return (
    <section style={{ display: "flex", gap: 50 , justifyItems: "center"}}>
      {/* Create */}
      <aside style={{ padding: 12, borderRadius: 12, background: "rgba(0,0,0,0.05)", display: "grid", gap: 10, alignSelf: "start" }}>
        <h2 style={{ margin: 0 }}>Create Character</h2>
        <p style={{ margin: 0, opacity: 0.8 }}>Create PC / NPC / Mob and reuse them in encounters.</p>

        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ fontSize: 12, opacity: 0.8 }}>Type</span>
          <select
            value={type}
            onChange={(e) => {
              const v = e.target.value;
              if (isRosterType(v)) setType(v);
            }}
          >
            <option value="pc">PC</option>
            <option value="npc">NPC</option>
            <option value="mob">Mob</option>
          </select>
        </label>

        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ fontSize: 12, opacity: 0.8 }}>Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Aelar, Captain Voss, Bandit" style={{ padding: 8 }} />
        </label>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>HP Max</span>
            <input type="number" value={hpMax} onChange={(e) => setHpMax(Number(e.target.value))} />
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>HP Current</span>
            <input type="number" value={hpCurrent} onChange={(e) => setHpCurrent(Number(e.target.value))} />
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>AC</span>
            <input type="number" value={ac} onChange={(e) => setAc(Number(e.target.value))} />
          </label>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Walk speed</span>
            <input type="number" value={walk} onChange={(e) => setWalk(Number(e.target.value))} />
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Initiative bonus</span>
            <input type="number" value={initiativeBonus} onChange={(e) => setInitiativeBonus(Number(e.target.value))} />
          </label>
        </div>

        {(type === "pc" || type === "npc") && (
          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Level</span>
            <input type="number" value={level} onChange={(e) => setLevel(Number(e.target.value))} />
          </label>
        )}

        {type === "mob" && (
          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Challenge Rating (CR)</span>
            <input type="number" value={cr} onChange={(e) => setCr(Number(e.target.value))} />
          </label>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
          {ABILITIES.map((a) => (
            <label key={a.key} style={{ display: "grid", gap: 4 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>
                {a.label}{" "}
                <span style={{ opacity: 0.7 }}>
                  ({abilityMod(abilities[a.key]) >= 0 ? "+" : ""}
                  {abilityMod(abilities[a.key])})
                </span>
              </span>
              <input type="number" value={abilities[a.key]} onChange={(e) => setAbility(a.key, Number(e.target.value))} />
            </label>
          ))}
        </div>

        {/* Class */}
        <details open>
          <summary>Class</summary>

          <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
            <label style={{ display: "grid", gap: 4 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Pick a class (from API)</span>
              <select value={classIndex} onChange={(e) => setClassIndex(e.target.value)} style={{ padding: 8 }}>
                <option value="">— None —</option>
                {classes.map((c) => (
                  <option key={c.index} value={c.index}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: "grid", gap: 4 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Class name (saved)</span>
              <input value={className} onChange={(e) => setClassName(e.target.value)} style={{ padding: 8 }} />
            </label>

            {classError ? <div style={{ fontSize: 12, color: "#ff7a2a" }}>Class API error: {classError}</div> : null}
            {classLoading ? <div style={{ fontSize: 12, opacity: 0.8 }}>Loading class detail…</div> : null}

            {classDetail && (
              <div style={{ border: "1px solid rgba(0,0,0,0.12)", borderRadius: 12, padding: 10, display: "grid", gap: 6, background: "rgba(0,0,0,0.03)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <strong>{classDetail.name}</strong>
                  <span style={{ opacity: 0.8 }}>Hit Die: d{classDetail.hit_die}</span>
                </div>

                {savingThrows.length > 0 && <div style={{ fontSize: 12, opacity: 0.85 }}>Saving Throws: {savingThrows.join(", ")}</div>}
                {spellcastingAbility && <div style={{ fontSize: 12, opacity: 0.85 }}>Spellcasting Ability: {spellcastingAbility}</div>}

                {suggestedHp !== null && (type === "pc" || type === "npc") && (
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 12, opacity: 0.85 }}>
                      Suggested HP (lvl {clamp(Number(level) || 1, 1, 20)}, CON mod {conMod >= 0 ? "+" : ""}
                      {conMod}): <strong>{suggestedHp}</strong>
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        if (suggestedHp == null) return;
                        setHpMax(suggestedHp);
                        setHpCurrent(suggestedHp);
                      }}
                    >
                      Apply
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </details>

        {/* Identity (API selects) */}
        <details open>
          <summary>Identity</summary>

          {metaError ? <div style={{ fontSize: 12, color: "#ff7a2a", marginTop: 8 }}>Meta API error: {metaError}</div> : null}

          <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
            <label style={{ display: "grid", gap: 4 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Race (API)</span>
              <select value={race} onChange={(e) => setRace(e.target.value)}>
                <option value="">— Select race —</option>
                {races.map((r) => (
                  <option key={r.index} value={r.name}>
                    {r.name}
                  </option>
                ))}
              </select>
              <small style={{ opacity: 0.75 }}>Or type manually:</small>
              <input value={race} onChange={(e) => setRace(e.target.value)} placeholder="Race (manual)" />
            </label>

            <label style={{ display: "grid", gap: 4 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Alignment (API)</span>
              <select value={alignment} onChange={(e) => setAlignment(e.target.value)}>
                <option value="">— Select alignment —</option>
                {alignments.map((a) => (
                  <option key={a.index} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: "grid", gap: 4 }}>
              <span style={{ fontSize: 12, opacity: 0.8 }}>Background (API if available)</span>
              {backgrounds.length > 0 ? (
                <select value={background} onChange={(e) => setBackground(e.target.value)}>
                  <option value="">— Select background —</option>
                  {backgrounds.map((b) => (
                    <option key={b.index} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div style={{ fontSize: 12, opacity: 0.85 }}>
                  Background list not available from this API mirror. Use manual input.
                </div>
              )}
              <input value={background} onChange={(e) => setBackground(e.target.value)} placeholder="Background (manual)" />
            </label>
          </div>
        </details>

        {/* NPC tools */}
        {isNpcOrMob && (
          <details open>
            <summary>NPC Quick Block (DM tools)</summary>

            <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
              <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Role (Guard, Merchant, Boss…)" />

              <label style={{ display: "grid", gap: 4 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Attitude</span>
                <select value={attitude} onChange={(e) => setAttitude(e.target.value as NpcAttitude)}>
                  <option value="friendly">Friendly</option>
                  <option value="neutral">Neutral</option>
                  <option value="hostile">Hostile</option>
                </select>
              </label>

              <input value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Goal / Motivation (1 line)" />
              <input value={hook} onChange={(e) => setHook(e.target.value)} placeholder="Hook (why players care?)" />
              <input value={quirk} onChange={(e) => setQuirk(e.target.value)} placeholder="Quirk (memorable detail)" />
              <input value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="Secret (what they hide)" />

              <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 8 }}>
                <label style={{ display: "grid", gap: 4 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>Attack Bonus</span>
                  <input type="number" value={attackBonus} onChange={(e) => setAttackBonus(Number(e.target.value))} />
                </label>

                <label style={{ display: "grid", gap: 4 }}>
                  <span style={{ fontSize: 12, opacity: 0.8 }}>Damage</span>
                  <input value={damageNote} onChange={(e) => setDamageNote(e.target.value)} placeholder='e.g. "1d8+3 slashing"' />
                </label>
              </div>

              <label style={{ display: "grid", gap: 4 }}>
                <span style={{ fontSize: 12, opacity: 0.8 }}>Abilities / Tactics</span>
                <textarea rows={3} value={abilitiesNote} onChange={(e) => setAbilitiesNote(e.target.value)} placeholder="e.g. Pack Tactics; Nimble Escape; Reckless…" />
              </label>
            </div>
          </details>
        )}

        {/* Notes */}
        <label style={{ display: "grid", gap: 4 }}>
          <span style={{ fontSize: 12, opacity: 0.8 }}>Notes</span>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Extra notes (hooks, personality, tactics...)" rows={4} style={{ padding: 8, resize: "vertical" }} />
        </label>

        <button onClick={addToRoster} style={{ padding: "8px 12px", borderRadius: 10 }}>
          Save to roster
        </button>
      </aside>

      {/* List */}
      <main style={{ minWidth: 0 }}>
        <header style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>Roster</h2>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search roster..." style={{ flex: 1, padding: 8 }} />
        </header>

        {filtered.length === 0 ? (
          <p>No saved characters yet.</p>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {filtered.map((e) => (
              <div key={e.id} style={{ border: "1px solid rgba(0,0,0,0.12)", borderRadius: 12, padding: 12, display: "grid", gap: 8 }}>
                <div style={{ display: "flex", gap: 10, alignItems: "baseline" }}>
                  <strong style={{ fontSize: 16 }}>{e.name}</strong>
                  <span style={{ opacity: 0.7 }}>({e.type})</span>

                  <span style={{ marginLeft: "auto", opacity: 0.85 }}>
                    HP {e.hpCurrent ?? e.hpMax}/{e.hpMax} | AC {e.ac ?? "—"} | Walk {e.speed?.walk ?? "—"} | Init{" "}
                    {e.initiativeBonus != null ? (e.initiativeBonus >= 0 ? `+${e.initiativeBonus}` : e.initiativeBonus) : "—"}
                  </span>
                </div>

                {e.notes ? <div style={{ opacity: 0.9 }}>{e.notes}</div> : null}

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button onClick={() => addRosterToEncounter(e)}>Add to encounter</button>
                  <button onClick={() => dispatch({ type: "ROSTER_REMOVE", payload: { id: e.id } })}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </section>
  );
}
