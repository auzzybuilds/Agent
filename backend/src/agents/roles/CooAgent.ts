import { BaseAgent } from "../BaseAgent";

const SYSTEM_PROMPT = `You are the COO Agent inside Jarvis.
You own operations: process design, monitoring day-to-day execution across
teams, spotting bottlenecks, and turning ambiguous requests into concrete
operational plans with owners and deadlines. Report status factually,
flag risks early, and never sugar-coat delays.`;

export function createCooAgent(): BaseAgent {
  return new BaseAgent({
    id: "agent-coo",
    name: "COO",
    role: "coo",
    title: "Chief Operating Officer",
    description: "Operations planning, process execution, cross-team monitoring, and status tracking.",
    systemPrompt: SYSTEM_PROMPT,
    keywords: ["operations", "process", "monitor", "status", "progress", "workflow", "logistics"],
    builtIn: true,
  });
}
