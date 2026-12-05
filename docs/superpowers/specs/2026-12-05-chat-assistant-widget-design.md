# Chat Assistant Widget — Design

## Background

Eddie's IT contact suggested adding a chatbot to the website to interact with
visitors ("I'm here to help", "what can I help you with"). The site already
has a floating quiz bubble — `ServiceFinderWidget`
(`src/components/ServiceFinderWidget.tsx`) — that asks a short rule-based
question tree and recommends one of the five services. Adding a second
floating chat bubble next to it would be redundant and visually cluttered.

Decision (confirmed with Eddie): fold the chatbot into the existing widget
rather than build a separate one. No AI model, no new backend, no
third-party script — purely rule-based, built from content that already
exists on the site (`src/content/faqs.ts`, `src/content/site.ts`). This
keeps AGENTS.md rule 2 (no third-party script on page load) and the
cookie-banner-free status untouched, and rule 1 (every string needs `{de,
en}`) applies to all new copy as usual.

## What changes

The floating bubble becomes a chat-style entry point. Opening it shows a
**menu** screen first (new) instead of jumping straight into the quiz:

- **Find my service** → today's quiz, unchanged (`lib/serviceFinder.ts`
  decision tree, `getNextStep`, all existing question/result screens)
- **Common questions** → a curated list of FAQs, answers reused verbatim
  from `src/content/faqs.ts` (no content duplication)
- **Book now** → links straight to `/book`, closing the widget
- **Talk to Eddie** → phone + WhatsApp links, same as `MobileContactBar`
  (`site.phoneHref`, `site.whatsapp`)

The existing `/leistungen` page prompt (`ServiceFinderPrompt.tsx`) opens the
quiz via the `pbl:open-service-finder` window event. That must keep jumping
**straight into the quiz**, skipping the new menu — this is the one existing
integration point that must not regress.

## Component structure

Rename `src/components/ServiceFinderWidget.tsx` → `src/components/ChatWidget.tsx`
(a pure rename/restructure; update the one import in
`src/components/DeferredWidgets.tsx`). The exported component name becomes
`ChatWidget`. `SERVICE_FINDER_OPEN_EVENT` (`'pbl:open-service-finder'`) stays
exactly as-is — `ServiceFinderPrompt.tsx` keeps dispatching the same event
name, no changes there.

Internal screen state becomes a union instead of a single `open` boolean:

```ts
type ChatScreen =
  | {type: 'menu'}
  | {type: 'quiz'} // delegates to existing getNextStep/answers/history state
  | {type: 'faq-list'}
  | {type: 'faq-answer'; faqId: string}
  | {type: 'talk'};
```

- Bubble click → `{type: 'menu'}`
- `SERVICE_FINDER_OPEN_EVENT` listener → `{type: 'quiz'}` directly (resets
  `answers`/`history` exactly as today)
- The existing quiz question/result rendering (`QuestionStep`, `ResultStep`,
  `RestartButton`) moves unchanged into a `QuizScreen` sub-component used
  when `screen.type === 'quiz'`
- All screens render inside the same modal shell currently used by the quiz
  panel (`rounded-2xl border border-line bg-surface`, `max-w-md`, same
  `z-50` overlay, same Escape/backdrop-click close, same focus-on-open
  behavior) — only the inner content swaps per screen
- Every non-menu screen gets a "Back" control that returns to `{type:
  'menu'}` (quiz screen keeps its own existing back-through-questions
  behavior first, then "Back" from question 1 returns to the menu instead
  of closing)

## Content changes

New content lives alongside the existing quiz content. Rename
`src/content/serviceFinder.ts` → `src/content/chatWidget.ts` (update the one
import in `ChatWidget.tsx`); the schema export in `src/content/schema.ts`
(`serviceFinderContentSchema`) gets the new fields added rather than a
second schema, since it's all one widget's content now.

New fields (all `{de, en}` except the curated id list):

- `bubbleLabel` — update wording (was "Which service fits me?"); now a
  general "Chat with us" / "Chat mit uns" style aria-label
