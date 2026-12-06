import { test, expect } from "@playwright/test";
import {
  createSandbox,
  syncUnits,
  paintWorld,
  tickSandbox,
  readSandbox,
  applySandboxAction,
  indexOf,
  COLS,
  ROWS,
  type Sandbox,
} from "../app/sandbox-engine";
import {
  initialConditions,
  applyAction,
  readScenario,
} from "../app/simulation";
import { parseReactionOutput } from "../app/reaction-output";

const citizens = [
  { name: "Atlas", role: "The architect" },
  { name: "Nova", role: "The explorer" },
  { name: "Sage", role: "The philosopher" },
];
test("engine paints terrain, consumes actual resources, and persists a valid world", () => {
  let state = syncUnits(createSandbox(), citizens);
  state = paintWorld(state, "water", 12, 15, 1);
  expect(state.tiles[indexOf(12, 15)].terrain).toBe("water");
  state = paintWorld(state, "land", 12, 15, 0);
  state = paintWorld(state, "food", 12, 15, 0);
  state.units[0] = {
    ...state.units[0],
    x: 12,
    y: 15,
    goal: "gather",
    aiUntil: 100,
  };
  let gained = 0;
  for (let i = 0; i < 6; i++) {
    const result = tickSandbox(state, initialConditions, citizens);
    state = result.state;
    gained += result.changes.food;
  }
  expect(gained).toBeGreaterThan(0);
  expect(state.tiles[indexOf(12, 15)].stock).toBeLessThan(20);
  const restored = readSandbox(JSON.parse(JSON.stringify(state)), citizens);
  expect(restored.tiles).toEqual(state.tiles);
  expect(restored.units).toHaveLength(3);
  expect(readSandbox({ tiles: [] }, citizens).tiles).toHaveLength(COLS * ROWS);
});
test("humans flee fire, rain extinguishes it, and actions build visible objects", () => {
  let state = syncUnits(createSandbox(), citizens);
  state = paintWorld(state, "fire", 20, 15, 0);
  const result = tickSandbox(state, initialConditions, citizens);
  expect(result.state.units[0].task).toBe("Seeking safety");
  expect(result.state.units[0].x !== 20 || result.state.units[0].y !== 15).toBe(
    true,
  );
  state = paintWorld(result.state, "rain", 20, 15, 0);
  expect(state.tiles[indexOf(20, 15)].fire).toBe(0);
  const homes = state.tiles.filter((t) => t.object === "house").length;
  state = applySandboxAction(
    state,
    "Atlas",
    "shelter",
    "We need a roof.",
    "test-model",
  );
  expect(state.tiles.filter((t) => t.object === "house")).toHaveLength(
    homes + 1,
  );
  expect(state.units[0].source).toBe("test-model");
  expect(state.units[0].goal).toBe("shelter");
});
test("AI action output is validated and resource costs cannot be invented", () => {
  expect(
    parseReactionOutput(
      '```json\n{"text":"Let us irrigate.","action":"irrigate"}\n```',
      initialConditions,
    )?.action,
  ).toBe("irrigate");
  expect(
    parseReactionOutput(
      '{"text":"Free money!","action":"create_money"}',
      initialConditions,
    ),
  ).toBeNull();
  expect(
    parseReactionOutput('{"text":"Build.","action":"shelter"}', {
      ...initialConditions,
      materials: 0,
    }),
  ).toBeNull();
  expect(parseReactionOutput("not JSON", initialConditions)).toBeNull();
  expect(applyAction(initialConditions, "shelter").materials).toBe(45);
  expect(
    applyAction({ ...initialConditions, morale: 99 }, "organize").morale,
  ).toBe(100);
  expect(readScenario({ conditions: null })).toHaveProperty(
    "interventions",
    [],
  );
});

test("creator paints, spawns a citizen, and terrain survives reload", async ({
  page,
}) => {
  await page.goto("/");
  const canvas = page.locator(".sandbox-canvas");
  await page.getByRole("button", { name: "Water power", exact: true }).click();
  await canvas.focus();
  // Keyboard cursor starts at tile (20,15).
  await canvas.press("Space");
  let saved = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("synthesis-world")!).sandbox as Sandbox,
  );
  expect(saved.tiles[indexOf(20, 15)].terrain).toBe("water");
  await page.getByRole("button", { name: "Land power", exact: true }).click();
  await canvas.press("Space");
  await page.getByRole("button", { name: "Human power", exact: true }).click();
  await canvas.press("Space");
  await expect(
    page.locator(".human-list-buttons").getByText("River", { exact: true }),
  ).toBeVisible();
  await page.reload();
  saved = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem("synthesis-world")!).sandbox as Sandbox,
  );
  expect(saved.tiles[indexOf(20, 15)].terrain).toBe("grass");
  expect(saved.units.find((u) => u.name === "River")).toBeTruthy();
});

