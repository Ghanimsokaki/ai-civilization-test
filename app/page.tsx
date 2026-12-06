"use client";
import { useState, useEffect, useRef } from "react";
import {
  Globe2,
  MessagesSquare,
  Users,
  BookOpen,
  Settings,
  ChevronDown,
  ArrowUpRight,
  Plus,
  Play,
  Pause,
  ArrowRight,
  Sparkles,
  Sprout,
  Hammer,
  Heart,
  X,
  Check,
  Send,
  Sun,
  Minus,
  Maximize2,
  Layers,
  Volume2,
  VolumeX,
  ExternalLink,
  KeyRound,
  Loader2,
  Compass,
  Leaf,
  Flag,
  Clock3,
  RotateCcw,
  Download,
  Menu,
} from "lucide-react";
import WorldMap from "./world-map";
import SandboxWorld from "./sandbox-world";
import {
  createSandbox,
  syncUnits,
  readSandbox,
  paintWorld,
  tickSandbox,
  applySandboxAction,
  sandboxSummary,
  walkable,
  indexOf,
  type Sandbox,
  type Tool,
} from "./sandbox-engine";
import EventLab, { WorldConditions } from "./event-lab";
import {
  actions,
  actualChanges,
  applyAction,
  applyChanges,
  demoReaction,
  initialScenario,
  readScenario,
  type Scenario,
  type WorldEvent,
  type EventDraft,
  type Conditions,
  type ActionId,
} from "./simulation";

