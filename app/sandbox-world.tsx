"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  CloudRain,
  Flame,
  Hand,
  Hammer,
  Leaf,
  Maximize2,
  Minus,
  Mountain,
  MousePointer2,
  Pause,
  Play,
  Plus,
  Sparkles,
  Sprout,
  Trees,
  Users,
  Waves,
  X,
  Zap,
} from "lucide-react";
import {
  CELL,
  COLS,
  ROWS,
  inside,
  type Sandbox,
  type Tool,
} from "./sandbox-engine";
import { type Conditions } from "./simulation";

const tools: {
  id: Tool;
  label: string;
  icon: typeof Hand;
  hint: string;
  group: string;
}[] = [
  {
    id: "inspect",
    label: "Inspect",
    icon: MousePointer2,
    hint: "Click a human to see their thoughts and current task.",
    group: "Observe",
  },
  {
    id: "land",
    label: "Land",
    icon: Sprout,
    hint: "Paint grassland. Build a land bridge to connect islands.",
    group: "Shape",
  },
  {
    id: "water",
    label: "Water",
    icon: Waves,
    hint: "Carve a river or turn land into ocean. Humans cannot cross water.",
    group: "Shape",
  },
  {
    id: "mountain",
    label: "Mountains",
    icon: Mountain,
    hint: "Raise impassable mountains. Citizens can collect stone from their edges.",
    group: "Shape",
  },
  {
    id: "forest",
    label: "Forest",
    icon: Trees,
    hint: "Grow trees on land. Citizens can harvest them for materials.",
    group: "Create",
  },
  {
    id: "food",
    label: "Food",
    icon: Leaf,
    hint: "Grow berry bushes on land. Hungry citizens seek them out.",
    group: "Create",
  },
  {
    id: "human",
    label: "Human",
    icon: Users,
    hint: "Click safe land to spawn a new AI personality. Up to 8 named citizens.",
    group: "Create",
  },
  {
    id: "fire",
    label: "Fire",
    icon: Flame,
    hint: "Ignite the land. Fire spreads through trees and makes citizens flee.",
    group: "Powers",
  },
  {
    id: "rain",
    label: "Rain",
    icon: CloudRain,
    hint: "Extinguish fire and replenish berries or farms under your brush.",
    group: "Powers",
  },
  {
    id: "erase",
    label: "Clear",
    icon: X,
    hint: "Clear trees, crops, homes, and fire without removing the land.",
    group: "Powers",
  },
];
const colorFor = (i: number) =>
  [
    "#edb178",
    "#a5c9b2",
    "#c6aedb",
    "#e4c76d",
    "#8cbdcd",
    "#dba9b2",
    "#c8d79b",
    "#e9a47e",
  ][i % 8];
