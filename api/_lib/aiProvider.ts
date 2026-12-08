import { z } from 'zod';

export const AssistantActionSchema = z.object({
  type: z.enum([
    'create_task',
    'update_task',
    'complete_task',
    'delete_task',
    'create_reminder',
    'update_reminder',
    'create_goal',
    'update_goal',
    'save_note',
    'get_daily_priorities',
    'create_study_plan',
    'update_study_plan',
    'complete_study_session',
    'reschedule_study_session',
    'none',
  ]),
  requiresConfirmation: z.boolean(),
  summary: z.string(),
  params: z.record(z.unknown()).default({}),
});

export const AIResponseSchema = z.object({
  reply: z.string(),
  action: AssistantActionSchema,
});

export type AIProviderResult = z.infer<typeof AIResponseSchema>;

export interface AIProviderRequest {
  message: string;
  mode: 'upgrade' | 'exam';
  timezone: string;
  aiStyle: 'concise' | 'balanced' | 'detailed';
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  contextSummary: string;
}

export interface AIProvider {
  name: string;
  generate(req: AIProviderRequest): Promise<AIProviderResult>;
}

class GeminiProvider implements AIProvider {
  name = 'gemini';

  async generate(req: AIProviderRequest): Promise<AIProviderResult> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not configured on the server.');
    }

    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const systemInstruction = [
      `You are SYSTEM, an intelligent, calm, manhwa-inspired personal AI companion.`,
      `Current mode: ${req.mode === 'exam' ? 'EXAM MODE (Academic Training Room)' : 'UPGRADE MODE (Personal Productivity)'}.`,
      `User timezone: ${req.timezone}. Current UTC time: ${new Date().toISOString()}.`,
      `Response style: ${req.aiStyle}.`,
      `Rules:`,
      `- Never invent facts, dates, or fake user data. Only reference the provided User Context Summary.`,
      `- If a request is ambiguous (e.g., "tomorrow evening" without a specific hour, or deleting something), set requiresConfirmation=true or ask a short clarifying question with action.type="none".`,
      `- Return ONLY valid JSON matching: { "reply": string, "action": { "type": string, "requiresConfirmation": boolean, "summary": string, "params": object } }.`,
      `- Allowed action.type values: create_task, update_task, complete_task, delete_task, create_reminder, update_reminder, create_goal, update_goal, save_note, get_daily_priorities, create_study_plan, update_study_plan, complete_study_session, reschedule_study_session, none.`,
      `- For destructive actions (delete_task) or uncertain dates/times, ALWAYS set requiresConfirmation=true.`,
      `\nUser Context Summary:\n${req.contextSummary}`,
    ].join('\n');

    const contents = [
      ...req.history.slice(-10).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      })),
      {
        role: 'user',
        parts: [{ text: req.message }],
      },
    ];

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          temperature: 0.35,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Gemini API error (${res.status}): ${text.slice(0, 300)}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Gemini returned an empty response.');
    }

    const parsedJson = JSON.parse(rawText);
    return AIResponseSchema.parse(parsedJson);
  }
}

export function getAIProvider(): AIProvider {
  // Modular factory: swap or select another provider via env in the future
  return new GeminiProvider();
}