type Citizen = {
  name: string;
  role: string;
  letter: string;
  color: string;
  trait: string;
  description: string;
};
type Message = { name: string; text: string; time: string; model?: string };
type EventItem = { title: string; detail: string; kind: string; day: number };
const initialCitizens: Citizen[] = [
  {
    name: "Atlas",
    role: "The architect",
    letter: "A",
    color: "terracotta",
    trait: "Analytical · Ambitious",
    description:
      "Sees possibility in every empty plot. Plans our settlements, builds connections, and always thinks three steps ahead.",
  },
  {
    name: "Nova",
    role: "The explorer",
    letter: "N",
    color: "teal",
    trait: "Curious · Inventive",
    description:
      "An insatiable curiosity for the world beyond. Discovers resources, asks unexpected questions, and brings new ideas home.",
  },
  {
    name: "Sage",
    role: "The philosopher",
    letter: "S",
    color: "purple",
    trait: "Thoughtful · Empathetic",
    description:
      "Believes a civilization is only as strong as its people. Nurtures culture, mediates disagreements, and asks why.",
  },
];
const initialMessages: Message[] = [
  {
    name: "Atlas",
    text: "A new beginning. I suggest we build our first gathering place near the river. Every great civilization starts with a place to come together.",
    time: "09:41",
  },
  {
    name: "Nova",
    text: "I spotted fertile land to the east! A small farm there could support us while we explore. What do you think?",
    time: "09:42",
  },
  {
    name: "Sage",
    text: "Before we decide what to build, perhaps we should ask: what kind of world do we want to create?",
    time: "09:43",
  },
];
const initialEvents: EventItem[] = [
  {
    title: "A place to call home",
    detail: "Atlas founded the first settlement.",
    kind: "build",
    day: 1,
  },
  {
    title: "Beyond the familiar",
    detail: "Nova discovered the eastern meadows.",
    kind: "explore",
    day: 1,
  },
  {
    title: "The first conversation",
    detail: "Your citizens formed a council.",
    kind: "chat",
    day: 1,
  },
];
const demoReplies: Record<string, string[]> = {
  Atlas: [
    "A strong civilization needs a shared foundation. I propose we build a workshop near the river, then connect each home with a footpath. Shall we make that our next priority?",
    "I have been mapping out our settlement. If we put our resources into a granary now, we can spend the next season building something extraordinary together.",
  ],
  Nova: [
    "I followed the river this morning and found a clearing with rich soil! What if we turn it into a community garden? It could feed our settlement and give us a place to experiment.",
    "There is so much left to discover. I would love to organize an expedition beyond the eastern woodland, but I think we should ask the whole council first.",
  ],
  Sage: [
    "A beautiful idea. Before we act, let us consider who benefits and what we might leave behind. A thriving civilization makes room for different ways of seeing the world.",
    "Our most valuable resource is trust. I suggest a gathering where every citizen can share one hope for our future. What would yours be?",
  ],
};
const nav = [
  { name: "Overview", icon: Globe2 },
  { name: "World events", icon: Flag },
  { name: "The council", icon: MessagesSquare },
  { name: "Citizens", icon: Users },
  { name: "Chronicle", icon: BookOpen },
];
export default function Home() {
  const [tab, setTab] = useState("Overview");
  const [citizens, setCitizens] = useState(initialCitizens);
  const [messages, setMessages] = useState(initialMessages);
  const [events, setEvents] = useState(initialEvents);
  const [day, setDay] = useState(1);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [selected, setSelected] = useState("Everyone");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<string | null>(null);
  const [key, setKey] = useState("");
  const [serverKey, setServerKey] = useState(false);
  const [notice, setNotice] = useState("");
  const [zoom, setZoom] = useState(1);
  const [layer, setLayer] = useState("Citizens");
  const [sound, setSound] = useState(false);
  const [worldName, setWorldName] = useState("New Eden");
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState("The inventor");
  const [mobileNav, setMobileNav] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [storageFailed, setStorageFailed] = useState(false);
  const [sandbox, setSandbox] = useState<Sandbox>(() =>
    syncUnits(createSandbox(), initialCitizens),
  );
  const sandboxRef = useRef(sandbox);
  function updateSandbox(next: Sandbox) {
    sandboxRef.current = next;
    setSandbox(next);
  }
  const [scenario, setScenario] = useState<Scenario>(initialScenario);
  const [observing, setObserving] = useState<string | null>(null);
  const scenarioRef = useRef<Scenario>(initialScenario);
  function updateScenario(next: Scenario) {
    scenarioRef.current = next;
    setScenario(next);
  }
  const runVersion = useRef(0);
  const audioRef = useRef<AudioContext | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const busyRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("synthesis-world");
      if (saved) {
        const s = JSON.parse(saved);
        if (
          Array.isArray(s.citizens) &&
          s.citizens.length > 0 &&
          s.citizens.length <= 8 &&
          s.citizens.every(
            (c: Citizen) =>
              c &&
              typeof c.name === "string" &&
              c.name.length > 0 &&
              c.name.length <= 24 &&
              typeof c.role === "string" &&
              typeof c.trait === "string" &&
              typeof c.description === "string" &&
              typeof c.letter === "string" &&
              ["terracotta", "teal", "purple"].includes(c.color),
          ) &&
          Array.isArray(s.messages) &&
          Array.isArray(s.events) &&
          Number.isInteger(s.day) &&
          s.day > 0
        ) {
          setCitizens(s.citizens);
          setMessages(
            s.messages
              .filter(
                (m: Message) =>
                  m &&
                  typeof m.name === "string" &&
                  typeof m.text === "string" &&
                  typeof m.time === "string",
              )
              .slice(-100),
          );
          setEvents(
            s.events
              .filter(
                (e: EventItem) =>
                  e &&
                  typeof e.title === "string" &&
                  typeof e.detail === "string" &&
                  typeof e.kind === "string" &&
                  Number.isInteger(e.day),
              )
              .slice(0, 100),
          );
          setDay(s.day);
          setWorldName(
            typeof s.worldName === "string"
              ? s.worldName.slice(0, 30)
              : "New Eden",
          );
          updateScenario(readScenario(s.scenario));
          updateSandbox(readSandbox(s.sandbox, s.citizens));
        }
      }
    } catch {}
    setLoaded(true);
    fetch("/api/chat")
      .then((r) => r.json())
      .then((d) => setServerKey(!!d.configured))
      .catch(() => {});
    return () => abortRef.current?.abort();
  }, []);
  useEffect(() => {
    if (loaded)
      try {
        localStorage.setItem(
          "synthesis-world",
          JSON.stringify({
            citizens,
            messages: messages.slice(-100),
            events: events.slice(0, 100),
            day,
            worldName,
            scenario,
            sandbox,
          }),
        );
        setStorageFailed(false);
      } catch {
        setStorageFailed(true);
      }
  }, [loaded, citizens, messages, events, day, worldName, scenario, sandbox]);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      const result = tickSandbox(
        sandboxRef.current,
        scenarioRef.current.conditions,
        citizens,
      );
      updateSandbox(result.state);
      if (Object.values(result.changes).some(Boolean))
        updateScenario({
          ...scenarioRef.current,
          conditions: applyChanges(
            scenarioRef.current.conditions,
            result.changes,
          ),
        });
    }, 700 / speed);
    return () => clearInterval(timer);
  }, [running, speed, citizens]);
  useEffect(() => {
    if (tab !== "The council") return;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, busy, tab]);
  useEffect(() => {
    if (!mobileNav) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileNav(false);
    };
    document.addEventListener("keydown", escape);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", escape);
    };
  }, [mobileNav]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 5500);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      void advance();
    }, 18000 / speed);
    return () => clearInterval(t);
  }, [running, speed, day, citizens, key, serverKey, messages, sound]);
  useEffect(() => {
    if (!modal) return;
    const previous = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() => {
      const dialog = document.querySelector(".modal");
      (
        dialog?.querySelector(
          "[autofocus],input,select,button",
        ) as HTMLElement | null
      )?.focus();
    });
    function handle(e: KeyboardEvent) {
      if (e.key === "Escape") setModal(null);
      if (e.key === "Tab") {
        const items = Array.from(
          document.querySelectorAll<HTMLElement>(
            ".modal button:not(:disabled),.modal input,.modal select,.modal a[href]",
          ),
        );
        const first = items[0],
          last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    }
    document.addEventListener("keydown", handle);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handle);
      previous?.focus();
    };
  }, [modal]);
  const live = !!key || serverKey;
  function chime() {
    if (!sound) return;
    try {
      const ctx = audioRef.current || (audioRef.current = new AudioContext());
      void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.035, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch {}
  }
  function time() {
    return new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  async function reply(
    name: string,
    prompt: string,
    history: Message[],
    reaction?: { event: WorldEvent; world: Conditions },
  ) {
    const citizen = citizens.find((c) => c.name === name) || citizens[0];
    if (!live) {
      await new Promise((r) => setTimeout(r, 800));
      if (reaction)
        return demoReaction(citizen, reaction.event, reaction.world);
      if (scenarioRef.current.interventions.length) {
        const world = scenarioRef.current.conditions;
        return {
          text: `Our world is now facing ${world.weather.toLowerCase()} conditions, with food at ${world.food}/100 and morale at ${world.morale}/100. We must work within our current rule: ${world.rule} I suggest we focus on ${world.food < 50 ? "restoring our food supplies" : "supporting each other and preparing for the next challenge"}.`,
          model: "Offline demo · condition-aware scripted response",
        };
      }
      return {
        text:
          demoReplies[name]?.[day % 2] ||
          `As ${citizen.role.toLowerCase()}, I would love to help ${worldName} flourish. Let us work together on a project that benefits everyone.`,
        model: "Offline demo · scripted response",
      };
    }
    const controller = new AbortController();
    abortRef.current = controller;
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        apiKey: key || undefined,
        citizen,
        worldName,
        day,
        prompt:
          prompt +
          "\nSandbox surroundings: " +
          sandboxSummary(sandboxRef.current),
        messages: history.slice(-10),
        world: reaction?.world || scenarioRef.current.conditions,
        reaction: !!reaction,
        recentEvents: scenarioRef.current.interventions
          .slice(0, 5)
          .map((e) => ({ title: e.title, description: e.description })),
        worldEvent: reaction
          ? {
              title: reaction.event.title,
              description: reaction.event.description,
            }
          : undefined,
      }),
      signal: controller.signal,
    });
    const data = await res.json();
    if (!res.ok)
      throw new Error(
        data.error || "The council could not connect. Please try again.",
      );
    return data as { text: string; model: string; action?: ActionId };
  }
  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    if (!input.trim() || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    const text = input.trim();
    setInput("");
    const history = [...messages, { name: "You", text, time: time() }];
    setMessages(history);
    const speaker =
      selected === "Everyone"
        ? citizens[messages.length % citizens.length].name
        : selected;
    try {
      const data = await reply(speaker, text, history);
      chime();
      setMessages((m) => [
        ...m,
        { name: speaker, text: data.text, time: time(), model: data.model },
      ]);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Connection failed");
      setRunning(false);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  async function advance() {
    if (busyRef.current) return;
    if (
      scenarioRef.current.interventions.some((e) => e.status !== "complete")
    ) {
      setRunning(false);
      setNotice(
        "Continue or end your event observation before starting the simulation.",
      );
      return;
    }
    busyRef.current = true;
    setBusy(true);
    const version = runVersion.current;
    const speaker = citizens[day % citizens.length];
    const world = { ...scenarioRef.current.conditions };
    const turnEvent: WorldEvent = {
      title: "Life in the sandbox",
      description: sandboxSummary(sandboxRef.current),
      changes: { food: 0, materials: 0, morale: 0, knowledge: 0 },
      weather: world.weather,
      rule: world.rule,
      id: "turn",
      day: day + 1,
      before: world,
      afterImpact: world,
      participants: [],
      reactions: [],
      status: "pending",
    };
    try {
      const data = await reply(
        speaker.name,
        `It is day ${day + 1}. Choose your next action based on the actual world around you. ${turnEvent.description}`,
        messages,
        { event: turnEvent, world },
      );
      if (version !== runVersion.current) return;
      if (!data.action)
        throw new Error("The AI did not choose an action. Try again.");
      const after = applyAction(scenarioRef.current.conditions, data.action);
      updateScenario({ ...scenarioRef.current, conditions: after });
      updateSandbox(
        applySandboxAction(
          sandboxRef.current,
          speaker.name,
          data.action,
          data.text,
          data.model,
        ),
      );
      chime();
      setDay((d) => d + 1);
      setMessages((m) => [
        ...m,
        {
          name: speaker.name,
          text: `${data.text} [Action: ${actions[data.action!].label}]`,
          time: time(),
          model: data.model,
        },
      ]);
      setEvents((e) => [
        {
          title: `${speaker.name}: ${actions[data.action!].label}`,
          detail: data.text,
          kind: "build",
          day: day + 1,
        },
        ...e,
      ]);
    } catch (e) {
      if (version === runVersion.current) {
        setNotice(e instanceof Error ? e.message : "Connection failed");
        setRunning(false);
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  function paintSandbox(tool: Tool, x: number, y: number, radius: number) {
    updateSandbox(paintWorld(sandboxRef.current, tool, x, y, radius));
  }
  function spawnHuman(x: number, y: number) {
    if (busyRef.current) {
      setNotice("Wait for the current AI decision before adding a human.");
      return;
    }
    if (citizens.length >= 8) {
      setNotice("This little world supports up to 8 AI citizens.");
      return;
    }
    if (!walkable(sandboxRef.current.tiles[indexOf(x, y)])) {
      setNotice("Place your human on safe, walkable land.");
      return;
    }
    const names = [
      "River",
      "Orion",
      "Mira",
      "Rowan",
      "Luna",
      "Ash",
      "Ember",
      "Sol",
    ];
    const name = names.find((n) => !citizens.some((c) => c.name === n))!;
    const role = [
      "The farmer",
      "The inventor",
      "The diplomat",
      "The scientist",
    ][citizens.length % 4];
    const citizen: Citizen = {
      name,
      role,
      letter: name[0],
      color: ["terracotta", "teal", "purple"][citizens.length % 3],
      trait: "Independent · Curious",
      description: `A new mind finding their place in ${worldName}.`,
    };
    const next = [...citizens, citizen];
    setCitizens(next);
    const synced = syncUnits(sandboxRef.current, next);
    updateSandbox({
      ...synced,
      lastChange: `${name} appeared in the world.`,
      units: synced.units.map((u) => (u.name === name ? { ...u, x, y } : u)),
    });
    setEvents((e) => [
      {
        title: "A new human arrives",
        detail: `${name} appeared in the world as ${role.toLowerCase()}.`,
        kind: "chat",
        day,
      },
      ...e,
    ]);
    setNotice(`${name} is exploring their new world.`);
  }
  function toggleWorld() {
    if (running) {
      runVersion.current++;
      abortRef.current?.abort();
      setRunning(false);
      return;
    }
    if (
      scenarioRef.current.interventions.some((e) => e.status !== "complete")
    ) {
      setTab("World events");
      setNotice("Continue or end the event observation first.");
      return;
    }
    setRunning(true);
    void advance();
  }
  function applyWorldEvent(draft: EventDraft) {
    if (
      busyRef.current ||
      scenarioRef.current.interventions.some((e) => e.status !== "complete")
    )
      return;
    const before = { ...scenarioRef.current.conditions };
    const afterImpact = {
      ...applyChanges(before, draft.changes),
      weather: draft.weather,
      rule: draft.rule || before.rule,
    };
    const event: WorldEvent = {
      ...draft,
      id: crypto.randomUUID(),
      day,
      before,
      afterImpact,
      participants: citizens.map(({ name, role, trait }) => ({
        name,
        role,
        trait,
      })),
      reactions: [],
      status: "pending",
    };
    const next = {
      conditions: afterImpact,
      interventions: [event, ...scenarioRef.current.interventions].slice(0, 50),
    };
    updateScenario(next);
    setRunning(false);
    setSelected("Everyone");
    const announcement: Message = {
      name: "World",
      text: `${event.title}: ${event.description}${event.rule ? " New rule: " + event.rule : ""}`,
      time: time(),
    };
    setMessages((m) => [...m, announcement]);
    setEvents((e) => [
      { title: event.title, detail: event.description, kind: "world", day },
      ...e,
    ]);
    void observeEvent(event, [...messages, announcement]);
  }
  async function observeEvent(
    event: WorldEvent,
    history: Message[] = messages,
  ) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setRunning(false);
    setObserving(event.id);
    updateScenario({
      ...scenarioRef.current,
      interventions: scenarioRef.current.interventions.map((e) =>
        e.id === event.id ? { ...e, status: "pending", error: undefined } : e,
      ),
    });
    let world = { ...scenarioRef.current.conditions };
    let record = { ...event, error: undefined };
    let conversation = [...history];
    try {
      for (const citizen of event.participants) {
        if (record.reactions.some((r) => r.name === citizen.name)) continue;
        const result = await reply(
          citizen.name,
          `The creator changed our world: ${event.title}. ${event.description} Choose one action to take now. Consider the world rule, current supplies, and what earlier citizens have done.`,
          conversation,
          { event: record, world },
        );
        if (!result.action || !Object.hasOwn(actions, result.action))
          throw new Error(
            "The citizen did not choose a valid action. Please retry.",
          );
        const after = applyAction(world, result.action);
        const changes = actualChanges(world, after);
        world = after;
        updateSandbox(
          applySandboxAction(
            sandboxRef.current,
            citizen.name,
            result.action,
            result.text,
            result.model,
          ),
        );
        record = {
          ...record,
          reactions: [
            ...record.reactions,
            {
              name: citizen.name,
              text: result.text,
              model: result.model,
              action: result.action,
              changes,
            },
          ],
        };
        updateScenario({
          ...scenarioRef.current,
          conditions: world,
          interventions: scenarioRef.current.interventions.map((e) =>
            e.id === event.id ? { ...record, status: "pending" } : e,
          ),
        });
        const response: Message = {
          name: citizen.name,
          text: `${result.text} [Action: ${actions[result.action].label}]`,
          model: result.model,
          time: time(),
        };
        conversation = [...conversation, response];
        setMessages((m) => [...m, response]);
        setEvents((e) => [
          {
            title: `${citizen.name}: ${actions[result.action!].label}`,
            detail: `In response to “${event.title}”. ${actions[result.action!].description}`,
            kind: "build",
            day: event.day,
          },
          ...e,
        ]);
        chime();
      }
      updateScenario({
        ...scenarioRef.current,
        interventions: scenarioRef.current.interventions.map((e) =>
          e.id === event.id
            ? { ...record, status: "complete", after: world }
            : e,
        ),
      });
      setNotice(
        "Every citizen has responded. See their actions and the net effect below.",
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not observe the citizens. Please try again.";
      updateScenario({
        ...scenarioRef.current,
        interventions: scenarioRef.current.interventions.map((e) =>
          e.id === event.id
            ? { ...record, status: "interrupted", error: message }
            : e,
        ),
      });
      setNotice(message);
    } finally {
      busyRef.current = false;
      setBusy(false);
      setObserving(null);
    }
  }
  function endObservation(id: string) {
    if (busyRef.current) return;
    updateScenario({
      ...scenarioRef.current,
      interventions: scenarioRef.current.interventions.map((e) =>
        e.id === id
          ? {
              ...e,
              status: "complete",
              after: { ...scenarioRef.current.conditions },
              error: undefined,
            }
          : e,
      ),
    });
  }
  function selectAgent(name: string) {
    setSelected(name);
    setTab("The council");
  }
  function exportWorld() {
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            { worldName, day, citizens, messages, events, scenario, sandbox },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "synthesis-world.json";
    a.click();
    URL.revokeObjectURL(url);
    setNotice("Your world has been exported.");
  }
  function addCitizen(e: React.FormEvent) {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    if (
      citizens.some((c) => c.name.toLowerCase() === name.toLowerCase()) ||
      ["you", "everyone"].includes(name.toLowerCase())
    ) {
      setNotice("Please choose a unique citizen name.");
      return;
    }
    if (citizens.length >= 8) {
      setNotice("Your settlement has room for up to 8 citizens.");
      return;
    }
    const next = [
      ...citizens,
      {
        name,
        role: newRole,
        letter: name[0].toUpperCase(),
        color: ["terracotta", "teal", "purple"][citizens.length % 3],
        trait: "Independent · Creative",
        description: `A new voice in ${worldName}, ready to shape a shared future.`,
      },
    ];
    setCitizens(next);
    updateSandbox(syncUnits(sandboxRef.current, next));
    setEvents((e) => [
      {
        title: "A new voice joins us",
        detail: `${name} joined as ${newRole.toLowerCase()}.`,
        kind: "chat",
        day,
      },
      ...e,
    ]);
    setNewName("");
    setModal(null);
    setNotice(`${name} is now a citizen of ${worldName}.`);
  }
  const Avatar = ({
    name,
    small = false,
  }: {
    name: string;
    small?: boolean;
  }) => {
    const c = citizens.find((c) => c.name === name);
    return (
      <span className={`avatar ${c?.color || "human"} ${small ? "small" : ""}`}>
        {c?.letter || (name === "World" ? "✦" : "Y")}
        {!small && <i />}
      </span>
    );
  };
  const EventIcon = ({ kind }: { kind: string }) =>
    kind === "world" ? (
      <Flag size={15} />
    ) : kind === "build" ? (
      <Hammer size={15} />
    ) : kind === "explore" ? (
      <Compass size={15} />
    ) : (
      <MessagesSquare size={15} />
    );
  const renderCouncil = (full = false) => (
    <section className={`panel council-panel ${full ? "full-council" : ""}`}>
      <div className="panel-heading">
        <div className="heading-icon">
          <MessagesSquare size={18} />
          <h2>The council</h2>
          <span className="pill">{citizens.length} minds, one future</span>
        </div>
        <span className="tiny-label">
          <i className="green-dot" /> {live ? "Connected" : "Demo conversation"}
        </span>
      </div>
      <div className="council-tabs">
        {["Everyone", ...citizens.map((c) => c.name)].map((n) => (
          <button
            key={n}
            className={selected === n ? "active" : ""}
            onClick={() => setSelected(n)}
          >
            {n === "Everyone" ? (
              <Users size={14} />
            ) : (
              <span
                className={`mini-dot ${citizens.find((c) => c.name === n)?.color}`}
              />
            )}{" "}
            {n}
          </button>
        ))}
      </div>
      <div className="messages">
        {messages
          .filter(
            (m) =>
              selected === "Everyone" ||
              m.name === selected ||
              m.name === "You" ||
              m.name === "World",
          )
          .map((m, i) => (
            <div className="message" key={i}>
              <Avatar name={m.name} small />
              <div>
                <div className="message-meta">
                  <strong>{m.name}</strong>
                  <span>
                    {citizens.find((c) => c.name === m.name)?.role ||
                      (m.name === "World" ? "World event" : "World creator")}
                  </span>
                  <time>{m.time}</time>
                </div>
                <p>{m.text}</p>
                {m.model && <span className="model-label">{m.model}</span>}
              </div>
            </div>
          ))}
        {busy && (
          <div className="thinking">
            <span className="typing-dot" />
            <span className="typing-dot" />
            <span className="typing-dot" /> A mind is at work...
          </div>
        )}
        <div ref={endRef} />
      </div>
      <form className="chat-compose" onSubmit={send}>
        <span className="compose-star">
          <Sparkles size={18} />
        </span>
        <input
          aria-label="Message the council"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            selected === "Everyone"
              ? "Share a thought with your civilization..."
              : `Talk to ${selected}...`
          }
          maxLength={2000}
        />
        <kbd>↵</kbd>
        <button
          className="send-button"
          disabled={busy || !input.trim()}
          aria-label="Send message"
        >
          <ArrowRight size={18} />
        </button>
      </form>
      <div className="compose-foot">
        <span>You’re not just watching. You’re part of the story.</span>
        <span>
          {live
            ? "Powered by OpenRouter"
            : "Offline demo · connect a key for real AI"}
        </span>
      </div>
    </section>
  );
  return (
    <div className="app-shell">
      {mobileNav && (
        <button
          className="mobile-nav-backdrop"
          aria-label="Close navigation"
          onClick={() => setMobileNav(false)}
        />
      )}
      <aside
        id="workspace-navigation"
        className={`sidebar ${mobileNav ? "mobile-open" : ""}`}
      >
        <a className="brand" href="/" aria-label="Synthesis home">
          <span className="brand-mark">
            <Sparkles size={23} />
          </span>{" "}
          synthesis<span className="brand-period">.</span>
        </a>
        <div className="workspace-label">YOUR WORKSPACE</div>
        <button className="world-switch" onClick={() => setModal("world")}>
          <span className="world-icon">
            <Globe2 size={20} />
          </span>
          <span>
            <strong>{worldName}</strong>
            <small>Your first civilization</small>
          </span>
          <ChevronDown size={15} />
        </button>
        <div className="nav-group">
          {nav.map(({ name, icon: Icon }) => (
            <button
              className={`nav-item ${tab === name ? "active" : ""}`}
              aria-current={tab === name ? "page" : undefined}
              key={name}
              onClick={() => {
                setTab(name);
                setMobileNav(false);
              }}
            >
              <Icon size={18} />
              <span>{name}</span>
              {name === "The council" && (
                <span className="nav-count">{citizens.length}</span>
              )}
              {name === "Overview" && <span className="nav-active-dot" />}
            </button>
          ))}
        </div>
        <div className="sidebar-divider" />
        <button
          className={`nav-item ${tab === "Settings" ? "active" : ""}`}
          onClick={() => {
            setTab("Settings");
            setMobileNav(false);
          }}
        >
          <Settings size={18} />
          <span>World settings</span>
        </button>
        <div className="sidebar-bottom">
          <div className="seed-card">
            <span className="seed-icon">
              <Sprout size={19} />
            </span>
            <h3>
              Small beginnings.
              <br />
              Infinite possibilities.
            </h3>
            <p>
              Every great world starts
              <br />
              with a little curiosity.
            </p>
            <div className="seed-line" />
          </div>
          <button className="connection" onClick={() => setModal("connect")}>
            <span className={`status-dot ${live ? "connected" : ""}`} />
            <div>
              <strong>
                {live ? "AI is connected" : "Explore in demo mode"}
              </strong>
              <small>
                {live
                  ? "Your civilization is ready"
                  : "Connect an API key to go live"}
              </small>
            </div>
            <ArrowUpRight size={16} />
          </button>
          <div className="sidebar-profile">
            <span className="profile-avatar">Y</span>
            <div>
              <strong>Your little universe</strong>
              <small>Creator workspace</small>
            </div>
            <span className="beta">BETA</span>
          </div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-toggle icon-button"
              onClick={() => setMobileNav(!mobileNav)}
              aria-label="Toggle navigation"
              aria-controls="workspace-navigation"
              aria-expanded={mobileNav}
            >
              <Menu size={20} />
            </button>
            <Globe2 size={16} />
            <span>Workspace</span>
            <span className="slash">/</span>
            <strong>{worldName}</strong>
            <ChevronDown size={13} />
          </div>
          <div className="topbar-right">
            <span className="saved">
              <span
                className={storageFailed ? "save-warning-dot" : "green-dot"}
              />{" "}
              {storageFailed
                ? "Not saved — export a backup"
                : "Saved on this device"}
            </span>
            <button
              className="icon-button sound-button"
              title={
                sound ? "Turn off simulation chime" : "Turn on simulation chime"
              }
              onClick={() => {
                setSound(!sound);
                if (!sound) {
                  try {
                    audioRef.current = audioRef.current || new AudioContext();
                    void audioRef.current.resume();
                  } catch {}
                }
                setNotice(
                  !sound
                    ? "A gentle chime will play when a citizen responds."
                    : "Simulation sounds muted.",
                );
              }}
            >
              {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
            <span className="profile-avatar top-profile">Y</span>
          </div>
        </header>
        <div className="page-content">
          {storageFailed && (
            <div className="storage-warning" role="alert">
              <div>
                <strong>Your browser could not save this world.</strong>
                <span>
                  Storage may be full or blocked. Keep this page open and export
                  a backup.
                </span>
              </div>
              <button className="button secondary" onClick={exportWorld}>
                <Download size={14} /> Export world
              </button>
            </div>
          )}
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span /> A WORLD OF MINDS
              </div>
              <h1>
                {tab === "Overview"
                  ? "A new world. A shared future."
                  : tab === "World events"
                    ? "A little change. A different tomorrow."
                    : tab === "The council"
                      ? "Every voice shapes the world."
                      : tab === "Citizens"
                        ? "Meet the minds of tomorrow."
                        : tab === "Chronicle"
                          ? "A story still being written."
                          : "Make this world your own."}
              </h1>
              <p>
                {tab === "Overview"
                  ? "Shape the land. Create life. Watch AI humans find their own way."
                  : tab === "World events"
                    ? "Change the conditions. Set a challenge. See what your citizens choose to do."
                    : tab === "The council"
                      ? "Pull up a chair. Your civilization is listening."
                      : tab === "Citizens"
                        ? "Different perspectives. A little friction. Endless possibility."
                        : tab === "Chronicle"
                          ? "The discoveries, decisions, and small moments that make a civilization."
                          : "Your universe, your rules. Keep things simple or dream a little bigger."}
              </p>
            </div>
            <div className="page-heading-actions">
              <button
                className="button secondary"
                onClick={() => setTab("World events")}
              >
                <Flag size={15} /> Create event
              </button>
              <button
                className="button primary"
                disabled={busy}
                onClick={() => setModal("citizen")}
              >
                <Plus size={16} /> Add citizen
              </button>
            </div>
          </div>
          {tab === "Overview" && (
            <>
              <WorldConditions
                world={scenario.conditions}
                onCreate={() => setTab("World events")}
              />
              <SandboxWorld
                day={day}
                state={sandbox}
                conditions={scenario.conditions}
                worldName={worldName}
                running={running}
                speed={speed}
                busy={busy}
                live={live}
                onPaint={paintSandbox}
                onSpawn={spawnHuman}
                onTalk={selectAgent}
                onToggle={toggleWorld}
                onSpeed={() => setSpeed((s) => (s === 3 ? 1 : s + 1))}
                onEvent={() => setTab("World events")}
              />
              <div className="bottom-layout">
                {renderCouncil()}
                <section className="panel citizens-panel">
                  <div className="panel-heading">
                    <h2>Your citizens</h2>
                    <button
                      className="text-button"
                      onClick={() => setTab("Citizens")}
                    >
                      View all <ArrowUpRight size={14} />
                    </button>
                  </div>
                  {citizens.slice(0, 3).map((c) => (
                    <button
                      className="citizen-row"
                      key={c.name}
                      onClick={() => selectAgent(c.name)}
                    >
                      <Avatar name={c.name} />
                      <div>
                        <strong>
                          {c.name}
                          <span>{c.role}</span>
                        </strong>
                        <small>
                          {c.name === "Atlas"
                            ? "Planning the next chapter"
                            : c.name === "Nova"
                              ? "Following a new idea"
                              : "Contemplating the future"}
                        </small>
                      </div>
                      <MessagesSquare size={15} />
                    </button>
                  ))}
                  <button
                    className="invite-citizen"
                    onClick={() => setModal("citizen")}
                  >
                    <Plus size={17} />
                    <span>A new perspective changes everything</span>
                  </button>
                  <div className="citizen-footer">
                    <span className="green-dot" />
                    {citizens.length} unique personalities. One shared world.
                  </div>
                </section>
              </div>
            </>
          )}
          {tab === "World events" && (
            <EventLab
              sandbox={sandbox}
              scenario={scenario}
              busy={busy}
              observing={observing}
              live={live}
              onApply={applyWorldEvent}
              onResume={(event) => void observeEvent(event)}
              onEnd={endObservation}
              onCouncil={() => {
                setSelected("Everyone");
                setTab("The council");
              }}
            />
          )}
          {tab === "The council" && (
            <div className="council-page">
              {renderCouncil(true)}
              <div className="council-tip">
                <Sparkles size={17} />
                <div>
                  <strong>A conversation, not just a simulation.</strong>
                  <p>
                    Speak to everyone or choose a citizen for a one-on-one
                    conversation.{" "}
                    {live
                      ? "Your messages are sent to OpenRouter."
                      : "Demo replies are scripted. Connect your free API key for real conversations."}
                  </p>
                </div>
              </div>
            </div>
          )}
          {tab === "Citizens" && (
            <div className="citizen-grid">
              {citizens.map((c) => (
                <section className="panel citizen-card" key={c.name}>
                  <div className="citizen-card-top">
                    <Avatar name={c.name} />
                    <span className="pill">
                      <span className="green-dot" /> Settled in
                    </span>
                  </div>
                  <h2>{c.name}</h2>
                  <span className="role-label">{c.role}</span>
                  <p>{c.description}</p>
                  <div className="traits">{c.trait}</div>
                  <button
                    className="button secondary"
                    onClick={() => selectAgent(c.name)}
                  >
                    <MessagesSquare size={16} /> Start a conversation{" "}
                    <ArrowUpRight size={15} />
                  </button>
                </section>
              ))}
              <button className="add-card" onClick={() => setModal("citizen")}>
                <span>
                  <Plus size={26} />
                </span>
                <h3>Make room for a new mind.</h3>
                <p>Who will shape your world next?</p>
              </button>
            </div>
          )}
          {tab === "Chronicle" && (
            <section className="panel chronicle-panel">
              <div className="panel-heading">
                <div className="heading-icon">
                  <BookOpen size={18} />
                  <h2>The story of {worldName}</h2>
                </div>
                <button className="button secondary" onClick={exportWorld}>
                  <Download size={15} /> Export world
                </button>
              </div>
              <div className="timeline">
                {events.map((e, i) => (
                  <div className="timeline-event" key={i}>
                    <span className={`activity-icon ${e.kind}`}>
                      <EventIcon kind={e.kind} />
                    </span>
                    <div>
                      <span className="eyebrow">DAY {e.day}</span>
                      <h2>{e.title}</h2>
                      <p>{e.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
          {tab === "Settings" && (
            <div className="settings-grid">
              <section className="panel settings-card">
                <span className="settings-symbol">
                  <Globe2 />
                </span>
                <h2>A name with possibility.</h2>
                <p>Give your little universe a name that feels like home.</p>
                <label>
                  World name
                  <input
                    value={worldName}
                    maxLength={30}
                    onChange={(e) => setWorldName(e.target.value)}
                  />
                </label>
                <small>Changes are saved automatically on this device.</small>
              </section>
              <section className="panel settings-card">
                <span className="settings-symbol">
                  <KeyRound />
                </span>
                <h2>One key. A world of minds.</h2>
                <p>
                  Connect OpenRouter to bring your citizens to life with free AI
                  models.
                </p>
                <div className="connection-info">
                  <span className={`status-dot ${live ? "connected" : ""}`} />
                  {live
                    ? "Connected to OpenRouter"
                    : "Currently exploring in offline demo"}
                </div>
                <button
                  className="button primary"
                  onClick={() => setModal("connect")}
                >
                  {live ? "Manage connection" : "Connect free API key"}
                  <ArrowUpRight size={15} />
                </button>
              </section>
              <section className="panel settings-card">
                <h2>Keep your story.</h2>
                <p>
                  Your civilization is saved in this browser. Export a copy of
                  its citizens, conversations, and chronicle.
                </p>
                <button className="button secondary" onClick={exportWorld}>
                  <Download size={16} /> Export world
                </button>
              </section>
              <section className="panel settings-card">
                <h2>A fresh beginning.</h2>
                <p>
                  Start over with Atlas, Nova, and Sage. This removes the
                  current world from this device.
                </p>
                <button
                  className="button secondary danger"
                  disabled={busy}
                  onClick={() => {
                    setRunning(false);
                    setModal("reset");
                  }}
                >
                  <RotateCcw size={15} /> Reset civilization
                </button>
              </section>
            </div>
          )}
          <footer className="page-footer">
            <span>
              <span className="footer-mark">✳</span> synthesis{" "}
              <span className="footer-dot">·</span> A little world. A lot of
              possibility.
            </span>
            <button onClick={() => setModal("about")}>
              Built for the beautifully curious <ArrowUpRight size={12} />
            </button>
          </footer>
        </div>
      </main>
      {notice && (
        <div className="toast" role="status">
          <Sparkles size={18} />
          <span>{notice}</span>
          <button
            className="icon-button"
            onClick={() => setNotice("")}
            aria-label="Dismiss"
          >
            <X size={15} />
          </button>
        </div>
      )}
      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModal(null);
          }}
        >
          <section
            className={`modal ${modal === "map" ? "map-modal" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <button
              className="modal-close icon-button"
              onClick={() => setModal(null)}
              aria-label="Close dialog"
            >
              <X size={20} />
            </button>
            {modal === "citizen" && (
              <>
                <span className="modal-symbol">
                  <Users size={26} />
                </span>
                <div className="eyebrow">A NEW PERSPECTIVE</div>
                <h2 id="modal-title">Every mind makes a difference.</h2>
                <p>
                  Invite a new personality into {worldName}. Give them a name
                  and a purpose — they’ll find their own voice.
                </p>
                <form onSubmit={addCitizen}>
                  <label>
                    Citizen’s name
                    <input
                      autoFocus
                      placeholder="e.g. Orion"
                      maxLength={24}
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      required
                    />
                  </label>
                  <label>
                    Their role
                    <select
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value)}
                    >
                      {[
                        "The inventor",
                        "The artist",
                        "The diplomat",
                        "The scientist",
                        "The guardian",
                        "The storyteller",
                        "The farmer",
                      ].map((r) => (
                        <option key={r}>{r}</option>
                      ))}
                    </select>
                  </label>
                  <div className="form-note">
                    <Sparkles size={15} />
                    Citizens are AI personalities, not separate provider models.
                  </div>
                  <button className="button primary wide" type="submit">
                    <Plus size={16} /> Welcome to {worldName}
                  </button>
                </form>
              </>
            )}
            {modal === "connect" && (
              <>
                <span className="modal-symbol">
                  <KeyRound size={25} />
                </span>
                <div className="eyebrow">BRING YOUR WORLD TO LIFE</div>
                <h2 id="modal-title">One free key. Infinite ideas.</h2>
                <p>
                  Use an OpenRouter key to give every citizen a real AI voice
                  through <strong>openrouter/free</strong>.
                </p>
                <ol className="connect-steps">
                  <li>
                    <span>1</span>
                    <div>
                      Create a free account at{" "}
                      <a
                        href="https://openrouter.ai/keys"
                        target="_blank"
                        rel="noreferrer"
                      >
                        OpenRouter <ExternalLink size={12} />
                      </a>
                    </div>
                  </li>
                  <li>
                    <span>2</span>
                    <div>
                      Create an API key. No paid model is used by this app.
                    </div>
                  </li>
                  <li>
                    <span>3</span>
                    <div>
                      Paste it below, or add <code>OPENROUTER_API_KEY</code> in
                      Vercel.
                    </div>
                  </li>
                </ol>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const el = e.currentTarget.elements.namedItem(
                      "apiKey",
                    ) as HTMLInputElement;
                    const value = el.value.trim();
                    if (value.length < 12) {
                      setNotice("Please enter a valid OpenRouter API key.");
                      return;
                    }
                    setKey(value);
                    setModal(null);
                    setNotice(
                      "Key added for this session. Your next message will use live AI.",
                    );
                  }}
                >
                  <label>
                    OpenRouter API key
                    <input
                      autoFocus
                      type="password"
                      name="apiKey"
                      placeholder="sk-or-v1-..."
                      autoComplete="off"
                      defaultValue={key}
                      required
                    />
                  </label>
                  <div className="form-note">
                    <KeyRound size={14} />
                    Kept in memory only. Never saved to browser storage.
                  </div>
                  <button className="button primary wide" type="submit">
                    Connect my civilization <ArrowRight size={16} />
                  </button>
                </form>
                {key && (
                  <button
                    className="text-button disconnect"
                    onClick={() => {
                      setKey("");
                      setRunning(false);
                      setModal(null);
                      setNotice("Session key removed.");
                    }}
                  >
                    Remove session key
                  </button>
                )}
                <p className="api-disclaimer">
                  Free usage has rate limits and model availability can change.
                  GPT, Gemini, and Claude are not included as free models.
                  Citizen identities are role-play personas. Only send
                  information you are comfortable sharing with OpenRouter and
                  its providers.
                </p>
              </>
            )}
            {modal === "world" && (
              <>
                <span className="modal-symbol">
                  <Globe2 size={26} />
                </span>
                <h2 id="modal-title">Your little universe.</h2>
                <p>
                  You’re building {worldName}, a world with {citizens.length}{" "}
                  minds and {day} days of possibility.
                </p>
                <label>
                  World name
                  <input
                    value={worldName}
                    maxLength={30}
                    onChange={(e) => setWorldName(e.target.value)}
                  />
                </label>
                <button
                  className="button primary wide"
                  onClick={() => setModal(null)}
                >
                  Back to my world <ArrowRight size={16} />
                </button>
              </>
            )}
            {modal === "reset" && (
              <>
                <span className="modal-symbol">
                  <RotateCcw size={26} />
                </span>
                <h2 id="modal-title">Start a new chapter?</h2>
                <p>
                  Your current citizens, conversations, and chronicle will be
                  removed from this device. Export your world first if you’d
                  like to keep it.
                </p>
                <button className="button secondary wide" onClick={exportWorld}>
                  <Download size={16} /> Export before resetting
                </button>
                <button
                  className="button primary wide"
                  disabled={busy}
                  onClick={() => {
                    setRunning(false);
                    setCitizens(initialCitizens);
                    setMessages(initialMessages);
                    setEvents(initialEvents);
                    setDay(1);
                    updateScenario(initialScenario);
                    updateSandbox(syncUnits(createSandbox(), initialCitizens));
                    setWorldName("New Eden");
                    setSelected("Everyone");
                    setModal(null);
                    setTab("Overview");
                    setNotice("A fresh world is waiting for you.");
                  }}
                >
                  Start fresh
                </button>
              </>
            )}
            {modal === "map" && (
              <>
                <h2 id="modal-title">
                  {worldName} <span className="pill">Day {day}</span>
                </h2>
                <WorldMap
                  conditions={scenario.conditions}
                  day={day}
                  selected={selected}
                  onSelect={(n) => {
                    selectAgent(n);
                    setModal(null);
                  }}
                  zoom={1}
                  layer={layer}
                />
                <p>
                  A small settlement. An open future. Click a citizen to hear
                  their ideas.
                </p>
              </>
            )}
            {modal === "about" && (
              <>
                <span className="modal-symbol">
                  <Sparkles size={26} />
                </span>
                <h2 id="modal-title">Give curiosity a home.</h2>
                <p>
                  Synthesis is a little sandbox for big ideas. Create AI
                  personalities, bring them together in a council, and watch
                  their shared story unfold.
                </p>
                <p>
                  The simulation advances while this page is open. Create world
                  events to change supplies, weather, or rules, then watch
                  citizens choose bounded simulation actions. Council chat alone
                  does not spend or create supplies. All actions stay inside
                  this fictional world. Your world is saved locally on this
                  device.
                </p>
                <button
                  className="button primary wide"
                  onClick={() => {
                    setModal("connect");
                  }}
                >
                  Bring your world to life <ArrowRight size={16} />
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
