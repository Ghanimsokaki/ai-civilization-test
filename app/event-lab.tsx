"use client";

import { useState } from "react";
import { SandboxPreview } from "./sandbox-world";
import { type Sandbox } from "./sandbox-engine";
import {
  ArrowRight,
  Check,
  ChevronRight,
  CloudRain,
  Flag,
  Heart,
  Hammer,
  Loader2,
  RotateCcw,
  Sparkles,
  Sprout,
  Sun,
  Users,
  Zap,
} from "lucide-react";
import {
  actions,
  actualChanges,
  metricKeys,
  presets,
  weatherOptions,
  type Changes,
  type Conditions,
  type EventDraft,
  type Metric,
  type Scenario,
  type WorldEvent,
} from "./simulation";

const metricLabels: Record<Metric, string> = {
  food: "Food",
  materials: "Materials",
  morale: "Morale",
  knowledge: "Knowledge",
};
const metricIcons = {
  food: Sprout,
  materials: Hammer,
  morale: Heart,
  knowledge: Sparkles,
};
export function DeltaChips({ changes }: { changes: Changes }) {
  const changed = metricKeys.filter((key) => changes[key] !== 0);
  return (
    <div className="delta-chips">
      {changed.length ? (
        changed.map((key) => (
          <span
            key={key}
            className={changes[key] > 0 ? "positive" : "negative"}
          >
            {changes[key] > 0 ? "+" : ""}
            {changes[key]} {metricLabels[key].toLowerCase()}
          </span>
        ))
      ) : (
        <span>No resource change</span>
      )}
    </div>
  );
}
export function WorldConditions({
  world,
  onCreate,
}: {
  world: Conditions;
  onCreate?: () => void;
}) {
  return (
    <section className="conditions-bar" aria-label="World conditions">
      <div className="conditions-title">
        <span className="conditions-emblem">
          <GlobeIcon weather={world.weather} />
        </span>
        <div>
          <strong>World conditions</strong>
          <span>
            {world.weather} skies ·{" "}
            {world.morale < 40
              ? "Under pressure"
              : world.morale < 65
                ? "Finding balance"
                : "In good spirits"}
          </span>
        </div>
      </div>
      <div className="condition-metrics">
        {metricKeys.map((key) => {
          const Icon = metricIcons[key];
          return (
            <div
              className={`condition-metric ${world[key] < 30 ? "low" : ""}`}
              key={key}
            >
              <span>
                <Icon size={12} />
                {metricLabels[key]}
                <strong data-testid={`world-${key}`}>
                  {world[key]}
                  <small>/100</small>
                </strong>
              </span>
              <div className="condition-track">
                <i style={{ width: `${world[key]}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      {onCreate && (
        <button className="button secondary" onClick={onCreate}>
          <Zap size={14} /> Create event
        </button>
      )}
    </section>
  );
}
function GlobeIcon({ weather }: { weather: string }) {
  return weather === "Storm" || weather === "Rain" ? (
    <CloudRain size={20} />
  ) : (
    <Sun size={20} />
  );
}

type Props = {
  sandbox: Sandbox;
  scenario: Scenario;
  busy: boolean;
  observing: string | null;
  live: boolean;
  onApply: (draft: EventDraft) => void;
  onResume: (event: WorldEvent) => void;
  onEnd: (id: string) => void;
  onCouncil: () => void;
};
export default function EventLab({
  sandbox,
  scenario,
  busy,
  observing,
  live,
  onApply,
  onResume,
  onEnd,
  onCouncil,
}: Props) {
  const [preset, setPreset] = useState("drought");
  const [draft, setDraft] = useState<EventDraft>({
    ...presets[0],
    changes: { ...presets[0].changes },
  });
  const [expanded, setExpanded] = useState<string | null>(null);
  const unresolved = scenario.interventions.find(
    (event) => event.status !== "complete",
  );
  const blocked = busy || !!unresolved;
  function selectPreset(id: string) {
    const option = presets.find((p) => p.id === id)!;
    setPreset(id);
    setDraft({
      title: option.title,
      description: option.description,
      changes: { ...option.changes },
      weather: option.weather,
      rule: option.rule,
    });
  }
  function numberChange(key: Metric, value: string) {
    const n = Number(value);
    setDraft((d) => ({
      ...d,
      changes: {
        ...d.changes,
        [key]: Math.max(
          -50,
          Math.min(50, Number.isFinite(n) ? Math.round(n) : 0),
        ),
      },
    }));
  }
  const preview = {
    ...scenario.conditions,
    weather: draft.weather,
    rule: draft.rule.trim() || scenario.conditions.rule,
  };
  return (
    <div className="event-lab">
      <WorldConditions world={scenario.conditions} />
      <div className="event-lab-layout">
        <section className="panel event-composer">
          <div className="panel-heading">
            <div className="heading-icon">
              <Zap size={17} />
              <h2>Change the course of history</h2>
            </div>
            <span className="pill">CREATOR TOOLS</span>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!blocked && draft.title.trim() && draft.description.trim())
                onApply({
                  ...draft,
                  title: draft.title.trim(),
                  description: draft.description.trim(),
                  rule: draft.rule.trim(),
                });
            }}
          >
            <div className="event-form-section">
              <span className="section-overline">01 / THE SPARK</span>
              <h3>What happens next?</h3>
              <p>
                Choose a starting point or write something entirely your own.
              </p>
              <div className="event-presets">
                {presets.map((p) => (
                  <button
                    type="button"
                    aria-pressed={preset === p.id}
                    className={preset === p.id ? "selected" : ""}
                    key={p.id}
                    onClick={() => selectPreset(p.id)}
                    disabled={blocked}
                  >
                    <span>{p.emoji}</span>
                    {p.label}
                    {preset === p.id && <Check size={12} />}
                  </button>
                ))}
              </div>
              <label>
                Event title
                <input
                  value={draft.title}
                  maxLength={80}
                  required
                  placeholder="e.g. A mysterious visitor arrives"
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, title: e.target.value }))
                  }
                  disabled={blocked}
                />
              </label>
              <label>
                What changed?
                <textarea
                  value={draft.description}
                  maxLength={1000}
                  required
                  rows={4}
                  placeholder="Describe what happened. What challenge or opportunity do your citizens face?"
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, description: e.target.value }))
                  }
                  disabled={blocked}
                />
                <small>{draft.description.length}/1000</small>
              </label>
            </div>
            <div className="event-form-section">
              <span className="section-overline">02 / THE RIPPLE</span>
              <h3>Make a measurable change.</h3>
              <p>
                These effects happen immediately. Citizens can then respond with
                actions of their own.
              </p>
              <div className="event-impact-inputs">
                {metricKeys.map((key) => (
                  <label key={key}>
                    {metricLabels[key]} change
                    <div className="number-input">
                      <input
                        type="number"
                        aria-label={`${metricLabels[key]} change`}
                        min={-50}
                        max={50}
                        step={1}
                        value={draft.changes[key]}
                        onChange={(e) => numberChange(key, e.target.value)}
                        disabled={blocked}
                      />
                      <span>
                        {scenario.conditions[key]} →{" "}
                        {Math.max(
                          0,
                          Math.min(
                            100,
                            scenario.conditions[key] + draft.changes[key],
                          ),
                        )}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
              <label>
                Weather
                <select
                  value={draft.weather}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      weather: e.target.value as Conditions["weather"],
                    }))
                  }
                  disabled={blocked}
                >
                  {weatherOptions.map((w) => (
                    <option key={w}>{w}</option>
                  ))}
                </select>
              </label>
              <label>
                New world rule{" "}
                <span className="optional-label">
                  optional · replaces the current rule
                </span>
                <textarea
                  value={draft.rule}
                  maxLength={400}
                  rows={2}
                  placeholder="e.g. All food must be shared equally."
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, rule: e.target.value }))
                  }
                  disabled={blocked}
                />
              </label>
              <div className="current-rule">
                <Flag size={13} />
                <span>Rule after this event: {preview.rule}</span>
              </div>
            </div>
            <div className="event-submit">
              <div>
                <Users size={15} />
                <span>
                  Every current citizen gets a turn.
                  <br />
                  {live
                    ? "Uses one free-model request per citizen."
                    : "Demo uses transparent, rule-based reactions."}
                </span>
              </div>
              <button
                className="button primary"
                type="submit"
                disabled={
                  blocked || !draft.title.trim() || !draft.description.trim()
                }
              >
                {busy ? (
                  <Loader2 size={15} className="spin" />
                ) : (
                  <Zap size={15} />
                )}{" "}
                Apply event & watch <ArrowRight size={14} />
              </button>
              {unresolved && (
                <p>
                  Finish or end the current observation before creating another
                  event.
                </p>
              )}
            </div>
          </form>
        </section>
        <div className="event-observation-column">
          <section className="panel observation-panel">
            <div className="panel-heading">
              <div className="heading-icon">
                <CompassIcon />
                <h2>The ripple effect</h2>
              </div>
              <span
                className={`observation-badge ${observing ? "watching" : ""}`}
              >
                {observing ? "OBSERVING" : live ? "LIVE AI" : "OFFLINE DEMO"}
              </span>
            </div>
            {!scenario.interventions.length ? (
              <div className="observation-empty">
                <div className="ripple-illustration">
                  <span />
                  <span />
                  <span />
                  <Zap size={24} />
                </div>
                <h3>
                  A little change.
                  <br />
                  An unexpected tomorrow.
                </h3>
                <p>
                  Create an event to see who steps forward, what they choose,
                  and how the world changes.
                </p>
                <div className="observation-steps">
                  <span>
                    <i>1</i> You change the world
                  </span>
                  <ChevronRight size={13} />
                  <span>
                    <i>2</i> Citizens choose actions
                  </span>
                  <ChevronRight size={13} />
                  <span>
                    <i>3</i> See the consequences
                  </span>
                </div>
              </div>
            ) : (
              <div className="event-observations">
                {scenario.interventions.map((event, index) => {
                  const open = index === 0 || expanded === event.id;
                  const complete = event.status === "complete";
                  return (
                    <article
                      className="world-event-record"
                      key={event.id}
                      data-testid="world-event"
                    >
                      <button
                        className="event-record-toggle"
                        onClick={() =>
                          index > 0 &&
                          setExpanded(expanded === event.id ? null : event.id)
                        }
                        aria-expanded={open}
                      >
                        <span className="event-record-day">
                          DAY {event.day} <span>·</span>{" "}
                          {event.reactions.length}/{event.participants.length}{" "}
                          RESPONSES
                        </span>
                        <strong>{event.title}</strong>
                        <span
                          className={`record-status ${complete ? "done" : ""}`}
                        >
                          {complete ? (
                            <Check size={12} />
                          ) : observing === event.id ? (
                            <Loader2 size={12} className="spin" />
                          ) : (
                            <RotateCcw size={12} />
                          )}{" "}
                          {complete
                            ? "Observation ended"
                            : observing === event.id
                              ? "Citizens are responding"
                              : "Awaiting remaining responses"}
                        </span>
                      </button>
                      {open && (
                        <div className="event-record-body">
                          <p className="event-description">
                            {event.description}
                          </p>
                          <div className="event-initial-impact">
                            <span className="section-overline">
                              YOUR IMMEDIATE IMPACT
                            </span>
                            <DeltaChips
                              changes={actualChanges(
                                event.before,
                                event.afterImpact,
                              )}
                            />
                            <span className="weather-change">
                              <Sun size={11} />
                              {event.before.weather} →{" "}
                              {event.afterImpact.weather}
                            </span>
                            {event.rule && (
                              <p>
                                <Flag size={11} /> New rule: {event.rule}
                              </p>
                            )}
                          </div>
                          <div className="reactions-list" aria-live="polite">
                            {event.reactions.map((reaction, i) => (
                              <div
                                className="citizen-reaction"
                                key={`${event.id}-${reaction.name}`}
                              >
                                <span
                                  className={`reaction-avatar reaction-color-${i % 3}`}
                                >
                                  {reaction.name[0]}
                                </span>
                                <div>
                                  <div className="reaction-heading">
                                    <strong>{reaction.name}</strong>
                                    <span>
                                      {
                                        event.participants.find(
                                          (c) => c.name === reaction.name,
                                        )?.role
                                      }
                                    </span>
                                  </div>
                                  <p>{reaction.text}</p>
                                  <div className="reaction-action">
                                    <Hammer size={12} />
                                    <strong>
                                      {actions[reaction.action].label}
                                    </strong>
                                    <span>Action applied</span>
                                  </div>
                                  <DeltaChips changes={reaction.changes} />
                                  <small className="reaction-model">
                                    {reaction.model}
                                  </small>
                                </div>
                              </div>
                            ))}
                            {observing === event.id && (
                              <div className="reaction-working">
                                <Loader2 size={15} className="spin" />
                                <span>
                                  {event.participants[event.reactions.length]
                                    ?.name || "The council"}{" "}
                                  is considering what to do…
                                </span>
                              </div>
                            )}
                          </div>
                          {event.error && (
                            <div className="event-error" role="alert">
                              {event.error} Completed actions are saved; retry
                              only the remaining citizens.
                            </div>
                          )}
                          {!complete && observing !== event.id && (
                            <div className="resume-actions">
                              <button
                                className="button primary"
                                disabled={busy}
                                onClick={() => onResume(event)}
                              >
                                <RotateCcw size={13} /> Continue reactions
                              </button>
                              <button
                                className="text-button"
                                disabled={busy}
                                onClick={() => onEnd(event.id)}
                              >
                                End observation
                              </button>
                            </div>
                          )}
                          {event.after && (
                            <div className="event-outcome">
                              <div>
                                <Check size={14} />
                                <strong>
                                  Net change after {event.reactions.length}{" "}
                                  citizen{" "}
                                  {event.reactions.length === 1
                                    ? "action"
                                    : "actions"}
                                </strong>
                              </div>
                              <DeltaChips
                                changes={actualChanges(
                                  event.before,
                                  event.after,
                                )}
                              />
                              <p>
                                {event.after.shelters - event.before.shelters >
                                  0 &&
                                  `${event.after.shelters - event.before.shelters} new shelter(s). `}
                                {event.after.irrigation -
                                  event.before.irrigation >
                                  0 &&
                                  `${event.after.irrigation - event.before.irrigation} irrigation channel(s) added. `}
                                Weather and the current rule remain in effect
                                until you change them.
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
          {scenario.interventions.length > 0 && (
            <section className="panel event-mini-map">
              <div className="panel-heading">
                <h2>The world now</h2>
                <span className="pill">
                  {scenario.conditions.weather} weather
                </span>
              </div>
              <SandboxPreview
                state={sandbox}
                conditions={scenario.conditions}
              />
              <div className="map-progress-note">
                {scenario.conditions.shelters} new shelters ·{" "}
                {scenario.conditions.irrigation} irrigation channels
              </div>
            </section>
          )}
          <div className="event-help">
            <Sparkles size={17} />
            <p>
              {live
                ? "AI citizens choose from a fixed set of safe simulation actions. Resource changes follow the game rules, not arbitrary numbers from the model."
                : "In demo mode, personalities and current conditions determine actions. Connect an API key for AI-chosen actions and original responses."}{" "}
              All changes stay inside this fictional world.
            </p>
          </div>
          <button
            className="text-button event-council-link"
            onClick={onCouncil}
          >
            Hear the conversation in the council <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
function CompassIcon() {
  return (
    <span className="observation-icon">
      <Sparkles size={17} />
    </span>
  );
}
