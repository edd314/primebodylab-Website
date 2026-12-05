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
