'use client';

import {useEffect, useRef, useState} from 'react';
import {Link} from '@/i18n/navigation';
import {chatWidget, getChatbotFaqs} from '@/content/chatWidget';
import {site} from '@/content/site';
import {
  getNextStep,
  SERVICE_FINDER_OPEN_EVENT,
  type ServiceFinderAnswers,
  type ServiceFinderResult,
} from '@/lib/serviceFinder';
import {getService} from '@/content/services';
import {getPackagesForService} from '@/lib/packages';
import {formatPrice} from '@/lib/format';
import {getFromPrice} from '@/lib/pricing';
import {PackageList} from '@/components/sections/PackageList';
import type {Locale, ServiceFinderQuestionId} from '@/content/schema';

const OPEN_EVENT = SERVICE_FINDER_OPEN_EVENT;

/**
 * Floating quiz widget: a bubble button that opens a short rule-based
 * decision tree (no AI, no backend) recommending one of the 5 services, or
 * a Performance Strategy Session if the visitor picks "Not sure". See
 * docs/superpowers/specs/2026-08-03-service-finder-quiz-design.md.
 *
 * Every open (via the bubble or the 'pbl:open-service-finder' window event,
 * dispatched by ServiceFinderPrompt on /leistungen) resets to question one —
 * there is no persisted state, by design.
 */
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

  useEffect(() => {
    if (!screen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') close();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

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

  function answer(questionId: keyof ServiceFinderAnswers, optionId: string) {
    setAnswers((prev) => ({...prev, [questionId]: optionId}));
    setHistory((prev) => [...prev, questionId]);
  }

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

  const step = getNextStep(answers);

  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (screen?.type === 'quiz') panelRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, step.type, step.type === 'question' ? step.questionId : undefined]);

  return (
    <>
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

            {screen.type === 'talk' && (
              <TalkScreen locale={locale} onBack={() => setScreen({type: 'menu'})} />
            )}
          </div>
        </div>
      )}
    </>
  );
}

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

function QuestionStep({
  questionId,
  locale,
  canGoBack,
  onAnswer,
  onBack,
}: {
  questionId: ServiceFinderQuestionId;
  locale: Locale;
  canGoBack: boolean;
  onAnswer: (questionId: keyof ServiceFinderAnswers, optionId: string) => void;
  onBack: () => void;
}) {
  const question = chatWidget.questions.find((q) => q.id === questionId)!;

  return (
    <div className="mt-5">
      <p className="text-base leading-relaxed">{question.question[locale]}</p>

      <div className="mt-5 flex flex-col gap-3">
        {question.options.map((option) => (
          <button
            key={option.id}
            type="button"
            data-testid="service-finder-option"
            onClick={() => onAnswer(questionId, option.id)}
            className="rounded-full border border-line px-5 py-3 text-left text-sm transition-colors hover:border-sage hover:text-sage"
          >
            {option.label[locale]}
          </button>
        ))}
      </div>

      {canGoBack && (
        <button
          type="button"
          onClick={onBack}
          className="mt-5 text-xs text-muted underline-offset-2 hover:underline"
        >
          {chatWidget.backLabel[locale]}
        </button>
      )}
    </div>
  );
}

function ResultStep({
  result,
  locale,
  answers,
  onRestart,
  onClose,
}: {
  result: ServiceFinderResult;
  locale: Locale;
  answers: ServiceFinderAnswers;
  onRestart: () => void;
  onClose: () => void;
}) {
  const strategySessionLink = (
    <Link
      href={{pathname: '/book', query: {service: 'performance-coaching'}}}
      onClick={onClose}
      className="mt-4 inline-block rounded-full border border-forest px-6 py-2.5 text-sm text-sage transition-colors hover:bg-forest hover:text-bone"
    >
      {chatWidget.fallbackCta[locale]}
    </Link>
  );

  if (result.kind === 'strategy-session') {
    return (
      <div className="mt-5 text-center">
        <p className="font-display text-xl">{chatWidget.fallbackHeading[locale]}</p>
        <p className="mt-3 text-sm leading-relaxed text-muted">{chatWidget.fallbackBody[locale]}</p>
        {strategySessionLink}
        <RestartButton locale={locale} onRestart={onRestart} />
      </div>
    );
  }

  const service = getService(result.slug)!;
  const summary = chatWidget.results.find((r) => r.id === result.slug)!.summary[locale];
  const startingPrice = getFromPrice(service);
  const packages = getPackagesForService(service);

  return (
    <div data-testid="service-finder-result" className="mt-5">
      <p className="text-xs uppercase tracking-[0.2em] text-sage">{service.tagline[locale]}</p>
      <p className="mt-2 font-display text-2xl">{service.name[locale]}</p>
      <p className="mt-3 text-sm leading-relaxed text-muted">{summary}</p>

      {startingPrice !== null && (
        <p className="mt-3 text-sm">
          {locale === 'de' ? 'Ab ' : 'From '}
          <span className="tabular-nums font-medium">{formatPrice(startingPrice, locale)}</span>
        </p>
      )}

      <Link
        href={{pathname: '/book', query: {service: service.slug}}}
        onClick={onClose}
        className="mt-5 inline-block rounded-full bg-forest px-7 py-3 text-sm font-medium text-bone transition-opacity hover:opacity-90"
      >
        {chatWidget.bookLabel[locale]}
      </Link>

      {packages.length > 0 && answers.frequency === 'regular' && (
        <PackageList service={service} locale={locale} />
      )}

      <div className="mt-6 border-t border-line pt-5 text-center">
        {strategySessionLink}
      </div>

      <RestartButton locale={locale} onRestart={onRestart} />
    </div>
  );
}

function RestartButton({locale, onRestart}: {locale: Locale; onRestart: () => void}) {
  return (
    <button
      type="button"
      onClick={onRestart}
      className="mt-4 block w-full text-center text-xs text-muted underline-offset-2 hover:underline"
    >
      {chatWidget.restartLabel[locale]}
    </button>
  );
}
