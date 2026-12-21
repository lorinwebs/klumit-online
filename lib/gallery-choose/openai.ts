import { randomUUID } from 'crypto';
import { getPostHogClient } from '@/lib/posthog-server';
import { FACE_PROMPT, SCORE_PROMPT } from './prompts';

const BUCKET = 'mekif-chet-reunion';

function parseVisionJson(txt: string): Record<string, unknown> {
  try {
    return JSON.parse(txt.replace(/```json/g, '').replace(/```/g, '').trim());
  } catch {
    return {};
  }
}

const OPENAI_MODEL = 'gpt-4o';

// Reports one OpenAI call to PostHog AI Observability. Never throws: analytics must not break the request.
async function captureGeneration(properties: Record<string, unknown>): Promise<void> {
  try {
    const posthog = getPostHogClient();
    posthog.capture({
      // No user in scope for these calls, so the event stays anonymous (no person profile).
      distinctId: randomUUID(),
      event: '$ai_generation',
      properties: {
        $ai_trace_id: randomUUID(), // one-shot call: one trace per generation
        $ai_session_id: null, // single-trace workload, no conversation
        $ai_model: OPENAI_MODEL,
        $ai_provider: 'openai',
        $ai_base_url: 'https://api.openai.com/v1',
        $ai_request_url: 'https://api.openai.com/v1/chat/completions',
        $process_person_profile: false,
        ...properties,
      },
    });
    await posthog.shutdown();
  } catch (e) {
    console.warn('PostHog $ai_generation capture skipped:', e);
  }
}

async function visionJson(
  prompt: string,
  imgB64: string,
  contentType: string,
  maxTokens: number,
  spanName: string,
): Promise<Record<string, unknown>> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('missing OPENAI_API_KEY');

  const startedAt = Date.now();
  const baseProps = {
    $ai_span_name: spanName,
    // The image itself (base64) is left out of the event; only the text prompt is sent.
    $ai_input: [
      {
        role: 'user',
        content: [
          { type: 'text', text: prompt },
          { type: 'image', image: '[image omitted]' },
        ],
      },
    ],
    $ai_max_tokens: maxTokens,
  };

  let res: Response;
  let data: any;
  try {
    res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        max_tokens: maxTokens,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: {
                  url: `data:${contentType};base64,${imgB64}`,
                  detail: 'low',
                },
              },
              { type: 'text', text: prompt },
            ],
          },
        ],
      }),
    });
  } catch (e) {
    await captureGeneration({
      ...baseProps,
      $ai_latency: (Date.now() - startedAt) / 1000,
      $ai_is_error: true,
      $ai_error: e instanceof Error ? e.message : String(e),
    });
    throw e;
  }

  try {
    data = await res.json();
  } catch (e) {
    await captureGeneration({
      ...baseProps,
      $ai_latency: (Date.now() - startedAt) / 1000,
      $ai_http_status: res.status,
      $ai_is_error: true,
      $ai_error: `invalid JSON response (HTTP ${res.status})`,
    });
    throw new Error(`OpenAI returned invalid JSON (HTTP ${res.status})`);
  }

  const generationProps = {
    ...baseProps,
    $ai_input_tokens: data?.usage?.prompt_tokens,
    $ai_output_tokens: data?.usage?.completion_tokens,
    $ai_max_tokens: maxTokens,
    $ai_latency: (Date.now() - startedAt) / 1000,
    $ai_http_status: res.status,
  };
  if (!res.ok) {
    await captureGeneration({
      ...generationProps,
      $ai_is_error: true,
      $ai_error: data?.error?.message || res.statusText,
    });
    const msg = data?.error?.message || res.statusText;
    const is429 = res.status === 429 || String(msg).includes('429');
    const err = new Error(msg) as Error & { status?: number; retryAfter?: number };
    err.status = is429 ? 429 : res.status;
    err.retryAfter = is429 ? 30 : 0;
    throw err;
  }

  const txt = data.choices?.[0]?.message?.content?.trim() || '';
  await captureGeneration({
    ...generationProps,
    $ai_output_choices: [{ role: 'assistant', content: txt }],
    $ai_stop_reason: data.choices?.[0]?.finish_reason,
  });
  return parseVisionJson(txt);
}

export async function loadImageB64(payload: {
  path?: string;
  url?: string;
  image_b64?: string;
  content_type?: string;
}): Promise<{ filePath: string; imgB64: string; contentType: string }> {
  const filePath = payload.path || payload.url;
  if (!filePath) throw new Error('path required');

  if (payload.image_b64) {
    const ct = (payload.content_type || 'image/jpeg').split(';')[0];
    return { filePath, imgB64: payload.image_b64, contentType: ct };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const imageUrl = filePath.startsWith('http')
    ? filePath
    : `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${filePath}`;

  const imgRes = await fetch(imageUrl);
  if (!imgRes.ok) throw new Error(`image fetch ${imgRes.status}`);
  const buf = Buffer.from(await imgRes.arrayBuffer());
  const ext = filePath.split('.').pop()?.toLowerCase() || 'jpg';
  const mime: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
  };
  return {
    filePath,
    imgB64: buf.toString('base64'),
    contentType: mime[ext] || 'image/jpeg',
  };
}

export async function analyzeFaces(imgB64: string, contentType: string) {
  const parsed = await visionJson(FACE_PROMPT, imgB64, contentType, 150, 'gallery_analyze_faces');
  let count = 0;
  try {
    count = Math.max(0, parseInt(String(parsed.count), 10) || 0);
  } catch {
    count = 0;
  }
  return { count, desc: String(parsed.desc || '') };
}

export async function scorePhoto(imgB64: string, contentType: string) {
  const parsed = await visionJson(SCORE_PROMPT, imgB64, contentType, 80, 'gallery_score_photo');
  let score = 0;
  try {
    score = Math.max(1, Math.min(100, parseInt(String(parsed.score), 10) || 0));
  } catch {
    score = 0;
  }
  return { score };
}
