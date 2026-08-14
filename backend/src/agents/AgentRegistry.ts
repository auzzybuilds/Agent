import { agentsStore } from "../db/repository";
import { AgentRole } from "../types";
import { BaseAgent, AgentDefinition } from "./BaseAgent";
import { createBuiltInAgents } from "./roles";

/**
 * Central registry of every live agent instance (built-in role agents plus any
 * custom agents spun up at runtime, e.g. "Head of Partnerships").
 */
class AgentRegistry {
  private agents = new Map<string, BaseAgent>();

  constructor() {
    for (const agent of createBuiltInAgents()) {
      this.register(agent);
    }
  }

  private register(agent: BaseAgent): void {
    this.agents.set(agent.record.id, agent);
    agentsStore.upsert(agent.record);
  }

  list(): BaseAgent[] {
    return Array.from(this.agents.values());
  }

  get(id: string): BaseAgent | undefined {
    return this.agents.get(id);
  }

  getByRole(role: AgentRole): BaseAgent | undefined {
    return this.list().find((a) => a.record.role === role);
  }

  /** Spawn a brand new agent for a role that doesn't exist yet, e.g. "PR Manager". */
  spawn(def: Omit<AgentDefinition, "builtIn">): BaseAgent {
    const agent = new BaseAgent({ ...def, role: def.role ?? "custom", builtIn: false });
    this.register(agent);
    return agent;
  }

  /** Simple keyword-based router used when no LLM key is configured (mock mode) or as a fast path. */
  routeByKeywords(text: string): BaseAgent | undefined {
    const lower = text.toLowerCase();
    let best: { agent: BaseAgent; score: number } | undefined;
    for (const agent of this.list()) {
      const score = agent.keywords.filter((k) => lower.includes(k)).length;
      if (score > 0 && (!best || score > best.score)) {
        best = { agent, score };
      }
    }
    return best?.agent;
  }
}

export const agentRegistry = new AgentRegistry();
