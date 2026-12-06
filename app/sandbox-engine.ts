import {
  initialConditions,
  type ActionId,
  type Changes,
  type Conditions,
} from "./simulation";

export const COLS = 48,
  ROWS = 30,
  CELL = 20;
export type Terrain = "water" | "grass" | "sand" | "mountain";
export type Tool =
  | "inspect"
  | "land"
  | "water"
  | "forest"
  | "mountain"
  | "food"
  | "fire"
  | "rain"
  | "human"
  | "erase";
export type Tile = {
  terrain: Terrain;
  object: "tree" | "berries" | "house" | "farm" | null;
  fire: number;
  stock: number;
};
export type Unit = {
  name: string;
  x: number;
  y: number;
  energy: number;
  goal: ActionId;
  thought: string;
  source: string;
  task: string;
  target?: number;
  aiUntil: number;
};
export type Sandbox = {
  version: 1;
  tiles: Tile[];
  units: Unit[];
  tick: number;
  edits: number;
  lastChange: string;
  log: { id: number; text: string }[];
};
export type SandboxCitizen = { name: string; role: string };
export const indexOf = (x: number, y: number) => y * COLS + x;
export const inside = (x: number, y: number) =>
  x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const walkable = (tile: Tile) =>
  tile.terrain !== "water" && tile.terrain !== "mountain" && tile.fire === 0;