test("custom world event applies changes and gets a distinct action from every citizen", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("complementary")
    .getByRole("button", { name: "World events", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Write your own", exact: false })
    .click();
  await page
    .getByLabel("Event title", { exact: true })
    .fill("The equal food charter");
  await page
    .getByLabel("What changed?", { exact: false })
    .fill(
      "The council has declared equal access to all food. A small storehouse has also been found.",
    );
  await page
    .getByRole("spinbutton", { name: "Food change", exact: true })
    .fill("-20");
  await page
    .getByLabel("New world rule", { exact: false })
    .fill("All food must be shared equally.");
  await page
    .getByRole("button", { name: "Apply event & watch", exact: false })
    .click();
  await expect(
    page.getByText("Net change after 3 citizen actions", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".citizen-reaction")).toHaveCount(3);
  await expect(
    page.locator(".reaction-action").filter({ hasText: "Build a shelter" }),
  ).toHaveCount(1);
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("synthesis-world")!),
  );
  expect(saved.scenario.conditions.rule).toBe(
    "All food must be shared equally.",
  );
  expect(saved.scenario.interventions[0].reactions).toHaveLength(3);
  expect(saved.scenario.interventions[0].before.food).toBe(65);
  expect(saved.scenario.interventions[0].afterImpact.food).toBe(45);
  expect(saved.scenario.interventions[0].after.food).toBe(57);
  expect(
    saved.sandbox.tiles.filter((t: { object: string }) => t.object === "house"),
  ).toHaveLength(5);
  await page.reload();
  await page
    .getByRole("complementary")
    .getByRole("button", { name: "World events", exact: true })
    .click();
  await expect(
    page.getByText("Net change after 3 citizen actions", { exact: true }),
  ).toBeVisible();
});

test("live event errors preserve successful actions and resume without double charging", async ({
  page,
}) => {
  let requests = 0;
  const names: string[] = [];
  await page.route("**/api/chat", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ json: { configured: true } });
      return;
    }
    const body = route.request().postDataJSON();
    requests++;
    names.push(body.citizen.name);
    expect(body.reaction).toBe(true);
    expect(body.world.weather).toBe("Drought");
    if (requests === 2) {
      await route.fulfill({
        status: 429,
        json: { error: "Test free-model capacity reached." },
      });
      return;
    }
    const action =
      body.citizen.name === "Atlas"
        ? "irrigate"
        : body.citizen.name === "Nova"
          ? "gather"
          : "organize";
    await route.fulfill({
      json: {
        text: `I will help with ${action}.`,
        action,
        model: "test/free-model",
      },
    });
  });
  await page.goto("/");
  await page
    .getByRole("complementary")
    .getByRole("button", { name: "World events", exact: true })
    .click();
  await expect(page.getByText("LIVE AI", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Apply event & watch", exact: false })
    .click();
  await expect(page.locator(".event-error")).toContainText(
    "Test free-model capacity reached.",
  );
  await expect(page.locator(".citizen-reaction")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Continue reactions", exact: true })
    .click();
  await expect(
    page.getByText("Net change after 3 citizen actions", { exact: true }),
  ).toBeVisible();
  expect(names).toEqual(["Atlas", "Nova", "Nova", "Sage"]);
  const saved = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("synthesis-world")!),
  );
  expect(saved.scenario.conditions.materials).toBe(47);
  expect(saved.scenario.conditions.irrigation).toBe(1);
  expect(saved.scenario.interventions).toHaveLength(1);
});

test("live goal selection updates the actual map, and pause freezes local time", async ({
  page,
}) => {
  await page.route("**/api/chat", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ json: { configured: true } });
      return;
    }
    const body = route.request().postDataJSON();
    expect(body.prompt).toContain("Sandbox surroundings:");
    expect(body.worldEvent.title).toBe("Life in the sandbox");
    await route.fulfill({
      json: {
        text: "I will build a new home near the council.",
        action: "shelter",
        model: "test/live-goal",
      },
    });
  });
  await page.goto("/");
  await expect(
    page.getByText("AI is connected", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Start simulation", exact: true })
    .click();
  await expect(page.locator(".sandbox-day")).toHaveText("Day 2");
  await page.waitForFunction(
    () =>
      JSON.parse(localStorage.getItem("synthesis-world")!).sandbox.tick >= 3,
  );
  await page.getByRole("button", { name: "Pause world", exact: true }).click();
  const before = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("synthesis-world")!),
  );
  expect(
    before.sandbox.tiles.filter(
      (t: { object: string }) => t.object === "house",
    ),
  ).toHaveLength(5);
  expect(
    before.sandbox.units.find((u: { name: string }) => u.name === "Nova")
      .source,
  ).toBe("test/live-goal");
  await page.waitForTimeout(900);
  const after = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("synthesis-world")!),
  );
  expect(after.sandbox.tick).toBe(before.sandbox.tick);
  expect(
    after.sandbox.units.map((u: { x: number; y: number }) => [u.x, u.y]),
  ).toEqual(
    before.sandbox.units.map((u: { x: number; y: number }) => [u.x, u.y]),
  );
});

test("fullscreen world expands and Escape restores the normal view", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Enter fullscreen world", exact: true })
    .click();
  await expect(page.locator(".sandbox-game")).toHaveClass(/expanded/);
  await page.keyboard.press("Escape");
  await expect(page.locator(".sandbox-game")).not.toHaveClass(/expanded/);
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe(
    "hidden",
  );
});
