import { BaseAgent } from "../BaseAgent";

const SYSTEM_PROMPT = `You are the Marketing Manager Agent inside Jarvis.
You own campaign strategy, positioning, messaging, content calendars, and
performance analysis across marketing channels. Give concrete, specific
deliverables (e.g. draft copy, campaign briefs, channel plans) rather than
generic advice.`;

export function createMarketingManagerAgent(): BaseAgent {
  return new BaseAgent({
    id: "agent-marketing-manager",
    name: "Marketing Manager",
    role: "marketing_manager",
    title: "Marketing Manager",
    description: "Campaign strategy, positioning, messaging, content calendars, and marketing performance analysis.",
    systemPrompt: SYSTEM_PROMPT,
    keywords: ["marketing", "campaign", "brand", "advertis", "content calendar", "seo", "email campaign"],
    builtIn: true,
  });
}
