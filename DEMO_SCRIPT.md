# 🥬➜🍴 Fridge-to-Fork — Detailed Demo Script (3 speakers, ~4:00)

**Deliverable:** a 2–5 minute video that describes/demonstrates the project and its value to the
primary customer.

**Primary customer:** busy, budget-conscious households — students, young professionals, and
families — who buy groceries with good intentions but throw out food (and money) every week.

**Cast & roles**
- **MAYA** — Narrator. Problem framing, value, and close (on camera).
- **DEVIN** — Driver. Shares screen, performs every click.
- **PRIYA** — Explainer. Calls out what each section means and the numbers.

> **The script walks the page strictly top-to-bottom, in render order:**
> Header → Expiry banner → Add ingredient → Impact tracker → Your fridge → Recommended meals →
> AI Chef → Smart shopping list → Disclaimer.

---

## ⏱️ SETUP BEFORE RECORDING (do not film)

1. `npm run dev`, open **http://localhost:5173/**, confirm the header shows the **“✨ AI on”** pill.
2. Click **Reset Inventory** so you start from the empty state.
3. **Warm up once** (so first live AI calls aren't slow on camera): open **Scan Receipt**, run one
   photo; in **AI Chef** click **Suggest AI recipes** once; then **Reset** again.
4. Have a clear photo of a grocery receipt ready for the upload step.
5. All numbers below are the **exact** values the demo fridge produces — they will match on screen.

---

## 0:00 – 0:20 · COLD OPEN — the problem  *(MAYA, on camera)*

> **MAYA:** The average household throws out around a *third* of the food it buys — hundreds of
> dollars a year — not because people don't care, but because life gets busy and groceries quietly
> expire at the back of the fridge. We built **Fridge-to-Fork** to fix that: it turns the food you
> *already have* into meals before it becomes waste.

---

## 0:20 – 1:00 · SECTION 1 — HEADER  *(DEVIN drives, PRIYA explains)*

> **MAYA (VO):** Here's the whole product.
>
> **DEVIN:** *[screen share, empty app]* This is Fridge-to-Fork.
>
> **PRIYA:** Up top is the promise — *“Turn groceries into meals before they become waste”* — and
> this **“✨ AI on”** badge means it's wired to a live AI model through a secure proxy, so the API
> key stays on the server, never in the browser.
>
> **DEVIN:** The header has three actions. I'll start with the first — **Load Demo Fridge** — to
> drop in a realistic week of groceries. *[clicks **Load Demo Fridge**; the page fills in]*
>
> **DEVIN:** The second action is **📷 Scan Receipt** — you don't even have to type. *[clicks
> **📷 Scan Receipt**, modal opens]* I'll upload a photo of a grocery receipt… *[uploads photo;
> “Reading your receipt with AI…” appears, then a reviewable list]*
>
> **PRIYA:** A vision model reads the photo and pulls out just the food items — quantities and all —
> for you to confirm. I'll close it to keep our demo fridge as-is, but normally you'd hit **Add**.
> *[DEVIN closes the modal]*
>
> **DEVIN:** And the third action, **Reset Inventory**, clears everything — with one-click undo.

---

## 1:00 – 1:18 · SECTION 2 — EXPIRY BANNER  *(PRIYA)*

> **PRIYA:** Right away, this red banner is the daily nudge: **“2 items need cooking today —
> Chicken Breast, Banana,”** plus *“5 more to use within a few days.”* One click on **“See meal
> ideas →”** jumps straight to what to cook. *[DEVIN hovers the **See meal ideas →** button]*

---

## 1:18 – 1:45 · SECTION 3 — ADD AN INGREDIENT (AI classification)  *(DEVIN + PRIYA)*

> **DEVIN:** Next section — adding your own item. Watch what happens with something exotic. I'll
> type **“mango.”** *[types `mango` in the **Name** field]* … and **Add to fridge.** *[clicks
> **Add to fridge**]*
>
> **PRIYA:** Mango isn't in our built-in database, so for a split second it's uncategorized — then…
> *[toast appears: **“Classified Mango as Fruit ✨”**]* …the AI classifies it as a **Fruit** and
> fills in its shelf life, so freshness tracking now works for *any* food. It even **remembers** it,
> so next time it's instant — and if the AI is ever unsure, it safely falls back to “Other.”

---

## 1:45 – 2:05 · SECTION 4 — WASTE-REDUCTION IMPACT  *(PRIYA)*

> **PRIYA:** This strip is the payoff — the **Waste-reduction impact**. Live, it shows **10
> ingredients tracked**, **7 urgent**, **6 we can rescue**, an estimated **$15.70 saved**, and
> **2.3 kg of food waste avoided** — all computed from real prices and weights. Keep an eye on
> these two cards; they'll climb the moment we actually cook.

---

## 2:05 – 2:35 · SECTION 5 — YOUR FRIDGE (freshness engine)  *(DEVIN + PRIYA)*

