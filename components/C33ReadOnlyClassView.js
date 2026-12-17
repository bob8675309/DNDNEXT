import { useEffect, useRef, useState } from "react";
import { readActorPinnedProgression } from "../utils/c33ProgressionReader.mjs";
import { readScopedClassProjection } from "../utils/c33ScopedClassProjection.mjs";

function sourceLabel(source) {
  if (source === "XPHB") return "2024 Player’s Handbook";
  if (source === "PHB") return "2014 Player’s Handbook";
  return source || "Campaign source";
}

function FeatureList({ title, features }) {
  return (
    <section className="npc-card mb-3" aria-label={title}>
      <div className="npc-card-title">{title}</div>
      {features.length ? <ul className="mb-0">
        {features.map((feature, index) => <li key={`${feature}-${index}`}>{feature}</li>)}
      </ul> : <div className="text-muted">No class features listed.</div>}
    </section>
  );
}

export default function C33ReadOnlyClassView({ client, actorId, characterId, revision = 0, scope = null, readScopedDisplay = null }) {
  const requestSequence = useRef(0);
  const sessionGeneration = useRef(0);
  const [epoch, setEpoch] = useState(0);
  const [projection, setProjection] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!client?.auth?.onAuthStateChange) return undefined;
    const { data } = client.auth.onAuthStateChange(event => {
      if (!["INITIAL_SESSION", "SIGNED_IN", "SIGNED_OUT", "TOKEN_REFRESHED", "USER_UPDATED"].includes(event)) return;
      sessionGeneration.current += 1;
      requestSequence.current += 1;
      setProjection(null);
      setLoading(true);
      setEpoch(value => value + 1);
      // Do not call auth.getUser/getSession/RPC from inside this callback.
    });
    return () => data?.subscription?.unsubscribe();
  }, [client]);

  useEffect(() => {
    const request = ++requestSequence.current;
    const session = sessionGeneration.current;
    const isCurrent = () => requestSequence.current === request &&
      sessionGeneration.current === session;
    setProjection(null);
    setLoading(true);
    if (!client || !actorId || !characterId) {
      setLoading(false);
      return () => { requestSequence.current += 1; };
    }
    // Canonical callers keep the original guarded reader. A selected-scope
    // consumer additionally requires its current manager/selection checks.
    const selected = scope !== null && scope.actorId === actorId && scope.profile?.id === characterId;
    const scoped = selected ? { ...scope, isCurrent: () => isCurrent() && scope.isCurrent() === true } : null;
    const read = readScopedDisplay !== null
      ? selected && typeof readScopedDisplay === "function"
        ? readScopedDisplay(scoped, client)
        : Promise.resolve(null)
      : scope === null
        ? readActorPinnedProgression(client, actorId, characterId, isCurrent)
        : selected
          ? readScopedClassProjection(scoped, client, readActorPinnedProgression)
          : Promise.resolve(null);
    read
      .then(value => { if (isCurrent()) setProjection(value); })
      .catch(() => { if (isCurrent()) setProjection(null); })
      .finally(() => { if (isCurrent()) setLoading(false); });
    return () => { requestSequence.current += 1; };
  }, [client, actorId, characterId, revision, epoch, scope, readScopedDisplay]);

  if (loading) return <p role="status" aria-label="Class progression loading">Loading class progression…</p>;
  if (!projection || (scope !== null && !scope.isCurrent())) return <p role="status" aria-label="Class progression unavailable">Class progression is unavailable to this account.</p>;
  if (!projection.progression) return <p role="status" aria-label="Class progression uninitialized">No class progression is initialized for this character.</p>;

  const { progression } = projection;
  const { xp, nextLevel } = progression;
  return (
    <section className="npc-card p-3 c33-read-only-class" aria-label="Class progression">
      <header className="mb-3">
        <div className="spell-admin-kicker">Class Progression</div>
        <h3 className="h5 mb-1">{progression.className || "Class unavailable"}</h3>
        <div className="small text-muted">
          {sourceLabel(progression.source)} · Level {progression.level}
          {progression.subclass ? ` · ${progression.subclass}` : ""}
        </div>
        {progression.proficiencyBonus != null ? <div className="small mt-2">Proficiency bonus +{progression.proficiencyBonus}</div> : null}
      </header>

      <section className="npc-card mb-3" aria-label="Class experience">
        <div className="d-flex justify-content-between gap-2 small mb-2">
          <strong>{xp.current.toLocaleString("en-US")} XP</strong>
          <span>{xp.nextThreshold == null ? "Maximum level" : `Next level at ${xp.nextThreshold.toLocaleString("en-US")} XP`}</span>
        </div>
        <div className="progress" role="progressbar" aria-label="Experience progress"
          aria-valuemin="0" aria-valuemax="100" aria-valuenow={xp.percent}>
          <div className="progress-bar" style={{ width: `${xp.percent}%` }}>{xp.percent}%</div>
        </div>
      </section>

      <FeatureList title={`Current level features · Level ${progression.level}`} features={progression.currentFeatures} />
      {nextLevel ? <FeatureList title={`Upcoming features · Level ${nextLevel.level}`} features={nextLevel.features} /> : null}
      <p className="small text-muted mb-0">Read-only progression view. Level changes are completed through the established advancement workflow.</p>
    </section>
  );
}
