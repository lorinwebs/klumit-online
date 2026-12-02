import { NextRequest, NextResponse } from 'next/server';
import {
  isAllowedKlumitOnlineWebsiteTelegramPage,
  sendCriticalTelegramMessage,
  escapeHtml,
  breakUrlForTelegram,
} from '@/lib/telegram';

/** A visitor tapped "customer service" (WhatsApp) or "store directions" on the home page. */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const pageUrl = typeof body.pageUrl === 'string' ? body.pageUrl.trim() : '';
    if (!pageUrl || !isAllowedKlumitOnlineWebsiteTelegramPage(pageUrl)) {
      return NextResponse.json({ success: true, skipped: true });
    }

    const title =
      body.button === 'support'
        ? '💬 <b>לחיצה על שירות לקוחות (וואטסאפ)</b>'
        : body.button === 'store'
          ? '📍 <b>לחיצה על ניווט לחנות</b>'
          : null;
    if (!title) {
      return NextResponse.json({ success: true, skipped: true });
    }

    const message = `${title}

🔗 דף: ${escapeHtml(breakUrlForTelegram(pageUrl))}
📅 תאריך: ${new Date().toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem' })}`;

    // Goes to the manager's WhatsApp and to the critical-events Telegram bot
    const result = await sendCriticalTelegramMessage(message, { kind: 'pageUrl', pageUrl });

    if (!result) {
      return NextResponse.json({ success: false, error: 'Failed to send notification' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error('Error in notify-contact-click API:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
