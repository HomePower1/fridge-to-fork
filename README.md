# 🥬➜🍴 Fridge-to-Fork

**Turn groceries into meals before they become waste.**

Fridge-to-Fork is a waste-aware meal-planning app. You add groceries (by hand or
by **scanning a receipt**), it estimates what's about to expire, recommends meals
that use your most urgent ingredients first, lets you **cook a meal and auto-update
your fridge**, and shows the money and food waste you're saving.

The differentiator is **freshness-aware planning** — recipes are ranked by which
soon-to-expire ingredients they rescue, not just by what sounds tasty.

It runs in the browser with `localStorage` persistence. Optional AI features
(receipt vision + recipe generation) are powered by **your own Azure OpenAI**
endpoint through a small server-side proxy, so the app works great with *or*
without AI configured.

---

## Features

- 🧊 **Freshness-aware inventory** — every item is auto-classified into **Use
  Today / Use Soon / Fresh / Pantry Stable** from a built-in shelf-life database.
- 🍳 **Deterministic recipe engine** — ranks 10 built-in recipes by urgency
  rescued, ingredients you have, fewest missing, and health (no AI required).
- ✨ **AI Chef (gpt-5.4)** — generates fresh recipes tailored to your exact
  fridge, prioritizing soon-to-expire items. Scored and cookable like any recipe.
- 📷 **Receipt scanning (vision)** — snap or upload a receipt; the vision model
  extracts the items for you to review. Paste-text & sample fallbacks always work.
- 🏷️ **AI ingredient classification** — items not in the built-in database are
  classified by the model into a real category + shelf life (so freshness works
  for *any* food). Results are **cached** for instant re-adds; anything the model
  can't place stays **“Other”** as a safe backup.
- ✅ **Cook → auto-decrement** — confirm what you used and those quantities are
  subtracted from your fridge (items hitting zero are removed); rescued value is
  logged to a cumulative impact tally.
- ✏️ **Edit in place** & 🗑️ **delete** with **Undo** on every destructive action.
- ⏰ **Expiry digest banner** — what needs cooking today and this week, with a
  jump-to-meals shortcut.
- 📊 **Impact tracker** — live dollars saved & waste avoided, plus meals cooked.
- 🛒 **Smart shopping list** — the ingredients that unlock the most meals.

---

## Quick start

> Requires Node.js 20+ (developed on Node 24) and npm.

```bash
npm install
npm run dev      # http://localhost:5173  — then click "Load Demo Fridge"
```

The app is fully functional without any configuration (deterministic recipes +
paste/sample receipt parsing).

### Enable the AI features (optional)