function drawWorld(
  canvas: HTMLCanvasElement,
  world: Sandbox,
  conditions: Conditions,
  grid: boolean,
  labels: boolean,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = COLS * CELL,
    h = ROWS * CELL;
  canvas.width = w;
  canvas.height = h;
  ctx.imageSmoothingEnabled = false;
  const drought = conditions.weather === "Drought",
    storm = conditions.weather === "Storm";
  ctx.fillStyle = "#4c8992";
  ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const t = world.tiles[y * COLS + x],
        px = x * CELL,
        py = y * CELL;
      const variation = (x * 7 + y * 13) % 5;
      ctx.fillStyle =
        t.terrain === "water"
          ? ["#508e98", "#508e98", "#548f98", "#508e98", "#4d8b95"][variation]
          : t.terrain === "sand"
            ? ["#d7c694", "#d4c28d", "#d8c796", "#d4c28d", "#d7c694"][variation]
            : t.terrain === "mountain"
              ? "#8c9c86"
              : drought
                ? ["#a3a76d", "#a9aa71", "#a7a76d", "#a3a66e", "#aaaa74"][
                    variation
                  ]
                : storm
                  ? ["#759871", "#799d73", "#779a71", "#7c9d75", "#749a70"][
                      variation
                    ]
                  : ["#8fae78", "#95b27e", "#91ae79", "#97b47f", "#8eac76"][
                      variation
                    ];
      ctx.fillRect(px, py, CELL, CELL);
      if (t.terrain === "water") {
        if ((x * 3 + y) % 11 === 0) {
          ctx.fillStyle = "#9ac5bd55";
          ctx.fillRect(px + 3, py + 9, 9, 1);
          ctx.fillRect(px + 8, py + 11, 6, 1);
        }
        if (
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].some(
            ([dx, dy]) =>
              inside(x + dx, y + dy) &&
              world.tiles[(y + dy) * COLS + x + dx].terrain !== "water",
          )
        ) {
          ctx.fillStyle = "#9cc9b252";
          ctx.fillRect(px, py, CELL, 3);
        }
      } else if (t.terrain === "mountain") {
        ctx.fillStyle = "#687d73";
        ctx.beginPath();
        ctx.moveTo(px, py + 18);
        ctx.lineTo(px + 10, py - 4);
        ctx.lineTo(px + 23, py + 18);
        ctx.fill();
        ctx.fillStyle = "#a4b4a2";
        ctx.beginPath();
        ctx.moveTo(px + 10, py - 4);
        ctx.lineTo(px + 10, py + 18);
        ctx.lineTo(px + 23, py + 18);
        ctx.fill();
        ctx.fillStyle = "#d0d4bc";
        ctx.beginPath();
        ctx.moveTo(px + 10, py - 4);
        ctx.lineTo(px + 5, py + 6);
        ctx.lineTo(px + 10, py + 3);
        ctx.lineTo(px + 15, py + 6);
        ctx.fill();
      } else if (t.terrain === "grass" && variation === 0) {
        ctx.fillStyle = drought ? "#bfc086" : "#b4ca8c";
        ctx.fillRect(px + 4, py + 13, 2, 3);
        ctx.fillRect(px + 7, py + 11, 1, 4);
      }
      if (t.object === "tree") {
        ctx.fillStyle = "#375b4935";
        ctx.fillRect(px + 6, py + 15, 15, 5);
        ctx.fillStyle = "#826c48";
        ctx.fillRect(px + 9, py + 7, 3, 12);
        ctx.fillStyle = drought ? "#788b55" : "#487957";
        ctx.fillRect(px + 4, py + 1, 13, 12);
        ctx.fillRect(px + 1, py + 6, 18, 9);
        ctx.fillStyle = drought ? "#8e9b5d" : "#5d8e60";
        ctx.fillRect(px + 5, py - 3, 9, 10);
        ctx.fillRect(px + 2, py + 3, 10, 7);
        ctx.fillStyle = drought ? "#a0ab6e" : "#78a26a";
        ctx.fillRect(px + 6, py - 2, 5, 4);
      } else if (t.object === "berries") {
        ctx.fillStyle = "#59844d";
        ctx.fillRect(px + 3, py + 8, 14, 9);
        ctx.fillRect(px + 6, py + 5, 8, 5);
        if (t.stock > 0) {
          ctx.fillStyle = "#cf9981";
          ctx.fillRect(px + 6, py + 8, 3, 3);
          ctx.fillRect(px + 12, py + 11, 3, 3);
        }
      } else if (t.object === "farm") {
        ctx.fillStyle = "#a68d5d";
        ctx.fillRect(px + 1, py + 2, 18, 16);
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle =
            t.stock > 0 ? (drought ? "#c9b16c" : "#b6bf71") : "#9d895e";
          ctx.fillRect(px + 3 + i * 4, py + 3, 2, 13);
        }
      } else if (t.object === "house") {
        ctx.fillStyle = "#395b4433";
        ctx.fillRect(px + 4, py + 14, 19, 7);
        ctx.fillStyle = "#e0cf9f";
        ctx.fillRect(px + 2, py + 5, 17, 13);
        ctx.fillStyle = "#c0b38c";
        ctx.fillRect(px + 13, py + 5, 6, 13);
        ctx.fillStyle = "#a96750";
        ctx.fillRect(px, py + 2, 21, 5);
        ctx.fillRect(px + 3, py - 1, 15, 4);
        ctx.fillRect(px + 6, py - 4, 9, 4);
        ctx.fillStyle = "#c78562";
        ctx.fillRect(px + 4, py, 10, 3);
        ctx.fillStyle = "#6b7057";
        ctx.fillRect(px + 8, py + 11, 5, 7);
        ctx.fillStyle = "#8bafa0";
        ctx.fillRect(px + 3, py + 9, 3, 3);
      }
      if (t.fire > 0) {
        const f = (world.tick + x + y) % 3;
        ctx.fillStyle = "#e9a54f";
        ctx.fillRect(px + 4, py + 5 + f, 12, 13 - f);
        ctx.fillStyle = "#d46e3c";
        ctx.fillRect(px + 2, py + 10, 16, 9);
        ctx.fillStyle = "#f4d581";
        ctx.fillRect(px + 7, py + 9, 6, 10);
        ctx.fillStyle = "#64736c77";
        ctx.fillRect(px + 9, py - 4 - f, 6, 5);
      }
      if (grid) {
        ctx.strokeStyle = "#243c3320";
        ctx.lineWidth = 0.5;
        ctx.strokeRect(px, py, CELL, CELL);
      }
    }
  for (let i = 0; i < world.units.length; i++) {
    const u = world.units[i],
      px = u.x * CELL + 10,
      py = u.y * CELL + 10;
    ctx.fillStyle = "#2e493c55";
    ctx.fillRect(px - 5, py + 6, 12, 3);
    ctx.fillStyle = "#3e534a";
    ctx.fillRect(px - 3, py + 3, 2, 5);
    ctx.fillRect(px + 2, py + 3, 2, 5);
    ctx.fillStyle = colorFor(i);
    ctx.fillRect(px - 4, py - 3, 9, 7);
    ctx.fillStyle = "#e5c7a0";
    ctx.fillRect(px - 3, py - 9, 7, 7);
    ctx.fillStyle = "#675c48";
    ctx.fillRect(px - 3, py - 10, 7, 3);
    ctx.fillStyle = "#415348";
    ctx.fillRect(px + 2, py - 6, 1, 1);
    if (labels) {
      ctx.font = "500 10px Arial";
      const width = ctx.measureText(u.name).width + 10;
      ctx.fillStyle = "#253e34dc";
      ctx.fillRect(px - width / 2, py - 27, width, 14);
      ctx.fillStyle = "#f2f0d6";
      ctx.textAlign = "center";
      ctx.fillText(u.name, px, py - 17);
    }
  }
  if (storm) {
    ctx.fillStyle = "#344c5b1c";
    ctx.fillRect(0, 0, w, h);
  }
  if (conditions.weather === "Storm" || conditions.weather === "Rain")
    for (let i = 0; i < 60; i++) {
      const x = (i * 137 + world.tick * 11) % w,
        y = (i * 79 + world.tick * 23) % h;
      ctx.strokeStyle = "#c3dfd660";
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 12);
      ctx.stroke();
    }
}

