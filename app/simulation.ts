export const weatherOptions = ["Clear", "Drought", "Storm", "Rain"] as const;
export type Weather = (typeof weatherOptions)[number];
export const metricKeys = ["food", "materials", "morale", "knowledge"] as const;
export type Metric = (typeof metricKeys)[number];
export type Changes = Record<Metric, number>;
export type Conditions = Changes & {
  weather: Weather;
  rule: string;
  shelters: number;
  irrigation: number;
};
export type Participant = { name: string; role: string; trait: string };
export type EventDraft = {
  title: string;
  description: string;
  changes: Changes;
  weather: Weather;
  rule: string;
};
export type Reaction = {
  name: string;
  text: string;
  model: string;
  action: ActionId;
  changes: Changes;
};
export type WorldEvent = EventDraft & {
  id: string;
  day: number;
  before: Conditions;
  afterImpact: Conditions;
  after?: Conditions;
  participants: Participant[];
  reactions: Reaction[];
  status: "pending" | "complete" | "interrupted";
  error?: string;
};
export type Scenario = { conditions: Conditions; interventions: WorldEvent[] };
export const emptyChanges: Changes = {
  food: 0,
  materials: 0,
  morale: 0,
  knowledge: 0,
};
export const initialConditions: Conditions = {
  food: 65,
  materials: 55,
  morale: 70,
  knowledge: 20,
  weather: "Clear",
  rule: "Decisions are discussed together in the council.",
  shelters: 0,
  irrigation: 0,
};
export const initialScenario: Scenario = {
  conditions: initialConditions,
  interventions: [],
};
export const presets: (EventDraft & {
  id: string;
  label: string;
  emoji: string;
})[] = [
  {
    id: "drought",
    label: "A sudden drought",
    emoji: "☀",
    title: "The river runs low",
    description:
      "Rain has not fallen for weeks. Crops are drying out and the settlement must find a way to share its remaining food.",
    changes: { ...emptyChanges, food: -30, morale: -15 },
    weather: "Drought",
    rule: "",
  },
  {
    id: "storm",
    label: "A powerful storm",
    emoji: "☂",
    title: "A storm on the horizon",
    description:
      "A violent storm damages supplies and threatens the homes near the river. The citizens must decide what to protect first.",
    changes: { ...emptyChanges, materials: -25, food: -10, morale: -12 },
    weather: "Storm",
    rule: "",
  },
  {
    id: "discovery",
    label: "A lucky discovery",
    emoji: "✧",
    title: "Riches in the woodland",
    description:
      "An abandoned storehouse full of useful materials is discovered beyond the woodland. Who will decide how these new resources are used?",
    changes: { ...emptyChanges, materials: 30, knowledge: 10, morale: 5 },
    weather: "Clear",
    rule: "",
  },
  {
    id: "festival",
    label: "A day to celebrate",
    emoji: "⚑",
    title: "The first harvest festival",
    description:
      "The creator declares a day of celebration. Citizens can share food, stories, and hopes for the future.",
    changes: { ...emptyChanges, food: -10, morale: 20 },
    weather: "Clear",
    rule: "",
  },
  {
    id: "rule",
    label: "Change the rules",
    emoji: "☷",
    title: "A new way of living",
    description:
      "The council must adapt to a new law: every major project needs the agreement of all citizens. How will they cooperate or disagree?",
    changes: { ...emptyChanges, morale: -5, knowledge: 5 },
    weather: "Clear",
    rule: "Every major project needs the agreement of all citizens.",
  },
  {
    id: "custom",
    label: "Write your own",
    emoji: "＋",
    title: "",
    description: "",
    changes: { ...emptyChanges },
    weather: "Clear",
    rule: "",
  },
];
export const actions = {
  gather: {
    label: "Gather food",
    description: "Forage for food and share it with the settlement.",
    changes: { ...emptyChanges, food: 12, morale: 1 },
    cost: 0,
  },
  salvage: {
    label: "Collect materials",
    description: "Collect timber and salvage useful supplies.",
    changes: { ...emptyChanges, materials: 12 },
    cost: 0,
  },
  shelter: {
    label: "Build a shelter",
    description: "Use materials to build a shared shelter.",
    changes: { ...emptyChanges, materials: -10, morale: 8 },
    cost: 10,
  },
  irrigate: {
    label: "Build irrigation",
    description:
      "Use materials to irrigate the fields and restore food supplies.",
    changes: { ...emptyChanges, materials: -8, food: 10 },
    cost: 8,
  },
  organize: {
    label: "Bring people together",
    description: "Organize a gathering and help the citizens cooperate.",
    changes: { ...emptyChanges, morale: 10 },
    cost: 0,
  },
  research: {
    label: "Research a solution",
    description: "Use supplies to develop new knowledge.",
    changes: { ...emptyChanges, materials: -5, knowledge: 10 },
    cost: 5,
  },
  explore: {
    label: "Explore the surroundings",
    description: "Scout the surroundings for materials and ideas.",
    changes: { ...emptyChanges, materials: 7, knowledge: 5 },
    cost: 0,
  },
} as const;
export type ActionId = keyof typeof actions;
const clamp = (value: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, Math.round(value)));
export function applyChanges(world: Conditions, changes: Changes): Conditions {
  const result = { ...world };
  for (const key of metricKeys) result[key] = clamp(world[key] + changes[key]);
  return result;
}
export function actualChanges(before: Conditions, after: Conditions): Changes {
  return {
    food: after.food - before.food,
    materials: after.materials - before.materials,
    morale: after.morale - before.morale,
    knowledge: after.knowledge - before.knowledge,
  };
}
export function availableActions(world: Conditions): ActionId[] {
  return (Object.keys(actions) as ActionId[]).filter(
    (id) =>
      world.materials >= actions[id].cost &&
      (id !== "shelter" || world.shelters < 10) &&
      (id !== "irrigate" || world.irrigation < 10),
  );
}
export function applyAction(world: Conditions, action: ActionId): Conditions {
  if (!availableActions(world).includes(action))
    throw new Error(
      "This action needs more supplies. Retry the remaining responses.",
    );
  const next = applyChanges(world, actions[action].changes);
  if (action === "shelter") next.shelters += 1;
  if (action === "irrigate") next.irrigation += 1;
  return next;
}
export function demoAction(citizen: Participant, world: Conditions): ActionId {
  const role = citizen.role.toLowerCase();
  const preferred: ActionId = /philosopher|diplomat|artist|storyteller/.test(
    role,
  )
    ? "organize"
    : /architect|guardian/.test(role)
      ? world.weather === "Drought"
        ? "irrigate"
        : "shelter"
      : /explorer/.test(role)
        ? world.food < 55
          ? "gather"
          : "explore"
        : /farmer/.test(role)
          ? "gather"
          : "research";
  return availableActions(world).includes(preferred)
    ? preferred
    : world.food < 50
      ? "gather"
      : "salvage";
}
export function demoReaction(
  citizen: Participant,
  event: WorldEvent,
  world: Conditions,
) {
  const action = demoAction(citizen, world);
  const opening = /philosopher|diplomat|artist|storyteller/i.test(citizen.role)
    ? "We need to listen to one another before fear makes the decision for us."
    : /architect|guardian/i.test(citizen.role)
      ? "We cannot wait for this to solve itself. Let us turn a plan into something useful."
      : "I want to find out what opportunities remain beyond the settlement.";
  const context = event.rule
    ? `Our new rule, “${event.rule}”, changes how we work together.`
    : `“${event.title}” has changed our situation: food is at ${world.food} and morale is at ${world.morale}.`;
  return {
    text: `${context} ${opening} I will ${actions[action].description[0].toLowerCase()}${actions[action].description.slice(1)}`,
    action,
    model: "Offline demo · rule-based reaction",
  };
}
export function readConditions(value: unknown): Conditions | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (
    !metricKeys.every(
      (k) => typeof v[k] === "number" && Number.isFinite(v[k]),
    ) ||
    !weatherOptions.includes(v.weather as Weather) ||
    typeof v.rule !== "string"
  )
    return null;
  return {
    food: clamp(v.food as number),
    materials: clamp(v.materials as number),
    morale: clamp(v.morale as number),
    knowledge: clamp(v.knowledge as number),
    weather: v.weather as Weather,
    rule: v.rule.slice(0, 400),
    shelters: clamp(
      typeof v.shelters === "number" && Number.isFinite(v.shelters)
        ? v.shelters
        : 0,
      0,
      10,
    ),
    irrigation: clamp(
      typeof v.irrigation === "number" && Number.isFinite(v.irrigation)
        ? v.irrigation
        : 0,
      0,
      10,
    ),
  };
}
export function readScenario(value: unknown): Scenario {
  if (!value || typeof value !== "object") return initialScenario;
  const v = value as Partial<Scenario>;
  const conditions = readConditions(v.conditions);
  if (!conditions) return initialScenario;
  const interventions = Array.isArray(v.interventions)
    ? v.interventions
        .filter(
          (e) =>
            e &&
            typeof e.id === "string" &&
            typeof e.title === "string" &&
            typeof e.description === "string" &&
            readConditions(e.before) &&
            readConditions(e.afterImpact) &&
            Array.isArray(e.participants) &&
            e.participants.length <= 8 &&
            e.participants.every(
              (p) =>
                p &&
                typeof p.name === "string" &&
                typeof p.role === "string" &&
                typeof p.trait === "string",
            ) &&
            Array.isArray(e.reactions) &&
            e.reactions.every(
              (r) =>
                r &&
                typeof r.name === "string" &&
                typeof r.text === "string" &&
                Object.hasOwn(actions, r.action) &&
                r.changes &&
                metricKeys.every((k) => typeof r.changes[k] === "number"),
            ),
        )
        .slice(0, 50)
        .map((e) => ({
          ...e,
          status:
            e.status === "complete"
              ? ("complete" as const)
              : ("interrupted" as const),
        }))
    : [];
  return { conditions, interventions };
}