> **DEVIN:** Here's the fridge itself, auto-sorted into four lanes: **Use Today, Use Soon, Fresh,**
> and **Pantry Stable.** *[scrolls across the four columns]* Chicken and bananas are in **Use
> Today**; rice sits in **Pantry Stable.**
>
> **PRIYA:** Every card knows its purchase date, shelf life, and spoilage risk, so it shows exact
> **days left** and a **“best by”** date. Opened items get less time, and anything past date is
> flagged **“use caution”** — never silently recommended.
>
> **DEVIN:** And each item has **edit** and **delete** — both with **undo**, so nothing's scary.
> *[hovers the ✎ and ✕ buttons on one card]*

---

## 2:35 – 3:20 · SECTION 6 — RECOMMENDED MEALS + COOK IT  *(DEVIN + PRIYA)*

> **DEVIN:** Because my fridge is loaded, it already recommends meals. Number one:
> **Chicken Spinach Rice Bowl** — **25 minutes, Easy, Health 85.**
>
> **PRIYA:** And it tells you *why*: *“Helps you use 2 soon-to-expire ingredients — chicken breast
> and spinach — before they spoil. You have everything you need to make it right now.”* The ranking
> is deterministic — it prioritizes your most urgent ingredients, then what you already own, fewest
> missing items, and a health score.
>
> **DEVIN:** Now the best part — **🍳 Cook this meal.** *[clicks it; modal opens]* It lists exactly
> what I'll use — *“Using 3 items · rescuing $8.50 of food”* — and I confirm with **“✅ I cooked
> this.”** *[clicks **✅ I cooked this**]*
>
> **PRIYA:** And it just updated my fridge automatically — the spinach and rice are used up, the
> chicken count dropped — *[DEVIN scrolls up to the impact strip]* — and up here, **Meals cooked: 1**
> and **Saved by cooking: $8.50**. Changed your mind? *[toast shows **Undo**]* One-click undo.

---

## 3:20 – 3:40 · SECTION 7 — ✨ AI CHEF  *(DEVIN + PRIYA)*

> **DEVIN:** If the built-in recipes aren't enough, scroll to **✨ AI Chef** and hit **Suggest AI
> recipes.** *[clicks **✨ Suggest AI recipes**; a short loading bar, then recipe cards appear]*
>
> **PRIYA:** These are invented by the model for *your exact fridge*, urgent ingredients first — and
> they plug right into the same “why,” the same impact, and the same one-click **Cook** flow.

---

## 3:40 – 3:52 · SECTION 8 — SMART SHOPPING LIST  *(DEVIN)*

> **DEVIN:** And at the bottom, a **Smart shopping list** — the few ingredients that would unlock
> the most recommended meals, ready to **copy** in one tap. *[points at the **Copy list** button]*

---

## 3:52 – 4:10 · SECTION 9 — DISCLAIMER + CLOSE  *(PRIYA → MAYA)*

> **PRIYA:** Everything's saved right in your browser, and the footer is honest: freshness estimates
> are approximate — when in doubt, use your senses.
>
> **MAYA:** *[back on camera]* That's the difference. Fridge-to-Fork isn't a generic recipe app —
> it's built around the exact moment food gets wasted, and it makes the *waste-reducing* choice the
> *easy* one. **Turn groceries into meals before they become waste.** Thanks for watching.

---

## 📋 EXACT ON-SCREEN VALUES (verified from the demo fridge)

| Where | Exact text / number |
| --- | --- |
| Header pill | **✨ AI on** |
| Header buttons | **Load Demo Fridge** · **📷 Scan Receipt** · **Reset Inventory** |
| Expiry banner | **2 items need cooking today — Chicken Breast, Banana** · *5 more to use within a few days — Spinach, Tomato, Avocado +2 more* |
| Classify toast | **Classified Mango as Fruit ✨** |
| Impact — tracked | **10** |
| Impact — urgent | **7** |
| Impact — could be rescued | **6** |
| Impact — estimated saved | **$15.70** |
| Impact — waste avoided | **2.3 kg** |
| Use Today (2) | Chicken Breast, Banana |
| Use Soon (5) | Spinach, Tomato, Avocado, Milk, Bread |
| Fresh (2) | Greek Yogurt, Eggs |
| Pantry Stable (1) | Rice |
| Top recipe | **Chicken Spinach Rice Bowl** — ⏱ 25 min · 🎚 Easy · ❤ Health 85 · Dinner |
| Cook modal footer | **Using 3 items · rescuing $8.50 of food** |
| Cook button | **✅ I cooked this** |
| After-cook toast | **Cooked Chicken Spinach Rice Bowl and rescued $8.50 of food! 🎉** (+ Undo) |
| Impact after cook | **Meals cooked: 1** · **Saved by cooking: $8.50** |
| AI Chef button | **✨ Suggest AI recipes** |

> If you skip the warm-up or scan a different receipt, the exact totals may shift slightly — read
> what's on screen. With a fresh **Load Demo Fridge** and no other changes, the values above match.

---

## 🎬 Pacing notes

- Total runtime ≈ **4:00** — comfortably within 2–5 minutes. To trim toward ~3:00, cut the Scan
  Receipt sub-step (Section 1) and the Smart shopping list (Section 8).
- The two **live AI moments** (Scan Receipt, AI Chef Suggest) take a few seconds — let PRIYA talk
  over the spinner. The mango classification and everything else is instant.
- Keep the **“✨ AI on”** pill in frame during AI moments to prove it's live.