type Props = {
  day: number;
  state: Sandbox;
  conditions: Conditions;
  worldName: string;
  running: boolean;
  speed: number;
  busy: boolean;
  live: boolean;
  onPaint: (tool: Tool, x: number, y: number, radius: number) => void;
  onSpawn: (x: number, y: number) => void;
  onTalk: (name: string) => void;
  onToggle: () => void;
  onSpeed: () => void;
  onEvent: () => void;
};
export default function SandboxWorld({
  day,
  state,
  conditions,
  worldName,
  running,
  speed,
  busy,
  live,
  onPaint,
  onSpawn,
  onTalk,
  onToggle,
  onSpeed,
  onEvent,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    painting = useRef(false),
    lastPaint = useRef("");
  const [expanded, setExpanded] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [tool, setTool] = useState<Tool>("inspect"),
    [brush, setBrush] = useState(0),
    [zoom, setZoom] = useState(1),
    [grid, setGrid] = useState(false),
    [labels, setLabels] = useState(true),
    [hover, setHover] = useState<{ x: number; y: number } | null>(null),
    [inspecting, setInspecting] = useState<string | null>("Atlas");
  const info = tools.find((t) => t.id === tool)!;
  const unit = state.units.find((u) => u.name === inspecting);
  useEffect(() => {
    if (!expanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", escape);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", escape);
    };
  }, [expanded]);
  useEffect(() => {
    if (canvas.current)
      drawWorld(canvas.current, state, conditions, grid, labels);
  }, [state, conditions, grid, labels]);
  function paint(x: number, y: number) {
    if (!inside(x, y)) return;
    const id = `${tool}:${x}:${y}`;
    if (lastPaint.current === id) return;
    lastPaint.current = id;
    if (tool === "inspect") {
      const nearest = state.units.find(
        (u) => Math.abs(u.x - x) <= 1 && Math.abs(u.y - y) <= 1,
      );
      if (nearest) setInspecting(nearest.name);
    } else if (tool === "human") {
      onSpawn(x, y);
      setTool("inspect");
    } else onPaint(tool, x, y, brush);
  }
  function location(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.floor(((e.clientX - rect.left) / rect.width) * COLS),
      y: Math.floor(((e.clientY - rect.top) / rect.height) * ROWS),
    };
  }
  return (
    <section className={`sandbox-game ${expanded ? "expanded" : ""}`}>
      <div className="sandbox-topbar">
        <div className="sandbox-world-title">
          <span className="sandbox-world-dot" />
          <strong>{worldName}</strong>
          <span className="sandbox-day">Day {day}</span>
          <span>THE LIVING SANDBOX</span>
        </div>
        <div className="sandbox-view-controls">
          <button
            className="top-world-play"
            aria-label={running ? "Pause time" : "Run world"}
            onClick={onToggle}
            disabled={busy && !running}
          >
            {running ? (
              <Pause size={13} />
            ) : (
              <Play size={13} fill="currentColor" />
            )}
          </button>
          <button
            aria-label={
              expanded ? "Exit fullscreen world" : "Enter fullscreen world"
            }
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <X size={14} /> : <Maximize2 size={14} />}
          </button>
          <button aria-pressed={grid} onClick={() => setGrid(!grid)}>
            Grid
          </button>
          <button aria-pressed={labels} onClick={() => setLabels(!labels)}>
            Names
          </button>
          <span />
          <button
            aria-label="Zoom out"
            disabled={zoom <= 1}
            onClick={() => setZoom((z) => Math.max(1, z - 0.5))}
          >
            <Minus size={14} />
          </button>
          <span>{Math.round(zoom * 100)}%</span>
          <button
            aria-label="Zoom in"
            disabled={zoom >= 3}
            onClick={() => setZoom((z) => Math.min(3, z + 0.5))}
          >
            <Plus size={14} />
          </button>
        </div>
      </div>
      <div className="sandbox-viewport">
        {showWelcome && state.tick === 0 && state.edits === 0 && (
          <div className="world-welcome">
            <button
              aria-label="Dismiss world introduction"
              onClick={() => setShowWelcome(false)}
            >
              <X size={14} />
            </button>
            <span>YOUR OWN LITTLE UNIVERSE</span>
            <h2>
              You shape the world.
              <br />
              They write the story.
            </h2>
            <p>
              Choose a power below. Paint something new.
              <br />
              Press play and see what happens.
            </p>
          </div>
        )}
        <div
          className="sandbox-canvas-wrap"
          style={{ width: `${zoom * 100}%` }}
        >
          <canvas
            ref={canvas}
            className={`sandbox-canvas tool-${tool}`}
            width={COLS * CELL}
            height={ROWS * CELL}
            aria-label={`Editable world map. ${info.hint} Use arrow keys to move the brush and Space to apply.`}
            tabIndex={0}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              if (tool === "inspect" && e.pointerType === "touch") {
                const p = location(e);
                paint(p.x, p.y);
                return;
              }
              e.preventDefault();
              e.currentTarget.focus({ preventScroll: true });
              painting.current = true;
              lastPaint.current = "";
              e.currentTarget.setPointerCapture(e.pointerId);
              const p = location(e);
              paint(p.x, p.y);
            }}
            onPointerMove={(e) => {
              const p = location(e);
              setHover(p);
              if (painting.current && tool !== "human" && tool !== "inspect")
                paint(p.x, p.y);
            }}
            onPointerUp={() => {
              painting.current = false;
              lastPaint.current = "";
            }}
            onPointerCancel={() => {
              painting.current = false;
              lastPaint.current = "";
            }}
            onPointerLeave={() => setHover(null)}
            onKeyDown={(e) => {
              const p = hover || { x: 20, y: 15 };
              if (e.key.startsWith("Arrow")) {
                e.preventDefault();
                const x = Math.max(
                    0,
                    Math.min(
                      COLS - 1,
                      p.x +
                        (e.key === "ArrowRight"
                          ? 1
                          : e.key === "ArrowLeft"
                            ? -1
                            : 0),
                    ),
                  ),
                  y = Math.max(
                    0,
                    Math.min(
                      ROWS - 1,
                      p.y +
                        (e.key === "ArrowDown"
                          ? 1
                          : e.key === "ArrowUp"
                            ? -1
                            : 0),
                    ),
                  );
                setHover({ x, y });
              }
              if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                lastPaint.current = "";
                paint(p.x, p.y);
              }
            }}
          />
          {hover && inside(hover.x, hover.y) && (
            <div
              className={`sandbox-brush ${tool === "fire" ? "fire-brush" : ""}`}
              style={{
                left: `${((hover.x - brush) / COLS) * 100}%`,
                top: `${((hover.y - brush) / ROWS) * 100}%`,
                width: `${((brush * 2 + 1) / COLS) * 100}%`,
                height: `${((brush * 2 + 1) / ROWS) * 100}%`,
              }}
            />
          )}
        </div>
        <div className="sandbox-map-badge">
          <span className={running ? "running-dot" : ""} />
          {running
            ? busy
              ? "AI is considering a decision"
              : "The world is alive"
            : "Time is paused"}
          <small>
            {live
              ? "AI goals · local movement & survival"
              : "Offline · rule-based citizens"}
          </small>
        </div>
        <span className="sandbox-compass">
          N <span>↑</span>
        </span>
      </div>
      <div
        className="sandbox-powerbar"
        role="toolbar"
        aria-label="World powers"
      >
        {tools.map((t, i) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              className={`${tool === t.id ? "active" : ""} power-${t.id} ${i === 1 || i === 4 || i === 7 ? "new-power-group" : ""}`}
              onClick={() => {
                setTool(t.id);
                lastPaint.current = "";
              }}
              aria-label={`${t.label} power`}
              aria-pressed={tool === t.id}
              title={t.hint}
            >
              <Icon size={20} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
      <div className="sandbox-controls">
        <div className="sandbox-tool-hint">
          <span className="tool-indicator">
            <info.icon size={15} />
          </span>
          <div>
            <strong>{info.label}</strong>
            <span>{info.hint}</span>
          </div>
        </div>
        <div className="brush-controls">
          <span>BRUSH</span>
          {[0, 1, 2].map((size) => (
            <button
              key={size}
              className={brush === size ? "active" : ""}
              onClick={() => setBrush(size)}
              aria-label={`Brush size ${size * 2 + 1}`}
              aria-pressed={brush === size}
            >
              <i style={{ width: 5 + size * 3, height: 5 + size * 3 }} />
            </button>
          ))}
        </div>
        <button
          className="sandbox-speed"
          title="Change simulation speed"
          aria-label={`Simulation speed ${speed} times. Click to change.`}
          onClick={onSpeed}
        >
          {speed}×
        </button>
        <button
          className="button sandbox-play"
          onClick={onToggle}
          disabled={busy && !running}
        >
          {running ? (
            <Pause size={14} />
          ) : (
            <Play size={14} fill="currentColor" />
          )}
          {running ? "Pause world" : "Start simulation"}
        </button>
      </div>
      <div className="sandbox-observation">
        <div className="sandbox-human-list">
          <div className="sandbox-section-label">
            <Users size={13} />
            {state.units.length} AI HUMANS{" "}
            <button
              onClick={() => setTool("human")}
              aria-label="Choose spawn human power"
            >
              <Plus size={14} />
            </button>
          </div>
          <div className="human-list-buttons">
            {state.units.map((u, i) => (
              <button
                className={inspecting === u.name ? "selected" : ""}
                key={u.name}
                onClick={() => {
                  setInspecting(u.name);
                  setTool("inspect");
                }}
              >
                <span style={{ background: colorFor(i) }}>{u.name[0]}</span>
                <div>
                  <strong>{u.name}</strong>
                  <small>{u.task}</small>
                </div>
                <i
                  className={
                    u.source.startsWith("Offline") ||
                    u.source.startsWith("Local")
                      ? ""
                      : "ai-driven"
                  }
                />
              </button>
            ))}
          </div>
        </div>
        <div className="human-inspector">
          {unit ? (
            <>
              <div className="inspector-heading">
                <div>
                  <span className="section-overline">A MIND OF THEIR OWN</span>
                  <h3>
                    {unit.name}
                    <span>{Math.round(unit.energy)}% energy</span>
                  </h3>
                </div>
                <button
                  className="text-button"
                  onClick={() => onTalk(unit.name)}
                >
                  Talk to {unit.name}
                  <ArrowUpRight size={13} />
                </button>
              </div>
              <p className="human-thought">“{unit.thought}”</p>
              <div className="inspector-task">
                <Hammer size={12} />
                <span>{unit.task}</span>
                <small>{unit.source}</small>
              </div>
            </>
          ) : (
            <div className="inspector-empty">
              <MousePointer2 size={22} />
              <p>Click a human to look inside their world.</p>
            </div>
          )}
        </div>
        <div className="sandbox-small-log">
          <div className="sandbox-section-label">
            <Sparkles size={13} />
            WORLD RIPPLES
            <span />
          </div>
          {state.log.length ? (
            state.log.slice(0, 3).map((l, i) => (
              <p key={`${l.id}-${i}`}>
                <i />
                {l.text}
              </p>
            ))
          ) : (
            <p>
              Paint a new world, then press play. Citizens will start finding
              their own way.
            </p>
          )}
          <button className="text-button" onClick={onEvent}>
            <Zap size={12} /> Create a bigger event <ArrowUpRight size={12} />
          </button>
        </div>
      </div>
    </section>
  );
}

/** Read-only view of the same persisted terrain used by the playable world. */
export function SandboxPreview({
  state,
  conditions,
}: {
  state: Sandbox;
  conditions: Conditions;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawWorld(ref.current, state, conditions, false, true);
  }, [state, conditions]);
  return (
    <canvas
      className="sandbox-preview"
      ref={ref}
      width={COLS * CELL}
      height={ROWS * CELL}
      role="img"
      aria-label={`Current world terrain with ${state.units.length} citizens and ${conditions.weather.toLowerCase()} weather`}
    />
  );
}