const noise = (x: number, y: number, seed = 0) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.3) * 43758.5453;
  return n - Math.floor(n);
};
export function createSandbox(): Sandbox {
  const tiles: Tile[] = [];
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const coast = Math.sin(y * 0.63) * 1.2 + Math.cos(x * 0.6) * 0.9;
      const island = ((x - 23) / 19) ** 2 + ((y - 15) / 12) ** 2;
      const river =
        Math.abs(x - (25 + Math.sin(y * 0.39) * 3)) < 0.95 && y < 24;
      const water = island > 1 + coast * 0.055 || river;
      const sand =
        !water &&
        (island > 0.85 + coast * 0.05 ||
          (Math.abs(x - (25 + Math.sin(y * 0.39) * 3)) < 1.9 && y < 24));
      let terrain: Terrain = water ? "water" : sand ? "sand" : "grass";
      let object: Tile["object"] = null;
      if (terrain === "grass") {
        const n = noise(x, y);
        if (x > 31 && y < 13 && n > 0.34) terrain = "mountain";
        else if (n > 0.65 && (x < 18 || y < 12 || x > 31 || y > 22))
          object = "tree";
        else if (n < 0.045) object = "berries";
      }
      tiles.push({
        terrain,
        object,
        fire: 0,
        stock:
          object === "tree"
            ? 15
            : object === "berries"
              ? 20
              : terrain === "mountain"
                ? 30
                : 0,
      });
    }
  for (const [x, y] of [
    [20, 14],
    [22, 17],
    [18, 17],
    [31, 18],
  ]) {
    const i = indexOf(x, y);
    tiles[i] = { terrain: "grass", object: "house", fire: 0, stock: 0 };
  }
  for (const [x, y] of [
    [19, 19],
    [20, 19],
    [21, 19],
    [19, 20],
    [20, 20],
    [21, 20],
  ])
    tiles[indexOf(x, y)] = {
      terrain: "grass",
      object: "farm",
      fire: 0,
      stock: 30,
    };
  for (const [x, y] of [
    [20, 15],
    [22, 16],
    [19, 16],
  ])
    tiles[indexOf(x, y)] = {
      terrain: "grass",
      object: null,
      fire: 0,
      stock: 0,
    };
  return {
    version: 1,
    tiles,
    units: [],
    tick: 0,
    edits: 0,
    lastChange: "A riverside settlement is waiting for its first chapter.",
    log: [],
  };
}
export function addLog(state: Sandbox, text: string): Sandbox {
  return {
    ...state,
    log: [
      { id: state.tick * 100 + state.edits + state.log.length, text },
      ...state.log,
    ].slice(0, 8),
  };
}
export function syncUnits(state: Sandbox, citizens: SandboxCitizen[]): Sandbox {
  const units = citizens.map(
    (c, i) =>
      state.units.find((u) => u.name === c.name) || {
        name: c.name,
        x: [20, 23, 19, 21, 17, 18, 22, 20][i % 8],
        y: [15, 16, 18, 16, 15, 19, 19, 21][i % 8],
        energy: 100,
        goal: (/architect/i.test(c.role)
          ? "salvage"
          : /philosopher/i.test(c.role)
            ? "organize"
            : "explore") as ActionId,
        thought: "There is a whole world out there. Where should I begin?",
        source: "Local behavior",
        task: "Getting to know the settlement",
        aiUntil: 0,
      },
  );
  return { ...state, units };
}
export function paintWorld(
  state: Sandbox,
  tool: Tool,
  x: number,
  y: number,
  radius: number,
): Sandbox {
  if (!inside(x, y) || tool === "inspect" || tool === "human") return state;
  const tiles = state.tiles.slice();
  let changed = 0;
  for (let dy = -radius; dy <= radius; dy++)
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > radius * radius + 0.5 || !inside(x + dx, y + dy))
        continue;
      const i = indexOf(x + dx, y + dy);
      const before = tiles[i];
      let t = { ...before };
      switch (tool) {
        case "land":
          t = { terrain: "grass", object: null, fire: 0, stock: 0 };
          break;
        case "water":
          t = { terrain: "water", object: null, fire: 0, stock: 0 };
          break;
        case "forest":
          if (t.terrain === "water" || t.terrain === "mountain") continue;
          t = { ...t, object: "tree", stock: 15, fire: 0 };
          break;
        case "mountain":
          t = { terrain: "mountain", object: null, fire: 0, stock: 30 };
          break;
        case "food":
          if (t.terrain === "water" || t.terrain === "mountain") continue;
          t = { ...t, object: "berries", stock: 20, fire: 0 };
          break;
        case "fire":
          if (t.terrain === "water" || t.terrain === "mountain") continue;
          t.fire = 10;
          break;
        case "rain":
          t.fire = 0;
          if (t.object === "berries" || t.object === "farm")
            t.stock = Math.min(40, t.stock + 10);
          break;
        case "erase":
          t = {
            ...t,
            object: null,
            fire: 0,
            stock: t.terrain === "mountain" ? 30 : 0,
          };
          break;
      }
      if (JSON.stringify(t) !== JSON.stringify(before)) {
        tiles[i] = t;
        changed++;
      }
    }
  if (!changed) return state;
  const descriptions: Record<string, string> = {
    land: "New land rose from the sea.",
    water: "The waters reshaped the land.",
    forest: "A new forest took root.",
    mountain: "Mountains rose above the settlement.",
    food: "Fresh food appeared in the world.",
    fire: "Fire broke out. Citizens are seeking safety.",
    rain: "Rain put out nearby fires and replenished food.",
    erase: "The creator cleared a patch of the world.",
  };
  const text = descriptions[tool];
  return addLog(
    {
      ...state,
      tiles,
      edits: state.edits + 1,
      lastChange: text,
      units: state.units.map((u) => ({ ...u, target: undefined })),
    },
    text,
  );
}
const neighbors = (i: number) => {
  const x = i % COLS,
    y = Math.floor(i / COLS);
  return [
    [x + 1, y],
    [x - 1, y],
    [x, y + 1],
    [x, y - 1],
  ]
    .filter(([a, b]) => inside(a, b))
    .map(([a, b]) => indexOf(a, b));
};
function nearest(
  state: Sandbox,
  start: number,
  predicate: (t: Tile, i: number) => boolean,
): number | undefined {
  // Breadth-first search ensures citizens never walk through water or mountains.
  const queue = [start],
    visited = new Set([start]);
  for (let at = 0; at < queue.length; at++) {
    const i = queue[at];
    if (walkable(state.tiles[i]) && predicate(state.tiles[i], i)) return i;
    for (const j of neighbors(i))
      if (!visited.has(j) && walkable(state.tiles[j])) {
        visited.add(j);
        queue.push(j);
      }
  }
}
function stepTowards(state: Sandbox, start: number, target: number): number {
  const queue = [target],
    visited = new Set([target]),
    next = new Map<number, number>();
  for (let at = 0; at < queue.length; at++) {
    const i = queue[at];
    if (i === start) return next.get(start) ?? start;
    for (const j of neighbors(i))
      if (!visited.has(j) && (j === start || walkable(state.tiles[j]))) {
        visited.add(j);
        next.set(j, i);
        queue.push(j);
      }
  }
  return start;
}
export function tickSandbox(
  previous: Sandbox,
  conditions: Conditions = initialConditions,
  citizens: SandboxCitizen[],
): { state: Sandbox; changes: Changes } {
  let state = syncUnits(
    {
      ...previous,
      tick: previous.tick + 1,
      tiles: previous.tiles.map((t) => ({ ...t })),
    },
    citizens,
  );
  const changes: Changes = { food: 0, materials: 0, morale: 0, knowledge: 0 };
  const rain = conditions.weather === "Rain" || conditions.weather === "Storm";
  for (let i = 0; i < state.tiles.length; i++)
    if (previous.tiles[i].fire > 0) {
      const t = state.tiles[i];
      t.fire = Math.max(0, t.fire - (rain ? 3 : 1));
      if (t.fire === 0) {
        if (
          t.object === "tree" ||
          t.object === "berries" ||
          t.object === "farm"
        ) {
          t.object = null;
          t.stock = 0;
        }
      } else if (state.tick % 3 === 0)
        for (const j of neighbors(i))
          if (
            previous.tiles[j].object === "tree" &&
            previous.tiles[j].fire === 0 &&
            noise(j, state.tick) > 0.65
          )
            state.tiles[j].fire = 8;
    }
  state.units = state.units.map((unit, index) => {
    const u = { ...unit };
    const start = indexOf(u.x, u.y);
    const danger =
      state.tiles[start].fire > 0 ||
      neighbors(start).some((i) => state.tiles[i].fire > 0);
    if (danger || !walkable(state.tiles[start])) {
      const safe = nearest(
        state,
        start,
        (t, i) => !neighbors(i).some((j) => state.tiles[j].fire > 0),
      );
      if (safe !== undefined && safe !== start) {
        const step = stepTowards(state, start, safe);
        u.x = step % COLS;
        u.y = Math.floor(step / COLS);
        u.task = "Seeking safety";
        u.source = "Local survival behavior";
        u.thought =
          "The world around me is dangerous. I need a safe route to solid ground.";
      } else {
        u.task = "Stranded — restore land nearby";
        u.source = "Local survival behavior";
        u.thought =
          "I cannot find a safe route. I need nearby land, or rain to put out the fire.";
      }
      u.target = undefined;
      u.energy = Math.max(5, u.energy - 1);
      return u;
    }
    if (u.aiUntil < state.tick) {
      u.source = "Local behavior";
      if (conditions.food < 45) u.goal = "gather";
      else if (index % 3 === 0) u.goal = "salvage";
      else if (index % 3 === 1) u.goal = "explore";
      else u.goal = conditions.morale < 65 ? "organize" : "gather";
    }
    if (u.energy < 15 || (u.task === "Resting" && u.energy < 75)) {
      u.task = "Resting";
      u.thought = "I need a short rest before I can help again.";
      u.energy = Math.min(100, u.energy + 8);
      return u;
    }
    const targetValid =
      u.target !== undefined && walkable(state.tiles[u.target]);
    if (!targetValid) {
      if (u.goal === "gather")
        u.target = nearest(
          state,
          start,
          (t) => (t.object === "berries" || t.object === "farm") && t.stock > 0,
        );
      else if (u.goal === "salvage")
        u.target = nearest(
          state,
          start,
          (t, i) =>
            (t.object === "tree" && t.stock > 0) ||
            neighbors(i).some(
              (j) =>
                state.tiles[j].terrain === "mountain" &&
                state.tiles[j].stock > 0,
            ),
        );
      else if (
        u.goal === "shelter" ||
        u.goal === "research" ||
        u.goal === "organize"
      )
        u.target = nearest(state, start, (t) => t.object === "house");
      else if (u.goal === "irrigate")
        u.target = nearest(state, start, (t) => t.object === "farm");
      else
        u.target = nearest(
          state,
          start,
          (_, i) =>
            noise(i, state.tick + index) > 0.98 &&
            Math.abs((i % COLS) - u.x) + Math.abs(Math.floor(i / COLS) - u.y) >
              4,
        );
    }
    const labels: Record<ActionId, string> = {
      gather: "Foraging for food",
      salvage: "Collecting materials",
      shelter: "Tending the settlement",
      irrigate: "Tending the fields",
      organize: "Meeting other citizens",
      research: "Studying at home",
      explore: "Exploring the island",
    };
    u.task = labels[u.goal];
    if (u.source === "Local behavior")
      u.thought =
        u.goal === "gather"
          ? `Food is at ${conditions.food}/100. I am looking for a harvest we can share.`
          : u.goal === "salvage"
            ? "Timber and stone could help us build a better home."
            : u.goal === "organize"
              ? "We should stay together through these changes."
              : "I wonder what lies beyond the next bend in the river.";
    if (u.target === undefined) {
      u.task = "No reachable resources";
      u.thought =
        "I cannot reach what I need. A land bridge or some new resources would help.";
      return u;
    }
    if (start !== u.target) {
      const step = stepTowards(state, start, u.target);
      if (step === start) u.target = undefined;
      else {
        u.x = step % COLS;
        u.y = Math.floor(step / COLS);
        u.energy = Math.max(5, u.energy - 0.3);
      }
      return u;
    }
    if (state.tick % 5 === index % 5) {
      const tile = state.tiles[start];
      if (u.goal === "gather" && tile.stock > 0) {
        tile.stock--;
        changes.food++;
        u.energy = Math.min(100, u.energy + 2);
      } else if (u.goal === "salvage") {
        if (tile.object === "tree" && tile.stock > 0) {
          tile.stock--;
          changes.materials++;
          if (tile.stock === 0) tile.object = null;
        } else {
          const rock = neighbors(start).find(
            (i) =>
              state.tiles[i].terrain === "mountain" && state.tiles[i].stock > 0,
          );
          if (rock !== undefined) {
            state.tiles[rock].stock--;
            changes.materials++;
          }
        }
      } else if (u.goal === "organize") changes.morale++;
      else if (u.goal === "research") changes.knowledge++;
      else if (u.goal === "irrigate" && tile.object === "farm")
        tile.stock = Math.min(40, tile.stock + 2);
      u.target = undefined;
    }
    return u;
  });
  if (state.tick % 30 === 0) {
    changes.food -= Math.max(1, Math.ceil(state.units.length / 2));
    if (conditions.food < 10) changes.morale -= 2;
  }
  if (state.tick % 20 === 0 && conditions.weather !== "Drought")
    for (const t of state.tiles)
      if (t.object === "farm") t.stock = Math.min(40, t.stock + 2);
  return { state, changes };
}
export function applySandboxAction(
  state: Sandbox,
  name: string,
  action: ActionId,
  thought: string,
  source: string,
): Sandbox {
  let next = {
    ...state,
    tiles: state.tiles.slice(),
    units: state.units.map((u) =>
      u.name === name
        ? {
            ...u,
            goal: action,
            thought,
            source,
            aiUntil: state.tick + 90,
            target: undefined,
          }
        : u,
    ),
  };
  if (action === "shelter" || action === "irrigate") {
    const unit = next.units.find((u) => u.name === name);
    const start = unit ? indexOf(unit.x, unit.y) : indexOf(20, 15);
    const spot = nearest(
      next,
      start,
      (t) => t.terrain === "grass" && !t.object,
    );
    if (spot !== undefined)
      next.tiles[spot] = {
        ...next.tiles[spot],
        object: action === "shelter" ? "house" : "farm",
        stock: action === "irrigate" ? 25 : 0,
      };
  }
  return addLog(
    next,
    `${name} chose to ${action === "gather" ? "gather food" : action === "salvage" ? "collect materials" : action === "shelter" ? "build a shelter" : action === "irrigate" ? "irrigate the fields" : action === "organize" ? "bring people together" : action === "research" ? "research a solution" : "explore"}.`,
  );
}
export function readSandbox(
  value: unknown,
  citizens: SandboxCitizen[],
): Sandbox {
  const fresh = createSandbox();
  if (!value || typeof value !== "object") return syncUnits(fresh, citizens);
  const s = value as Sandbox;
  if (
    s.version !== 1 ||
    !Array.isArray(s.tiles) ||
    s.tiles.length !== COLS * ROWS ||
    !s.tiles.every(
      (t) =>
        t &&
        ["water", "grass", "sand", "mountain"].includes(t.terrain) &&
        [null, "tree", "berries", "house", "farm"].includes(t.object) &&
        Number.isFinite(t.fire) &&
        Number.isFinite(t.stock),
    )
  )
    return syncUnits(fresh, citizens);
  const units = Array.isArray(s.units)
    ? s.units
        .filter(
          (u) =>
            u &&
            typeof u.name === "string" &&
            Number.isInteger(u.x) &&
            Number.isInteger(u.y) &&
            inside(u.x, u.y) &&
            Number.isFinite(u.energy) &&
            typeof u.thought === "string" &&
            typeof u.source === "string" &&
            [
              "gather",
              "salvage",
              "shelter",
              "irrigate",
              "organize",
              "research",
              "explore",
            ].includes(u.goal),
        )
        .map((u) => ({ ...u, target: undefined }))
    : [];
  return syncUnits(
    {
      ...fresh,
      tiles: s.tiles,
      units,
      tick: Number.isInteger(s.tick) ? s.tick : 0,
      edits: Number.isInteger(s.edits) ? s.edits : 0,
      lastChange:
        typeof s.lastChange === "string" ? s.lastChange : fresh.lastChange,
      log: Array.isArray(s.log)
        ? s.log.filter((l) => l && typeof l.text === "string").slice(0, 8)
        : [],
    },
    citizens,
  );
}
export function sandboxSummary(state: Sandbox): string {
  return `Latest change: ${state.lastChange} Map: ${state.tiles.filter((t) => t.fire > 0).length} burning tiles, ${state.tiles.filter((t) => t.object === "tree").length} forest tiles, ${state.tiles.filter((t) => t.object === "house").length} homes. Citizens: ${state.units.map((u) => `${u.name}: ${u.task}, energy ${Math.round(u.energy)}%`).join("; ")}.`;
}