Create a `.env` file (it's gitignored) with your Azure OpenAI details:

```bash
AZURE_API_KEY=your-azure-key
AZURE_OPENAI_URL=https://<resource>.services.ai.azure.com/openai/v1/responses
AZURE_OPENAI_MODEL=gpt-5.4
```

Restart `npm run dev`. The header shows an **“✨ AI on”** pill, the **AI Chef**
section appears, and **Scan Receipt** uses the vision model. The key is read
**server-side only** (by the Vite dev proxy) and never reaches the browser.

> See `.env.example`. The dev server exposes `GET /api/ai/status`,
> `POST /api/ai/extract-receipt`, `POST /api/ai/generate-recipes`, and
> `POST /api/ai/classify-ingredient`.

### Commands

| Command            | What it does                                          |
| ------------------ | ----------------------------------------------------- |
| `npm run dev`      | Start the Vite dev server (+ AI proxy) with HMR       |
| `npm run build`    | Type-check (`tsc -b`) and build the production bundle |
| `npm run preview`  | Serve the production build locally                    |
| `npm run lint`     | Lint with oxlint                                      |
| `npm test`         | Run the Vitest suite once                             |

---

## How it works

### 1. Freshness system (`src/lib/freshness.ts`, `src/data/shelfLife.ts`)

A 20-ingredient database holds category, default shelf life, spoilage risk, a
rough price and weight, and a pantry-staple flag. For each grocery the app
computes effective shelf life (×0.6 if opened), an expiration date, days left,
and an urgency status:

- `≤ 0 days left` (incl. expired) → **Use Today**
- long-life pantry staple → **Pantry Stable**
- `1–3 days left` → **Use Soon**
- `4+ days left` → **Fresh**

Expired items are flagged **“Use caution”** and never counted as rescued savings.

### 2. Recipe ranking (`src/lib/recommend.ts`)

A deterministic engine scores recipes by urgency rescued, ingredients owned,
fewest missing, and health score. The same engine ranks **AI-generated** recipes
so they get the same chips, “Why this?” explanations, and Cook flow.

### 3. Impact tracker (`src/lib/impact.ts`, `src/lib/cook.ts`)

Live estimates of dollars saved and waste avoided from the urgent items the
recommended meals would use, plus a cumulative tally of meals cooked.

### 4. AI: receipt vision + recipe generation (`server/azureProxy.ts`, `src/lib/ai.ts`)

A Vite dev-server plugin proxies two calls to the Azure OpenAI **Responses API**
(`/openai/v1/responses`, `Authorization: Bearer`) using the server-side key:

- **extract-receipt** sends the photo to the vision model and returns structured
  `{name, quantity}` items, which the client canonicalizes against the database.
- **generate-recipes** sends your inventory + freshness and returns recipe JSON,
  which the client validates/normalizes into the app's `Recipe` shape.
- **classify-ingredient** classifies an unknown grocery into a category + shelf
  life / risk / price / weight; the result upgrades the item from "Other" and is
  cached (persisted) for future adds. Non-food or unknown input stays "Other".

### 5. Cook a meal → auto-decrement (`src/components/CookConfirmModal.tsx`)

“Cook this meal” lists the ingredients it would use with adjustable amounts
(expired default to 0). Confirming subtracts them from your fridge and logs the
rescued value — with **Undo**.

---

## Architecture & security

- **The API key never reaches the browser.** Components only call `/api/ai/*`;
  the Vite proxy injects the key from `.env` server-side.
- **Swappable persistence.** All storage goes through the `FridgeStore` interface
  (`src/lib/storage.ts`). `createLocalFridgeStore()` uses `localStorage` today; a
  networked backend is a drop-in (`createApiFridgeStore(baseUrl)` →
  `useFridge(store)`), no component changes required.
- **Graceful degradation.** If AI isn't configured, `GET /api/ai/status` returns
  `{enabled:false}` and the UI hides AI features and uses deterministic parsing.

> Production note: the AI proxy runs inside the Vite **dev** server. For a static
> production deploy you'd host the two endpoints as a small serverless function
> using the same `server/azureProxy.ts` logic.

---

## Project structure

```
server/azureProxy.ts    # Vite dev plugin: secure Azure proxy (/api/ai/*)
src/
  data/                 # shelfLife.ts (DB) + recipes.ts (library)
  lib/                  # freshness, recommend, impact, cook, receipt, ai,
                        # ingredient, sampleData, storage, format, number, id
    __tests__/          # freshness, recommend, impact, cook, receipt, ai, format
  hooks/useFridge.ts    # inventory + cook log + persistence + undo snapshots
  components/           # Header, ExpiryBanner, AddIngredientForm, ImpactTracker,
                        # InventoryDashboard, UrgencySection, IngredientCard,
                        # RecommendedMeals, RecipeCard, AiRecipes, ShoppingList,
                        # CookConfirmModal, EditIngredientModal, ReceiptScanner,
                        # Modal, Toast, Disclaimer
  __tests__/App.test.tsx  # full-flow integration tests (jsdom)
  App.tsx, main.tsx, App.css, index.css, types.ts
```

---

## Testing

`npm test` runs **64 tests across 8 files** — freshness, ranking, impact, cook,
receipt parsing, AI normalization (recipes + classification), formatting, plus
jsdom integration tests for loading the demo, urgency grouping, recommendations,
the cook-and-decrement flow, the receipt scan-and-add flow, edit-in-place, undo,
and reset.

---

## Food-safety disclaimer

Freshness estimates are **approximate**. When in doubt, check smell, appearance,
packaging dates, and food-safety guidance. Items past their estimated date are
flagged with “Use caution” — never rely on this app alone to judge whether food
is safe to eat.

---

## Known limitations

- Shelf-life, price and weight figures are rough estimates, not authoritative
  food-safety data.
- The “opened shortens shelf life” rule is a single modest factor (×0.6).
- Savings counts a whole item's price when it's urgent and used, rather than
  prorating by the exact amount cooked.
- AI features need an Azure OpenAI endpoint + key in `.env`; without them the app
  still works via the deterministic engine and paste/sample receipt parsing.
- Receipt photos and inventory sent for AI are forwarded to **your** Azure
  endpoint (not stored by the app). Persistence is per-browser `localStorage`.

---

## Tech stack

React 19 · TypeScript · Vite · Vitest · oxlint · Azure OpenAI (gpt-5.4, via a
server-side proxy) · hand-written CSS.
