# Synthesis — an AI world sandbox

A **WorldBox-inspired god-simulation prototype**, built with Next.js, React, TypeScript, and an original pixel-art canvas renderer. Shape a small world, create named AI citizens, and watch them react to your interventions. This is not WorldBox or an affiliated product.

## Play

1. Open the preview or run the app locally. The offline world works immediately; no key is needed.
2. Press **Start simulation** (or the play icon above the map).
3. Pick a power and click/drag over the world:
   - **Land / Water / Mountains:** reshape the island and its reachable paths.
   - **Forest / Food:** create harvestable trees or berry bushes on land.
   - **Human:** place a named citizen on safe land (up to eight).
   - **Fire:** ignite land; fires spread through trees while time runs.
   - **Rain:** put out fires and replenish crops or berries under the brush.
   - **Clear:** remove objects and fire without changing terrain.
4. **Inspect** a human, or choose their name below the map, to see their thought, energy, task, and decision source. **Talk to** opens the citizen’s chat.
5. Use **World events** to create a drought, storm, discovery, festival, rule change, or custom scenario. Choose immediate supply changes and a weather/rule change, then watch every current citizen respond in sequence.

The fullscreen-world button expands the game inside the page (Escape exits). Zoom, grid, name labels, three brush sizes, pause, and 1×/2×/3× speed are available. On touch devices, select Inspect to scroll a zoomed world. Keyboard users can focus the canvas, move the brush with arrow keys, and apply the selected tool with Space/Enter.

## How the humans work

There are two separate layers, labeled in the UI:

- **Local simulation:** terrain, reachability/pathfinding, movement, energy/rest, fire spread/avoidance, harvesting, crop replenishment, and periodic food consumption. These do not call an LLM on every frame. Citizens cannot walk across ocean or mountains. If stranded, they ask for a land connection.
- **AI decisions:** with a connected OpenRouter key, a citizen periodically reads current supplies, weather, the world rule, terrain changes, and recent conversation, then chooses a goal and writes an original reaction. Each simulation day requests one citizen decision, rotating among citizens. A world event requests one response per citizen. Chosen goals guide local behavior for a while; immediate survival needs can override them.

AI chooses only from a validated action list: gather, collect materials, build a shelter, irrigate, organize, research, or explore. Game rules define costs and gains; models cannot invent arbitrary resource changes or execute code. Shelter and irrigation actions add visible homes or fields to the same saved map. Event results show each actual resource delta and the net outcome. Resource meters are capped between 0 and 100.

**Offline mode is not live AI:** it uses explicitly labeled, condition-aware rule-based goals/reactions and scripted chat. This makes the world playable without an API key. Live errors do not silently become demo replies. Interrupted event observations can resume without repeating completed actions, or be ended early.

This is a bounded sandbox prototype, **not the complete WorldBox feature set**: no reproduction, aging, death, warfare, multiplayer, or background/offline simulation. The browser must stay open for time to advance. Chat alone does not execute a game action. All actions affect this fictional game only.

## One free API key

Create an **OpenRouter** key at https://openrouter.ai/keys. The app exclusively requests `openrouter/free`, which routes to available free models. No paid fallbacks are configured.

Check https://openrouter.ai/pricing and https://openrouter.ai/collections/free-models for current limits and availability. Continuous AI turns consume your daily allowance; pause the world to conserve requests. Free models can be busy, and structured-action replies may need a retry.

Citizen personalities are fictional characters, **not the actual GPT, Gemini, or Claude models**. Those providers’ models are not guaranteed free through this API. The actual responding model appears in chat, event reactions, and the human inspector.

### Key options

1. **Recommended for public demos:** leave the server variable unset. Visitors connect their own key through **World settings → Connect free API key**. The key stays in React memory for that session and goes through the same-origin server proxy over HTTPS. It is not saved to local storage or exports.
2. **Private deployment:** add the server-only `OPENROUTER_API_KEY` environment variable. Never prefix it with `NEXT_PUBLIC_`. Visitors then use your allowance, so protect that deployment.

**Security:** this starter has no authentication or distributed rate limiter. Do not publicly expose an owner/shared-key deployment without adding authentication, authorization, and persistent rate limits (or deployment protection where available). Client serialization is a usability feature, not abuse protection. Live conversations/context go to OpenRouter and its selected provider. Never submit secrets or sensitive personal information.

## Saves

Terrain, fire, humans, goals, supplies, world rules, conversations, and event observations persist in this device’s browser storage. The world starts paused after a reload. JSON export includes the terrain and intervention history; there is no import UI yet. Worlds are local, not shared across browsers. Reset civilization starts a fresh island and the original three citizens.

## Run locally

Requires Node.js 22+.

```bash
npm ci
# Optional: copy .env.example to .env.local and set OPENROUTER_API_KEY
npm run dev
```

Open http://localhost:3000. Fonts are bundled locally; no external asset services are needed.

```bash
npm run lint
npm run build
npm start
```

## Deploy to Vercel

1. Save/push this working branch (`arena/5ed1753f-ai-civilization-test`) to GitHub, or merge it through your normal review workflow.
2. In Vercel, choose **Add New → Project** and import `Ghanimsokaki/ai-civilization-test`.
3. Select the branch with this code. Keep the **Next.js** framework preset, default build/install settings, and repository root directory. Use Node.js 22+.
4. For bring-your-own-key mode, no environment variable is required. For private shared-key mode, set `OPENROUTER_API_KEY` before deploying and protect access.
5. Click **Deploy**. Redeploy after changing environment variables.

No database is needed. A workspace preview is not a Vercel deployment; actual deployment requires access to your Vercel account.

## Tests

```bash
npx playwright install chromium
npm test
```

Tests cover terrain edits, resource harvesting, fire avoidance/rain, AI action validation, visible construction, spawning, persistence, event effects, sequential reactions, failed-request resumption without duplicate costs, demo chat, input focus, mobile layout/navigation, settings, and API validation. They run without a real key, using explicit mocked responses for the live-AI flow.

Playwright starts/reuses a server on port 3000. Set `CHROMIUM_PATH` to use an existing Chromium installation. Run with `OPENROUTER_API_KEY` unset for API tests. Actual provider generation requires a valid key and outbound access to `openrouter.ai`; it cannot be verified in a workspace that blocks that host.

## Quality and recovery

GitHub Actions builds the production app, checks TypeScript, and runs the Playwright suite against the production server on pull requests and pushes to `main`. Browser coverage includes 375px, 810px, and 1440px layouts and checks for runtime/console errors while navigating every workspace view. Test artifacts are retained on failures.

The interface reports browser-storage failures instead of claiming a save succeeded; export a JSON backup if storage is blocked or full. An application error boundary offers recovery without erasing saved data. Mobile navigation supports outside-tap and Escape dismissal, and the game has larger controls, clearer tool instructions, and a dismissible introduction.
