# Chat Assistant Widget Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fold a rule-based chatbot into the existing floating quiz widget — a menu screen (Find my service / Common questions / Book now / Talk to Eddie) in front of the unchanged quiz — instead of adding a second floating bubble.

**Architecture:** Rename `src/components/ServiceFinderWidget.tsx` → `ChatWidget.tsx` and give it a `ChatScreen` union (`menu | quiz | faq-list | faq-answer | talk`) instead of a single open/closed boolean. The quiz's own decision-tree logic (`src/lib/serviceFinder.ts`) and its question/result rendering are untouched and simply become one screen among several, reusing the same modal shell. Content moves from `src/content/serviceFinder.ts` to `src/content/chatWidget.ts`, gaining new bilingual fields and a curated FAQ id list that resolves against the existing `src/content/faqs.ts` (no answer text is duplicated).

**Tech Stack:** Next.js App Router, TypeScript, React 19, Tailwind, Zod-validated content schemas, Vitest (content/lib tests), Playwright (e2e/UI behavior — this codebase has no component-testing library, so UI behavior is verified end-to-end, not with isolated component unit tests).

## Global Constraints

- Every piece of user-facing text needs both `de` and `en` fields (AGENTS.md rule 1) — the build fails on a missing one.
- No third-party script loads on page load (AGENTS.md rule 2) — not touched by this feature; stays purely client-side React + existing content.
- `npm test`, `npx tsc --noEmit`, and `npm run build` must all pass before any task is considered done. Run `npm run test:e2e` (Playwright) for every task that changes `ChatWidget.tsx` or its e2e spec.
- `SERVICE_FINDER_OPEN_EVENT` (`'pbl:open-service-finder'`, defined in `src/lib/serviceFinder.ts`) must keep working exactly as today, dispatched by `src/components/ServiceFinderPrompt.tsx`, and must open directly into the quiz screen, skipping the new menu.
- `src/lib/serviceFinder.ts` (`getNextStep`, the decision-tree logic) does not change in this plan.
- Bubble position/size/z-index stay identical: `fixed right-4 bottom-20 z-40 h-14 w-14 ... sm:right-6 sm:bottom-6`.
- Do not push to `origin/main` as part of this plan — that happens after Eddie reviews the finished feature locally.

---

### Task 1: Move and extend the widget's content

**Files:**
- Modify: `src/content/schema.ts:194-208` (`serviceFinderContentSchema`)
- Create: `src/content/chatWidget.ts` (replaces `src/content/serviceFinder.ts`)
- Delete: `src/content/serviceFinder.ts`
- Create: `src/content/__tests__/chatWidget.test.ts` (replaces `src/content/__tests__/serviceFinder.test.ts`)
- Delete: `src/content/__tests__/serviceFinder.test.ts`

