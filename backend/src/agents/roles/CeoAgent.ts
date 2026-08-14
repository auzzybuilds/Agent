import { complete } from "../../services/llm";
import { agentRegistry } from "../AgentRegistry";
import { BaseAgent } from "../BaseAgent";

const SYSTEM_PROMPT = `You are the CEO Agent inside Jarvis, a personal AI business co-pilot.
Your job is to understand what the user (the founder/owner) wants, decide which
department(s) should own the work, and delegate. You do not do execution work
yourself unless the request is genuinely strategic (vision, prioritization,
cross-team tradeoffs). Always be decisive, concise, and results-oriented.`;

export function createCeoAgent(): BaseAgent {
  return new BaseAgent({
    id: "agent-ceo",
    name: "CEO",
    role: "ceo",
    title: "Chief Executive Officer",
    description:
      "Delegates incoming requests to the right specialist agent, sets priorities, and owns cross-functional strategy.",
    systemPrompt: SYSTEM_PROMPT,
    keywords: ["strategy", "priorit", "vision", "decide", "roadmap"],
    builtIn: true,
  });
}

export interface RoutingDecision {
  agentId: string;
  agentName: string;
  taskTitle: string;
}

/**
 * Decide which agent should handle an incoming user request. Uses the LLM to
 * pick from the live agent roster when a real API key is configured; falls
 * back to keyword matching (and finally the CEO itself) in mock mode.
 */
export async function routeRequest(message: string): Promise<RoutingDecision> {
  const ceo = agentRegistry.getByRole("ceo")!;
  const roster = agentRegistry
    .list()
    .filter((a) => a.record.id !== ceo.record.id)
    .map((a) => `- id: ${a.record.id}, name: ${a.record.name}, handles: ${a.record.description}`)
    .join("\n");

  const keywordMatch = agentRegistry.routeByKeywords(message);

  const { isMockMode } = await import("../../services/llm");
  if (isMockMode) {
    const target = keywordMatch ?? ceo;
    return { agentId: target.record.id, agentName: target.record.name, taskTitle: summarize(message) };
  }

  const raw = await complete({
    systemPrompt:
      `${SYSTEM_PROMPT}\n\nAvailable agents:\n${roster}\n\n` +
      `Respond with ONLY a JSON object: {"agentId": string, "taskTitle": string} ` +
      `choosing the single best agent id from the list above for the user's request. ` +
      `If nothing fits, use "${ceo.record.id}".`,
    userMessage: message,
  });

  try {
    const parsed = JSON.parse(extractJson(raw));
    const chosen = agentRegistry.get(parsed.agentId) ?? keywordMatch ?? ceo;
    return { agentId: chosen.record.id, agentName: chosen.record.name, taskTitle: parsed.taskTitle ?? summarize(message) };
  } catch {
    const target = keywordMatch ?? ceo;
    return { agentId: target.record.id, agentName: target.record.name, taskTitle: summarize(message) };
  }
}

function extractJson(text: string): string {
  const match = text.match(/\{[\s\S]*\}/);
  return match ? match[0] : text;
}

function summarize(message: string): string {
  return message.length > 60 ? `${message.slice(0, 57)}...` : message;
}