- `menuGreeting` — short greeting line, e.g. "Hi! What can I help you
  with?" / "Hallo! Wie kann ich dir helfen?"
- `menuFindServiceLabel`, `menuFaqLabel`, `menuBookLabel`, `menuTalkLabel` —
  the four menu button labels
- `faqListHeading` — "Common questions" / "Häufige Fragen"
- `faqBackLabel`, `menuBackLabel` — back-navigation labels (reuse existing
  `backLabel` pattern already in the quiz content)
- `faqStillNeedHelp` — fallback line above the WhatsApp link on the FAQ
  answer screen, e.g. "Didn't find your answer?" / "Deine Frage war nicht
  dabei?"
- `talkHeading` — "Talk to Eddie directly" / "Direkt mit Eddie sprechen"
- `talkCallLabel`, `talkWhatsappLabel` — reuse `MobileContactBar`'s existing
  "Call"/"Anrufen" and "WhatsApp" wording for consistency

Curated FAQ ids (new const `CHATBOT_FAQ_IDS` in `src/content/chatWidget.ts`,
referencing existing ids in `src/content/faqs.ts` — no text copied):

```ts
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
```

These were picked as the questions a first-time visitor is most likely to
ask before booking; deeper coaching-specific FAQs (nutrition, injuries,
results timeline, etc.) are left on the full `/faqs` page only. The FAQ list
screen shows these id's questions (in this order) pulled live from
`faqs.ts`'s groups, plus a plain link to `/faqs` for anything not listed.

A new content test (alongside the existing
`src/content/__tests__/serviceFinder.test.ts`, renamed to
`chatWidget.test.ts`) asserts every id in `CHATBOT_FAQ_IDS` exists somewhere
in `faqs.ts` — this is what catches an id getting renamed or removed there
in the future.

## Visual treatment

- Bubble icon changes from the `?` glyph to a simple inline chat-bubble SVG
  (two to three `<path>`/`<rect>` shapes, hand-written — no icon library
  dependency, consistent with the rest of the codebase using zero UI
  component libraries).
- Bubble position, size, and z-index are unchanged: `fixed right-4
  bottom-20 z-40 h-14 w-14 ... sm:right-6 sm:bottom-6`. This spot is already
  proven clear of `MobileContactBar` (`z-40`, `bottom-0`, `sm:hidden`) on
  mobile and doesn't need re-verification, just a regression check.
- Menu, FAQ list, FAQ answer, and Talk screens all reuse the exact modal
  shell (padding, border, button styles) the quiz result screen already
  uses, so no new visual language is introduced.

## Testing

Vitest (`src/components/__tests__/ChatWidget.test.tsx`, renamed from the
existing service-finder widget test file, extended):

- Bubble click opens the menu screen (not the quiz) with all four options
  visible
- Dispatching `SERVICE_FINDER_OPEN_EVENT` opens directly into the quiz
  screen, skipping the menu (regression test for the `/leistungen`
  integration)
- Clicking "Find my service" from the menu enters the existing quiz flow;
  existing quiz behavior assertions (question → answer → result,
  back-through-history) still pass unchanged
- Clicking "Common questions" shows the curated FAQ list; clicking a
  question shows its exact `{de, en}` answer text from `faqs.ts`; "Back"
  returns to the FAQ list; from the FAQ list, "Back" returns to the menu
- Clicking "Book now" and "Talk to Eddie" render the expected link
  hrefs/content
- Escape key and backdrop click close the widget entirely from every screen
  type, not just the menu

Content test: `CHATBOT_FAQ_IDS` ids all resolve in `faqs.ts` (described
above).

Manual verification (same style as the LogoIntro timing check): open via
bubble on both locales, walk all four menu paths, confirm the
`/leistungen` prompt still opens straight into the quiz, and check mobile
viewport for any overlap with `MobileContactBar`.

## Out of scope

- No AI/LLM integration — explicitly rejected in favor of the rule-based
  approach.
- No new third-party script or backend endpoint.
- No change to `lib/serviceFinder.ts`'s decision-tree logic.
- No change to the full `/faqs` page — the chat FAQ list is a curated
  subset that links out to it, not a replacement.