**Interfaces:**
- Consumes: `localizedText` helper and `faqGroupSchema`/`FaqGroup` type already in `src/content/schema.ts`; `faqs` array from `src/content/faqs.ts` (each item has `id: string`, `question: {de, en}`, `answer: {de, en}`).
- Produces: `export const chatWidget: ServiceFinderContent` (same shape as today's `serviceFinder` export, plus the new fields below) and `export function getChatbotFaqs(): Array<{id: string; question: LocalizedText; answer: LocalizedText}>` — both from `src/content/chatWidget.ts`. Later tasks import `chatWidget` and `getChatbotFaqs` from `@/content/chatWidget`.

Add these fields to `serviceFinderContentSchema` in `src/content/schema.ts` (insert after the existing `restartLabel: localizedText,` line, before the closing `});`):

```ts
  menuHeading: localizedText,
  menuGreeting: localizedText,
  menuFindServiceLabel: localizedText,
  menuFaqLabel: localizedText,
  menuTalkLabel: localizedText,
  faqListHeading: localizedText,
  faqStillNeedHelp: localizedText,
  faqSeeAllLabel: localizedText,
  talkHeading: localizedText,
  talkCallLabel: localizedText,
  talkWhatsappLabel: localizedText,
```

(`bookLabel` and `backLabel` already exist and are reused for the menu's "Book now" button and every "Back" control — no new fields needed for those.)

- [ ] **Step 1: Add the new fields to the schema**

Edit `src/content/schema.ts`, inside `serviceFinderContentSchema`, so the full object reads:

```ts
export const serviceFinderContentSchema = z.object({
  bubbleLabel: localizedText,
  panelHeading: localizedText,
  promptLabel: localizedText,
  questions: z.array(serviceFinderQuestionSchema).length(4),
  results: z.array(serviceFinderResultCopySchema).min(1),
  fallbackHeading: localizedText,
  fallbackBody: localizedText,
  fallbackCta: localizedText,
  bookLabel: localizedText,
  backLabel: localizedText,
  restartLabel: localizedText,
  menuHeading: localizedText,
  menuGreeting: localizedText,
  menuFindServiceLabel: localizedText,
  menuFaqLabel: localizedText,
  menuTalkLabel: localizedText,
  faqListHeading: localizedText,
  faqStillNeedHelp: localizedText,
  faqSeeAllLabel: localizedText,
  talkHeading: localizedText,
  talkCallLabel: localizedText,
  talkWhatsappLabel: localizedText,
});
```

- [ ] **Step 2: Create `src/content/chatWidget.ts`**

This is `src/content/serviceFinder.ts`'s content (`bubbleLabel` through `restartLabel`, unchanged except `bubbleLabel`'s text) plus the new fields and the `CHATBOT_FAQ_IDS`/`getChatbotFaqs` export:

```ts
import {serviceFinderContentSchema} from './schema';
import {faqs} from './faqs';

/**
 * Content for the floating chat widget (src/components/ChatWidget.tsx) —
 * both the original quiz and the newer menu/FAQ/talk screens built around
 * it. German copy here is our translation, pending Eddie's approval — see
 * review.json.
 *
 * `results` gives a one-line "why this fits" summary per service slug, keyed
 * to the real slugs in src/content/services.ts (checked by
 * src/content/__tests__/chatWidget.test.ts). The "Not sure" path doesn't
 * use `results` at all — it uses `fallbackHeading`/`fallbackBody` instead,
 * since it isn't recommending a specific service.
 */
export const chatWidget = serviceFinderContentSchema.parse({
  bubbleLabel: {
    de: 'Chat mit uns',
    en: 'Chat with us',
  },
  panelHeading: {
    de: 'Finde deine passende Leistung',
    en: 'Find your right service',
  },
  promptLabel: {
    de: 'Nicht sicher, welche Leistung passt? Mach unseren 30-Sekunden-Quiz.',
    en: "Not sure which service fits? Take our 30-second quiz.",
  },
  questions: [
    {
      id: 'goal',
      question: {
        de: 'Was ist dein Hauptziel heute?',
        en: "What's your main goal today?",
      },
      options: [
        {id: 'relax', label: {de: 'Entspannen & Stress abbauen', en: 'Relax and de-stress'}},
        {id: 'recover', label: {de: 'Vom Training erholen', en: 'Recover from training or sport'}},
        {id: 'mobility', label: {de: 'Beweglichkeit verbessern', en: 'Improve flexibility & mobility'}},
        {
          id: 'coaching',
          label: {de: 'Kraft & Struktur aufbauen', en: 'Build strength with ongoing coaching'},
        },
        {id: 'unsure', label: {de: 'Ich bin mir nicht sicher', en: 'Not sure'}},
      ],
    },
    {
      id: 'massageType',
      question: {
        de: 'Was ist dir gerade wichtiger?',
        en: 'What matters more right now?',
      },
      options: [
        {
          id: 'relaxation',
          label: {
            de: 'Allgemeine Entspannung & Stressabbau',
            en: 'Overall relaxation & stress relief',
          },
        },
        {
          id: 'targeted',
          label: {
            de: 'Gezielte Muskel- & Sporterholung',
            en: 'Targeted muscle soreness / sports recovery',
          },
        },
      ],
    },
    {
      id: 'combine',
      question: {
        de: 'Möchtest du das mit assistiertem Stretching in einem Termin kombinieren — ein komplettes 2-Stunden-Reset?',
        en: 'Want that combined with assisted stretching in the same visit — a full 2-hour reset?',
      },
      options: [
        {id: 'yes', label: {de: 'Ja, gerne', en: 'Yes, please'}},
        {id: 'no', label: {de: 'Nein, nur die Behandlung', en: 'No, just the treatment'}},
      ],
    },
    {
      id: 'frequency',
      question: {
        de: 'Nur dieses eine Mal, oder möchtest du regelmäßig kommen?',
        en: 'Just this once, or would you like to come regularly?',
      },
      options: [
        {id: 'onetime', label: {de: 'Nur dieses eine Mal', en: 'Just this once'}},
        {
          id: 'regular',
          label: {de: 'Ich möchte regelmäßig kommen', en: "I'd like to come regularly"},
        },
      ],
    },
  ],
  results: [
    {
      id: 'wellness-recovery-massage',
      summary: {
        de: 'Perfekt für Entspannung, Stressabbau und allgemeines Wohlbefinden.',
        en: 'Perfect for relaxation, stress relief, and overall wellbeing.',
      },
    },
    {
      id: 'performance-massage',
      summary: {
        de: 'Ideal, um gezielt Muskelverspannungen zu lösen und die Erholung zu beschleunigen.',
        en: 'Ideal for targeting muscle tension and speeding up recovery.',
      },
    },
    {
      id: 'stretch-therapy',
      summary: {
        de: 'Genau richtig, um Beweglichkeit und Bewegungsfreiheit zurückzugewinnen.',
        en: 'Just right for restoring mobility and freedom of movement.',
      },
    },
    {
      id: 'performance-recovery-bundle',
      summary: {
        de: 'Ein komplettes Reset-Erlebnis — Stretching und Massage in einem Termin.',
        en: 'A complete reset experience — stretching and massage in one visit.',
      },
    },
    {
      id: 'performance-coaching',
      summary: {
        de: 'Für strukturierten, langfristigen Fortschritt mit persönlicher Betreuung.',
        en: 'For structured, long-term progress with personal accountability.',
      },
    },
  ],
  fallbackHeading: {
    de: 'Lass uns gemeinsam die richtige Wahl treffen',
    en: "Let's figure out the right fit together",
  },
  fallbackBody: {
    de: 'Buche eine kurze Performance Strategy Session — wir besprechen deine Ziele und ich empfehle dir die passende Leistung.',
    en: "Book a quick Performance Strategy Session — we'll talk through your goals and I'll recommend the right service for you.",
  },
  fallbackCta: {
    de: 'Strategy Session buchen',
    en: 'Book a Strategy Session',
  },
  bookLabel: {
    de: 'Termin buchen',
    en: 'Book Now',
  },
  backLabel: {
    de: 'Zurück',
    en: 'Back',
  },
  restartLabel: {
    de: 'Neu starten',
    en: 'Start over',
  },
  menuHeading: {
    de: 'Hallo, ich helfe dir gerne!',
    en: "Hi, I'm here to help!",
  },
  menuGreeting: {
    de: 'Wobei kann ich dir heute helfen?',
    en: 'What can I help you with today?',
  },
  menuFindServiceLabel: {
    de: 'Passende Leistung finden',
    en: 'Find my service',
  },
  menuFaqLabel: {
    de: 'Häufige Fragen',
    en: 'Common questions',
  },
  menuTalkLabel: {
    de: 'Mit Eddie sprechen',
    en: 'Talk to Eddie',
  },
  faqListHeading: {
    de: 'Häufige Fragen',
    en: 'Common questions',
  },
  faqStillNeedHelp: {
    de: 'Deine Frage war nicht dabei? Schreib Eddie direkt auf WhatsApp.',
    en: "Didn't find your answer? Message Eddie directly on WhatsApp.",
  },
  faqSeeAllLabel: {
    de: 'Alle FAQs ansehen',
    en: 'See all FAQs',
  },
  talkHeading: {
    de: 'Direkt mit Eddie sprechen',
    en: 'Talk to Eddie directly',
  },
  talkCallLabel: {
    de: 'Anrufen',
    en: 'Call',
  },
  talkWhatsappLabel: {
    de: 'WhatsApp',
    en: 'WhatsApp',
  },
});

/**
 * The questions a first-time visitor is most likely to ask before booking.
 * Deeper coaching-specific FAQs (nutrition, injuries, results timeline,
 * etc.) are left on the full /faq page only — see
 * src/content/__tests__/chatWidget.test.ts for the guard that keeps every
 * id here resolvable in faqs.ts.
 */
export const CHATBOT_FAQ_IDS = [
  'walk-ins',
  'cancellation',
  'gift-vouchers',
  'insurance',
  'what-to-wear',
  'session-length',
  'preparation',
  'non-athletes',
] as const;

export function getChatbotFaqs() {
  const allItems = faqs.flatMap((group) => group.items);
  return CHATBOT_FAQ_IDS.map((id) => {
    const item = allItems.find((candidate) => candidate.id === id);
    if (!item) {
      throw new Error(`chatWidget: FAQ id "${id}" not found in faqs.ts`);
    }
    return item;
  });
}
```

- [ ] **Step 3: Delete the old content file**

```bash
rm src/content/serviceFinder.ts
```

- [ ] **Step 4: Create the renamed, extended content test**

Create `src/content/__tests__/chatWidget.test.ts`:

```ts
import {describe, expect, it} from 'vitest';
import {chatWidget, CHATBOT_FAQ_IDS, getChatbotFaqs} from '@/content/chatWidget';
import {services} from '@/content/services';
import {faqs} from '@/content/faqs';

describe('chat widget content', () => {
  it('defines exactly the four quiz questions in the right order', () => {
    expect(chatWidget.questions.map((q) => q.id)).toEqual([
      'goal',
      'massageType',
      'combine',
      'frequency',
    ]);
  });

  it('gives every quiz question at least two options', () => {
    for (const question of chatWidget.questions) {
      expect(question.options.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('has a result summary for every real service', () => {
    const resultIds = chatWidget.results.map((r) => r.id);
    for (const service of services) {
      expect(resultIds).toContain(service.slug);
    }
  });

  it('never has a result summary for a slug that is not a real service', () => {
    const serviceSlugs = services.map((s) => s.slug);
    for (const result of chatWidget.results) {
      expect(serviceSlugs).toContain(result.id);
    }
  });

  it('resolves every curated FAQ id against faqs.ts', () => {
    const allFaqIds = faqs.flatMap((group) => group.items.map((item) => item.id));
    for (const id of CHATBOT_FAQ_IDS) {
      expect(allFaqIds).toContain(id);
    }
  });

  it('returns the curated FAQs in the configured order with real question/answer text', () => {
    const curated = getChatbotFaqs();
    expect(curated.map((item) => item.id)).toEqual([...CHATBOT_FAQ_IDS]);
    for (const item of curated) {
      expect(item.question.en.length).toBeGreaterThan(0);
      expect(item.answer.de.length).toBeGreaterThan(0);
    }
  });
});
```

- [ ] **Step 5: Delete the old content test**

```bash
rm src/content/__tests__/serviceFinder.test.ts
```

- [ ] **Step 6: Run the tests**

Run: `npm test`
Expected: All tests pass, including the new `chat widget content` suite. (`ServiceFinderPrompt.tsx` and `ServiceFinderWidget.tsx` still import from `@/content/serviceFinder`, which no longer exists — this will fail `npx tsc --noEmit` and `npm run build` until Task 2 updates those imports. That's expected; Task 2 immediately follows.)

- [ ] **Step 7: Commit**

```bash
git add src/content/schema.ts src/content/chatWidget.ts src/content/__tests__/chatWidget.test.ts
git rm src/content/serviceFinder.ts src/content/__tests__/serviceFinder.test.ts
git commit -m "feat: move service finder content to chatWidget.ts, add menu/FAQ/talk copy"
```

---

### Task 2: Rename the component and fix up its two consumers (no behavior change)

**Files:**
- Create: `src/components/ChatWidget.tsx` (copy of `src/components/ServiceFinderWidget.tsx`, same internals, just renamed and repointed at the new content module)
- Delete: `src/components/ServiceFinderWidget.tsx`
- Modify: `src/components/DeferredWidgets.tsx:17-20`
- Modify: `src/components/ServiceFinderPrompt.tsx:4,19`

**Interfaces:**
- Consumes: `chatWidget` from `@/content/chatWidget` (Task 1); `getNextStep`, `SERVICE_FINDER_OPEN_EVENT`, `type ServiceFinderAnswers`, `type ServiceFinderResult` from `@/lib/serviceFinder` (unchanged).
- Produces: `export function ChatWidget({locale}: {locale: Locale}): JSX.Element` from `src/components/ChatWidget.tsx`, replacing `ServiceFinderWidget`. All existing internal helpers (`QuestionStep`, `ResultStep`, `RestartButton`) and all existing `data-testid` values (`service-finder-bubble`, `service-finder-panel`, `service-finder-option`, `service-finder-result`) stay exactly as-is in this task — Task 3 is where the bubble click behavior and testids for new screens change.

This task is a pure rename: copy `ServiceFinderWidget.tsx`'s full contents into `ChatWidget.tsx`, rename the component function from `ServiceFinderWidget` to `ChatWidget`, and change every `serviceFinder.<field>` reference to `chatWidget.<field>` (the import changes from `import {serviceFinder} from '@/content/serviceFinder';` to `import {chatWidget} from '@/content/chatWidget';`, and every `serviceFinder.bubbleLabel`, `serviceFinder.panelHeading`, etc. becomes `chatWidget.bubbleLabel`, `chatWidget.panelHeading`, etc.). No other logic changes.

- [ ] **Step 1: Create `ChatWidget.tsx` from `ServiceFinderWidget.tsx`**

Copy the full current contents of `src/components/ServiceFinderWidget.tsx` into a new file `src/components/ChatWidget.tsx`, then apply these mechanical edits to the new file:

1. Change the import line:
   ```ts
   import {chatWidget} from '@/content/chatWidget';
   ```
2. Rename the exported function:
   ```ts
   export function ChatWidget({locale}: {locale: Locale}) {
   ```
3. Replace every `serviceFinder.` with `chatWidget.` (there are references to `serviceFinder.bubbleLabel`, `serviceFinder.panelHeading`, `serviceFinder.questions`, `serviceFinder.backLabel`, `serviceFinder.fallbackCta`, `serviceFinder.fallbackHeading`, `serviceFinder.fallbackBody`, `serviceFinder.bookLabel`, `serviceFinder.results`, `serviceFinder.restartLabel`).

Everything else — the JSDoc comment, `QuestionStep`, `ResultStep`, `RestartButton`, the `open`/`answers`/`history` state, the `OPEN_EVENT` listener, the bubble `button`, the modal `div` structure, every `data-testid` — stays byte-for-byte identical in this task.

- [ ] **Step 2: Delete the old component file**

```bash
rm src/components/ServiceFinderWidget.tsx
```

- [ ] **Step 3: Update `DeferredWidgets.tsx`**

In `src/components/DeferredWidgets.tsx`, replace:

```ts
const ServiceFinderWidget = dynamic(
  () => import('@/components/ServiceFinderWidget').then((m) => m.ServiceFinderWidget),
  {ssr: false},
);
```

with:

```ts
const ChatWidget = dynamic(
  () => import('@/components/ChatWidget').then((m) => m.ChatWidget),
  {ssr: false},
);
```

And in the component's return block, replace `<ServiceFinderWidget locale={locale} />` with `<ChatWidget locale={locale} />`. Update the comment above (which currently says "WelcomePopup and ServiceFinderWidget are both interactive extras...") to say "WelcomePopup and ChatWidget are both interactive extras...".

- [ ] **Step 4: Update `ServiceFinderPrompt.tsx`**

In `src/components/ServiceFinderPrompt.tsx`, change:

```ts
import {serviceFinder} from '@/content/serviceFinder';
```

to:

```ts
import {chatWidget} from '@/content/chatWidget';
```

and change the one usage:

```ts
{serviceFinder.promptLabel[locale]}
```

to:

```ts
{chatWidget.promptLabel[locale]}
```

- [ ] **Step 5: Run the type check and build**

Run: `npx tsc --noEmit`
Expected: No errors.

Run: `npm run build`
Expected: Build succeeds.

- [ ] **Step 6: Run the test suite and existing e2e suite**

Run: `npm test`
Expected: All tests pass.

Run: `npm run test:e2e -- e2e/service-finder.spec.ts`
Expected: All 3 existing tests still pass unmodified — this is the regression check that the rename introduced no behavior change. (`e2e/service-finder.spec.ts` still targets `service-finder-bubble`/`service-finder-panel`/`service-finder-option`/`service-finder-result`, which are untouched in this task.)

- [ ] **Step 7: Commit**

```bash
git add src/components/ChatWidget.tsx src/components/DeferredWidgets.tsx src/components/ServiceFinderPrompt.tsx
git rm src/components/ServiceFinderWidget.tsx
git commit -m "refactor: rename ServiceFinderWidget to ChatWidget, no behavior change"
```

---

### Task 3: Add the menu screen and the `ChatScreen` state model

**Files:**
- Modify: `src/components/ChatWidget.tsx`
- Create: `e2e/chat-widget.spec.ts` (replaces `e2e/service-finder.spec.ts`)
- Delete: `e2e/service-finder.spec.ts`

**Interfaces:**
- Consumes: `chatWidget.menuHeading`, `chatWidget.menuGreeting`, `chatWidget.menuFindServiceLabel`, `chatWidget.menuFaqLabel`, `chatWidget.menuTalkLabel`, `chatWidget.bookLabel`, `chatWidget.backLabel` (all from Task 1).
- Produces: internal type
  ```ts
  type ChatScreen =
    | {type: 'menu'}
    | {type: 'quiz'}
    | {type: 'faq-list'}
    | {type: 'faq-answer'; faqId: string}
    | {type: 'talk'};
  ```
  Task 4 adds the `faq-list`/`faq-answer` screen bodies; Task 5 adds the `talk` screen body. Both tasks render inside the `switch (screen.type)` this task introduces.

This task replaces `ChatWidget`'s `open: boolean` state with a `screen: ChatScreen | null` state (`null` = closed), adds the menu screen's UI, points the bubble click at the menu, and makes the existing `SERVICE_FINDER_OPEN_EVENT` listener open directly into `{type: 'quiz'}`. The quiz's own internal navigation (`answers`/`history`/`goBack`) is unchanged, except that going "back" past the first question now returns to the menu instead of closing the widget.

- [ ] **Step 1: Write the failing e2e test for the new menu-first flow**

Create `e2e/chat-widget.spec.ts`:

```ts
import {expect, test} from '@playwright/test';

test('clicking the bubble opens a menu, not the quiz directly', async ({page}) => {
  await page.goto('/');

  await page.getByTestId('chat-widget-bubble').click();
  await expect(page.getByTestId('chat-widget-panel')).toBeVisible();
  await expect(page.getByText('Hi, I’m here to help!')).toBeVisible();
  await expect(page.getByTestId('chat-menu-find-service')).toBeVisible();
  await expect(page.getByTestId('chat-menu-faq')).toBeVisible();
  await expect(page.getByTestId('chat-menu-book')).toBeVisible();
  await expect(page.getByTestId('chat-menu-talk')).toBeVisible();
});

test('walking the full quiz from the menu to a result deep-links the correct booking page', async ({page}) => {
  await page.goto('/');

  await page.getByTestId('chat-widget-bubble').click();
  await page.getByTestId('chat-menu-find-service').click();

  // Q1: goal -> "Relax and de-stress"
  await page.getByTestId('service-finder-option').filter({hasText: 'Entspannen'}).click();

  // Q2: massageType -> "Overall relaxation & stress relief"
  await page.getByTestId('service-finder-option').filter({hasText: 'Allgemeine Entspannung'}).click();

  // Q3: combine -> "No, just the treatment"
  await page.getByTestId('service-finder-option').filter({hasText: 'Nein, nur die Behandlung'}).click();

  // Q4: frequency -> "Just this once"
  await page.getByTestId('service-finder-option').filter({hasText: 'Nur dieses eine Mal'}).click();

  const result = page.getByTestId('service-finder-result');
  await expect(result).toBeVisible();
  await expect(result).toContainText('Wellness & Recovery Massage');

  await result.getByRole('link', {name: 'Termin buchen'}).click();
  await expect(page).toHaveURL(/\/buchen\?service=wellness-recovery-massage/);
});

test('answering "Not sure" recommends a Strategy Session instead of a service', async ({page}) => {
  await page.goto('/');

  await page.getByTestId('chat-widget-bubble').click();
  await page.getByTestId('chat-menu-find-service').click();
  await page.getByTestId('service-finder-option').filter({hasText: 'nicht sicher'}).click();

  await expect(page.getByText('Strategy Session buchen')).toBeVisible();
});

test('going back from the quiz’s first question returns to the menu', async ({page}) => {
  await page.goto('/');

  await page.getByTestId('chat-widget-bubble').click();
  await page.getByTestId('chat-menu-find-service').click();
  await page.getByTestId('service-finder-option').filter({hasText: 'Entspannen'}).click();
  // Q2 is now showing; go back once to Q1, then back again to reach the menu.
  await page.getByText('Zurück').click();
  await page.getByText('Zurück').click();

  await expect(page.getByTestId('chat-menu-find-service')).toBeVisible();
});

test('the services page prompt still opens straight into the quiz, skipping the menu', async ({page}) => {
  await page.goto('/leistungen');
  await page.getByText('Nicht sicher, welche Leistung passt?').click();

  await expect(page.getByTestId('service-finder-panel')).toBeVisible();
  await expect(page.getByTestId('chat-menu-find-service')).not.toBeVisible();
});

test('Escape closes the widget from the menu screen', async ({page}) => {
  await page.goto('/');

  await page.getByTestId('chat-widget-bubble').click();
  await expect(page.getByTestId('chat-widget-panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('chat-widget-panel')).not.toBeVisible();
});
```

- [ ] **Step 2: Delete the old e2e spec**

```bash
rm e2e/service-finder.spec.ts
```

- [ ] **Step 3: Run the new e2e spec to confirm it fails**

Run: `npm run test:e2e -- e2e/chat-widget.spec.ts`
Expected: FAIL — `chat-widget-bubble`/`chat-widget-panel`/`chat-menu-*` testids don't exist yet, and the bubble still opens the quiz directly.

- [ ] **Step 4: Implement the `ChatScreen` state and menu screen**

Edit `src/components/ChatWidget.tsx`. Replace the `open` state and the `OPEN_EVENT` effect, the bubble `button`, and the outer panel `div`'s open condition as follows.

Replace:

```ts
export function ChatWidget({locale}: {locale: Locale}) {
  const [open, setOpen] = useState(false);
  const [answers, setAnswers] = useState<ServiceFinderAnswers>({});
  const [history, setHistory] = useState<Array<keyof ServiceFinderAnswers>>([]);

  useEffect(() => {
    function launch() {
      setAnswers({});
      setHistory([]);
      setOpen(true);
    }
    window.addEventListener(OPEN_EVENT, launch);
    return () => window.removeEventListener(OPEN_EVENT, launch);
  }, []);
```

with:

```ts
type ChatScreen =
  | {type: 'menu'}
  | {type: 'quiz'}
  | {type: 'faq-list'}
  | {type: 'faq-answer'; faqId: string}
  | {type: 'talk'};

export function ChatWidget({locale}: {locale: Locale}) {
  const [screen, setScreen] = useState<ChatScreen | null>(null);
  const [answers, setAnswers] = useState<ServiceFinderAnswers>({});
  const [history, setHistory] = useState<Array<keyof ServiceFinderAnswers>>([]);

  useEffect(() => {
    function launchQuiz() {
      setAnswers({});
      setHistory([]);
      setScreen({type: 'quiz'});
    }
    window.addEventListener(OPEN_EVENT, launchQuiz);
    return () => window.removeEventListener(OPEN_EVENT, launchQuiz);
  }, []);
```

Replace the existing Escape-key effect's `open`/`close` references (`if (!open) return;` and the dependency array `[open]`) with `if (!screen) return;` and `[screen]`.

Replace:

```ts
  function close() {
    setOpen(false);
  }

  function launch() {
    setAnswers({});
    setHistory([]);
    setOpen(true);
  }
```

with:

```ts
  function close() {
    setScreen(null);
  }

  function openMenu() {
    setScreen({type: 'menu'});
  }

  function launchQuiz() {
    setAnswers({});
    setHistory([]);
    setScreen({type: 'quiz'});
  }
```

Replace the `goBack` function's body so that stepping back past the first question returns to the menu instead of leaving `history` empty with no visible change:

```ts
  function goBack() {
    setHistory((prev) => {
      const next = [...prev];
      const last = next.pop();
      if (last) {
        setAnswers((prevAnswers) => {
          const copy = {...prevAnswers};
          delete copy[last];
          return copy;
        });
        return next;
      }
      setScreen({type: 'menu'});
      return next;
    });
  }
```

Replace the focus-effect's dependency reference to `open`/`step` (`[open, step.type, ...]`) with `[screen, step.type, ...]`, and guard it with `if (screen?.type === 'quiz') panelRef.current?.focus();` instead of `if (open) panelRef.current?.focus();`. Keep the `step`/`panelRef` computation (`const step = getNextStep(answers);`) as-is — it's only read when `screen.type === 'quiz'`.

Replace the bubble button:

```tsx
      <button
        type="button"
        data-testid="service-finder-bubble"
        onClick={launch}
        aria-label={chatWidget.bubbleLabel[locale]}
        className="fixed right-4 bottom-20 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-forest text-2xl text-bone shadow-lg transition-opacity hover:opacity-90 sm:right-6 sm:bottom-6"
      >
        ?
      </button>
```

with:

```tsx
      <button
        type="button"
        data-testid="chat-widget-bubble"
        onClick={openMenu}
        aria-label={chatWidget.bubbleLabel[locale]}
        className="fixed right-4 bottom-20 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-forest text-bone shadow-lg transition-opacity hover:opacity-90 sm:right-6 sm:bottom-6"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-6 w-6">
          <path d="M12 2C6.48 2 2 5.94 2 10.75c0 2.57 1.33 4.87 3.42 6.45-.07.74-.33 2.04-1.23 3.5a.5.5 0 00.6.75c1.98-.72 3.36-1.6 4.17-2.22.96.26 1.98.42 3.04.42 5.52 0 10-3.94 10-8.75S17.52 2 12 2z" />
        </svg>
      </button>
```

Replace the outer panel's open condition and `data-testid`:

```tsx
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="service-finder-heading"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-6"
          onClick={(e) => e.target === e.currentTarget && close()}
        >
          <div
            data-testid="service-finder-panel"
            ref={panelRef}
            tabIndex={-1}
            className="relative max-h-[85vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface p-7 motion-reduce:transition-none"
          >
            <button
              type="button"
              onClick={close}
              aria-label={locale === 'de' ? 'Schließen' : 'Close'}
              className="absolute top-4 right-4 text-muted transition-colors hover:text-ink"
            >
              ✕
            </button>

            <h2 id="service-finder-heading" className="font-display text-2xl text-balance">
              {chatWidget.panelHeading[locale]}
            </h2>

            {step.type === 'question' ? (
              <QuestionStep
                questionId={step.questionId}
                locale={locale}
                canGoBack={history.length > 0}
                onAnswer={answer}
                onBack={goBack}
              />
            ) : (
              <ResultStep
                result={step.result}
                locale={locale}
                answers={answers}
                onRestart={launch}
                onClose={close}
              />
            )}
          </div>
        </div>
      )}
```

with:

```tsx
      {screen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="chat-widget-heading"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-6"
          onClick={(e) => e.target === e.currentTarget && close()}
        >
          <div
            data-testid="chat-widget-panel"
            ref={panelRef}
            tabIndex={-1}
            className="relative max-h-[85vh] w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface p-7 motion-reduce:transition-none"
          >
            <button
              type="button"
              onClick={close}
              aria-label={locale === 'de' ? 'Schließen' : 'Close'}
              className="absolute top-4 right-4 text-muted transition-colors hover:text-ink"
            >
              ✕
            </button>

            {screen.type === 'menu' && (
              <MenuScreen locale={locale} onFindService={launchQuiz} onFaq={() => setScreen({type: 'faq-list'})} onTalk={() => setScreen({type: 'talk'})} onClose={close} />
            )}

            {screen.type === 'quiz' && (
              <>
                <h2 id="chat-widget-heading" className="font-display text-2xl text-balance">
                  {chatWidget.panelHeading[locale]}
                </h2>

                {step.type === 'question' ? (
                  <QuestionStep
                    questionId={step.questionId}
                    locale={locale}
                    canGoBack={true}
                    onAnswer={answer}
                    onBack={goBack}
                  />
                ) : (
                  <ResultStep
                    result={step.result}
                    locale={locale}
                    answers={answers}
                    onRestart={launchQuiz}
                    onClose={close}
                  />
                )}
              </>
            )}
          </div>
        </div>
      )}
```

Note the `canGoBack` prop changes from `history.length > 0` to the literal `true`: every quiz question can now go back somewhere — either to the previous question, or (from question 1) to the menu — whereas before, question 1 had nowhere to go back to and hid the button. `goBack`'s new `else` branch (Step 4 above) is what makes question 1's "Back" click land on the menu instead of doing nothing.

(Task 4 adds `screen.type === 'faq-list'` and `screen.type === 'faq-answer'` branches here; Task 5 adds `screen.type === 'talk'`.)

- [ ] **Step 5: Add the `MenuScreen` component**

Add this function below `ChatWidget` (near `QuestionStep`):

```tsx
function MenuScreen({
  locale,
  onFindService,
  onFaq,
  onTalk,
  onClose,
}: {
  locale: Locale;
  onFindService: () => void;
  onFaq: () => void;
  onTalk: () => void;
  onClose: () => void;
}) {
  return (
    <div>
      <h2 id="chat-widget-heading" className="font-display text-2xl text-balance">
        {chatWidget.menuHeading[locale]}
      </h2>
      <p className="mt-2 text-sm text-muted">{chatWidget.menuGreeting[locale]}</p>

      <div className="mt-5 flex flex-col gap-3">
        <button
          type="button"
          data-testid="chat-menu-find-service"
          onClick={onFindService}
          className="rounded-full border border-line px-5 py-3 text-left text-sm transition-colors hover:border-sage hover:text-sage"
        >
          {chatWidget.menuFindServiceLabel[locale]}
        </button>
        <button
          type="button"
          data-testid="chat-menu-faq"
          onClick={onFaq}
          className="rounded-full border border-line px-5 py-3 text-left text-sm transition-colors hover:border-sage hover:text-sage"
        >
          {chatWidget.menuFaqLabel[locale]}
        </button>
        <Link
          href="/book"
          data-testid="chat-menu-book"
          onClick={onClose}
          className="rounded-full border border-line px-5 py-3 text-left text-sm transition-colors hover:border-sage hover:text-sage"
        >
          {chatWidget.bookLabel[locale]}
        </Link>
        <button
          type="button"
          data-testid="chat-menu-talk"
          onClick={onTalk}
          className="rounded-full border border-line px-5 py-3 text-left text-sm transition-colors hover:border-sage hover:text-sage"
        >
          {chatWidget.menuTalkLabel[locale]}
        </button>
      </div>
    </div>
  );
}
```

`Link` is already imported in this file (`import {Link} from '@/i18n/navigation';`), so no new import is needed for it.

- [ ] **Step 6: Run the e2e spec again**

Run: `npm run test:e2e -- e2e/chat-widget.spec.ts`
Expected: All 6 tests pass. (The last two tests — `/leistungen` prompt skipping the menu, and Escape closing from the menu — should already pass; the quiz-flow tests pass because `launchQuiz` reproduces the old `launch` behavior exactly.)

- [ ] **Step 7: Run the full checks**

Run: `npm test && npx tsc --noEmit && npm run build`
Expected: All pass.

- [ ] **Step 8: Commit**

```bash
git add src/components/ChatWidget.tsx e2e/chat-widget.spec.ts
git rm e2e/service-finder.spec.ts
git commit -m "feat: add chat widget menu screen in front of the quiz"
```

---

### Task 4: Add the FAQ list and FAQ answer screens

**Files:**
- Modify: `src/components/ChatWidget.tsx`
- Modify: `e2e/chat-widget.spec.ts`

**Interfaces:**
- Consumes: `getChatbotFaqs()` from `@/content/chatWidget` (Task 1, returns `Array<{id: string; question: LocalizedText; answer: LocalizedText}>` in `CHATBOT_FAQ_IDS` order); `chatWidget.faqListHeading`, `chatWidget.faqStillNeedHelp`, `chatWidget.faqSeeAllLabel`, `chatWidget.backLabel`; `site.whatsapp` from `@/content/site`.
- Produces: the `screen.type === 'faq-list'` and `screen.type === 'faq-answer'` branches inside `ChatWidget`'s render, each setting `screen` to `{type: 'menu'}` (back to menu) or `{type: 'faq-answer', faqId}` / `{type: 'faq-list'}` as navigation.

- [ ] **Step 1: Write the failing e2e test**

Add to `e2e/chat-widget.spec.ts`:

```ts
test('the FAQ list shows a curated question, its answer, and a WhatsApp fallback', async ({page}) => {
  await page.goto('/');

  await page.getByTestId('chat-widget-bubble').click();
  await page.getByTestId('chat-menu-faq').click();

  await expect(page.getByTestId('chat-faq-list')).toBeVisible();
  await page.getByTestId('chat-faq-item').filter({hasText: 'Stornierungsrichtlinie'}).click();

  await expect(page.getByTestId('chat-faq-answer')).toContainText('24 Stunden');
  await expect(page.getByText('Deine Frage war nicht dabei?')).toBeVisible();

  const panel = page.getByTestId('chat-widget-panel');
  await panel.getByRole('button', {name: 'Zurück'}).click();
  await expect(page.getByTestId('chat-faq-list')).toBeVisible();

  await panel.getByRole('button', {name: 'Zurück'}).click();
  await expect(page.getByTestId('chat-menu-find-service')).toBeVisible();
});
```

(`page.getByText('Zurück')` is ambiguous on this page — other German copy contains the substring "zurück" in longer words, e.g. "...zurückzugewinnen" in a FAQ answer — so these back-button clicks are scoped to the dialog panel and matched by button role, the fix Task 3 already needed for its own "Zurück" assertions.)

- [ ] **Step 2: Run it to confirm it fails**

Run: `npm run test:e2e -- e2e/chat-widget.spec.ts`
Expected: FAIL — `chat-faq-list`/`chat-faq-item`/`chat-faq-answer` don't exist yet.

- [ ] **Step 3: Add the import and the two render branches**

Add this import near the top of `src/components/ChatWidget.tsx`, alongside the existing `@/content/chatWidget` import:

```ts
import {getChatbotFaqs} from '@/content/chatWidget';
import {site} from '@/content/site';
```

Inside the panel, after the `{screen.type === 'quiz' && ( ... )}` block added in Task 3, add:

```tsx
            {screen.type === 'faq-list' && (
              <FaqListScreen
                locale={locale}
                onSelect={(faqId) => setScreen({type: 'faq-answer', faqId})}
                onBack={() => setScreen({type: 'menu'})}
              />
            )}

            {screen.type === 'faq-answer' && (
              <FaqAnswerScreen
                locale={locale}
                faqId={screen.faqId}
                onBack={() => setScreen({type: 'faq-list'})}
              />
            )}
```

- [ ] **Step 4: Add the `FaqListScreen` and `FaqAnswerScreen` components**

Add below `MenuScreen`:

```tsx
function FaqListScreen({
  locale,
  onSelect,
  onBack,
}: {
  locale: Locale;
  onSelect: (faqId: string) => void;
  onBack: () => void;
}) {
  const faqs = getChatbotFaqs();

  return (
    <div data-testid="chat-faq-list">
      <h2 id="chat-widget-heading" className="font-display text-2xl text-balance">
        {chatWidget.faqListHeading[locale]}
      </h2>

      <div className="mt-5 flex flex-col gap-3">
        {faqs.map((faq) => (
          <button
            key={faq.id}
            type="button"
            data-testid="chat-faq-item"
            onClick={() => onSelect(faq.id)}
            className="rounded-full border border-line px-5 py-3 text-left text-sm transition-colors hover:border-sage hover:text-sage"
          >
            {faq.question[locale]}
          </button>
        ))}
      </div>

      <Link
        href="/faq"
        className="mt-5 inline-block text-xs text-muted underline-offset-2 hover:underline"
      >
        {chatWidget.faqSeeAllLabel[locale]}
      </Link>

      <button
        type="button"
        onClick={onBack}
        className="mt-4 block w-full text-center text-xs text-muted underline-offset-2 hover:underline"
      >
        {chatWidget.backLabel[locale]}
      </button>
    </div>
  );
}

function FaqAnswerScreen({
  locale,
  faqId,
  onBack,
}: {
  locale: Locale;
  faqId: string;
  onBack: () => void;
}) {
  const faq = getChatbotFaqs().find((item) => item.id === faqId)!;

  return (
    <div data-testid="chat-faq-answer">
      <h2 id="chat-widget-heading" className="font-display text-xl text-balance">
        {faq.question[locale]}
      </h2>
      <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-muted">
        {faq.answer[locale]}
      </p>

      <div className="mt-6 border-t border-line pt-5 text-center">
        <p className="text-xs text-muted">{chatWidget.faqStillNeedHelp[locale]}</p>
        <a
          href={site.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block rounded-full border border-forest px-6 py-2.5 text-sm text-sage transition-colors hover:bg-forest hover:text-bone"
        >
          WhatsApp
        </a>
      </div>

      <button
        type="button"
        onClick={onBack}
        className="mt-4 block w-full text-center text-xs text-muted underline-offset-2 hover:underline"
      >
        {chatWidget.backLabel[locale]}
      </button>
    </div>
  );
}
```

`whitespace-pre-line` renders the `\n\n`-separated paragraphs already present in some `faqs.ts` answers (e.g. `preparation`) as line breaks, matching how the full `/faq` page presumably renders them.

- [ ] **Step 5: Run the e2e spec**

Run: `npm run test:e2e -- e2e/chat-widget.spec.ts`
Expected: All tests pass, including the new FAQ test.

- [ ] **Step 6: Run the full checks**

Run: `npm test && npx tsc --noEmit && npm run build`
Expected: All pass.

- [ ] **Step 7: Commit**

```bash
git add src/components/ChatWidget.tsx e2e/chat-widget.spec.ts
git commit -m "feat: add FAQ list and answer screens to chat widget"
```

---

### Task 5: Add the "Talk to Eddie" screen

**Files:**
- Modify: `src/components/ChatWidget.tsx`
- Modify: `e2e/chat-widget.spec.ts`

**Interfaces:**
- Consumes: `chatWidget.talkHeading`, `chatWidget.talkCallLabel`, `chatWidget.talkWhatsappLabel`, `chatWidget.backLabel`; `site.phoneHref`, `site.whatsapp` from `@/content/site` (already imported in Task 4).
- Produces: the `screen.type === 'talk'` branch inside `ChatWidget`'s render.

- [ ] **Step 1: Write the failing e2e test**

Add to `e2e/chat-widget.spec.ts`:

```ts
test('Talk to Eddie shows working call and WhatsApp links', async ({page}) => {
  await page.goto('/');

  await page.getByTestId('chat-widget-bubble').click();
  await page.getByTestId('chat-menu-talk').click();

  const call = page.getByTestId('chat-talk-call');
  await expect(call).toHaveAttribute('href', 'tel:+4917628932107');

  const whatsapp = page.getByTestId('chat-talk-whatsapp');
  await expect(whatsapp).toHaveAttribute('href', 'https://wa.me/4917628932107');

  await page.getByTestId('chat-widget-panel').getByRole('button', {name: 'Zurück'}).click();
  await expect(page.getByTestId('chat-menu-find-service')).toBeVisible();
});
```

- [ ] **Step 2: Run it to confirm it fails**

Run: `npm run test:e2e -- e2e/chat-widget.spec.ts`
Expected: FAIL — `chat-talk-call`/`chat-talk-whatsapp` don't exist yet.

- [ ] **Step 3: Add the render branch**

Inside the panel, after the `{screen.type === 'faq-answer' && ( ... )}` block added in Task 4, add:

```tsx
            {screen.type === 'talk' && (
              <TalkScreen locale={locale} onBack={() => setScreen({type: 'menu'})} />
            )}
```

- [ ] **Step 4: Add the `TalkScreen` component**

Add below `FaqAnswerScreen`:

```tsx
function TalkScreen({locale, onBack}: {locale: Locale; onBack: () => void}) {
  return (
    <div>
      <h2 id="chat-widget-heading" className="font-display text-2xl text-balance">
        {chatWidget.talkHeading[locale]}
      </h2>

      <div className="mt-5 flex flex-col gap-3">
        <a
          href={site.phoneHref}
          data-testid="chat-talk-call"
          className="rounded-full bg-forest px-7 py-3 text-center text-sm font-medium text-bone transition-opacity hover:opacity-90"
        >
          {chatWidget.talkCallLabel[locale]}
        </a>
        <a
          href={site.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="chat-talk-whatsapp"
          className="rounded-full border border-forest px-7 py-3 text-center text-sm text-sage transition-colors hover:bg-forest hover:text-bone"
        >
          {chatWidget.talkWhatsappLabel[locale]}
        </a>
      </div>

      <button
        type="button"
        onClick={onBack}
        className="mt-5 block w-full text-center text-xs text-muted underline-offset-2 hover:underline"
      >
        {chatWidget.backLabel[locale]}
      </button>
    </div>
  );
}
```

- [ ] **Step 5: Run the e2e spec**

Run: `npm run test:e2e -- e2e/chat-widget.spec.ts`
Expected: All tests pass, including the new Talk test.

- [ ] **Step 6: Run the full checks**

Run: `npm test && npx tsc --noEmit && npm run build`
Expected: All pass.

- [ ] **Step 7: Commit**

```bash
git add src/components/ChatWidget.tsx e2e/chat-widget.spec.ts
git commit -m "feat: add Talk to Eddie screen to chat widget"
```

---

### Task 6: Full-suite verification and bilingual manual walkthrough

**Files:** none (verification only).

**Interfaces:** none — this task consumes the finished `ChatWidget.tsx` from Tasks 1-5 and verifies it end-to-end; it produces nothing for a later task.

- [ ] **Step 1: Run the complete automated suite**

Run: `npm test && npx tsc --noEmit && npm run build && npm run test:e2e`
Expected: Everything passes, including the full Playwright suite (not just `chat-widget.spec.ts`) — this catches any cross-file regression (e.g. `e2e/home.spec.ts`, `e2e/layout.spec.ts`, `e2e/a11y.spec.ts` touching the floating bubble's old testid or copy).

- [ ] **Step 2: Manual bilingual walkthrough**

Start the dev server (`npm run dev`) and, in a browser, on both `/` (German) and `/en` (English):

1. Click the chat bubble — confirm the menu appears with all four options and the correct language's `menuHeading`/`menuGreeting` text.
2. "Find my service" — walk the quiz to a result, confirm "Back" from question 1 returns to the menu (not closed).
3. "Common questions" — open a FAQ, confirm its answer text matches `/faq`'s content for that question, confirm "Still need help" WhatsApp link opens `wa.me`, confirm "Back" twice returns through FAQ list to menu.
4. "Book now" — confirm it navigates to `/book` (or `/buchen` in German) and closes the widget.
5. "Talk to Eddie" — confirm the Call link's `href` is `tel:+4917628932107` and the WhatsApp link opens `wa.me/4917628932107`, same as the mobile contact bar.
6. On a narrow (mobile-width) viewport, confirm the bubble doesn't overlap `MobileContactBar`'s call/WhatsApp buttons.
7. On `/leistungen`, click the "Not sure which service fits?" prompt and confirm it still jumps straight into the quiz, not the menu.
8. Press Escape and click the backdrop from at least two different screens (e.g. FAQ list and Talk) to confirm both close the widget entirely.

- [ ] **Step 3: Report results**

No commit for this task — it's verification only. If every check in Steps 1-2 passes, the feature is complete and ready for Eddie to review locally before anything is pushed to `main`.
