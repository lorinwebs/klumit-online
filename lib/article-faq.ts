import type { FaqItem } from '@/lib/seo';

const HEADING = /<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi;
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', '#39': "'", '#x27': "'" };

function text(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|nbsp|#39|#x27);/g, (_, name: string) => ENTITIES[name])
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Questions and answers from the article's "שאלות נפוצות" section. Articles write them either as
 * sub-headings followed by paragraphs, or as paragraphs that open with the question in bold.
 */
export function extractArticleFaq(html: string): FaqItem[] {
  const headings = [...html.matchAll(HEADING)];
  const faqIndex = headings.findIndex((h) => text(h[2]).includes('שאלות נפוצות'));
  if (faqIndex === -1) return [];

  const faqHeading = headings[faqIndex];
  const level = Number(faqHeading[1]);
  const start = faqHeading.index! + faqHeading[0].length;
  const next = headings.slice(faqIndex + 1).find((h) => Number(h[1]) <= level);
  const section = html.slice(start, next ? next.index : html.length);

  const items: FaqItem[] = [];
  const questions = [...section.matchAll(HEADING)].filter((h) => Number(h[1]) > level);
  if (questions.length > 0) {
    questions.forEach((q, i) => {
      const end = i + 1 < questions.length ? questions[i + 1].index : section.length;
      const answer = text(section.slice(q.index! + q[0].length, end));
      if (answer) items.push({ question: text(q[2]), answer });
    });
    return items;
  }

  for (const [, paragraph] of section.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)) {
    const match = paragraph.match(/^\s*<(strong|b)[^>]*>([\s\S]*?)<\/\1>([\s\S]*)$/i);
    if (!match) continue;
    const question = text(match[2]);
    const answer = text(match[3]);
    if (question.endsWith('?') && answer) items.push({ question, answer });
  }
  return items;
}
