import OpenAI from "openai";

const apiKey = process.env.OPENAI_API_KEY?.trim();
const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

export const isMockMode = !apiKey;

const client = apiKey ? new OpenAI({ apiKey }) : null;

export interface CompletionRequest {
  systemPrompt: string;
  userMessage: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
}

/**
 * Runs a chat completion for an agent. When no OPENAI_API_KEY is configured
 * the backend falls back to deterministic mock responses so the whole app
 * (API + mobile client) is fully runnable and demo-able with zero credentials.
 */
export async function complete(request: CompletionRequest): Promise<string> {
  if (isMockMode || !client) {
    return mockComplete(request);
  }

  const response = await client.chat.completions.create({
    model,
    messages: [
      { role: "system", content: request.systemPrompt },
      ...(request.history ?? []),
      { role: "user", content: request.userMessage },
    ],
  });

  return response.choices[0]?.message?.content?.trim() ?? "(no response)";
}

function mockComplete({ systemPrompt, userMessage }: CompletionRequest): string {
  const roleLine = systemPrompt.split("\n")[0] ?? "Agent";
  return (
    `[mock response - set OPENAI_API_KEY for real reasoning]\n` +
    `${roleLine}\n\n` +
    `Received: "${userMessage}"\n` +
    `Acknowledged. In production this agent would use the LLM and its configured tools ` +
    `to carry out this request and report back with concrete results.`
  );
}
