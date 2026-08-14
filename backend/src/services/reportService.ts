import { nanoid } from "nanoid";
import { agentsStore, reportsStore, tasksStore } from "../db/repository";
import { ReportRecord } from "../types";

/**
 * Builds a progress report summarizing every agent's task activity within a
 * time window. This powers the "give me a full progress report" ask.
 */
export function generateReport(periodStart: Date, periodEnd: Date): ReportRecord {
  const tasks = tasksStore
    .all()
    .filter((t) => new Date(t.createdAt) >= periodStart && new Date(t.createdAt) <= periodEnd);

  const agents = agentsStore.all();
  const agentBreakdown = agents.map((agent) => {
    const agentTasks = tasks.filter((t) => t.agentId === agent.id);
    return {
      agentId: agent.id,
      agentName: agent.name,
      tasksCompleted: agentTasks.filter((t) => t.status === "completed").length,
      tasksPending: agentTasks.filter((t) => t.status === "pending" || t.status === "in_progress" || t.status === "needs_approval").length,
      tasksFailed: agentTasks.filter((t) => t.status === "failed").length,
    };
  });

  const totalCompleted = agentBreakdown.reduce((sum, a) => sum + a.tasksCompleted, 0);
  const totalPending = agentBreakdown.reduce((sum, a) => sum + a.tasksPending, 0);
  const totalFailed = agentBreakdown.reduce((sum, a) => sum + a.tasksFailed, 0);

  const activeAgents = agentBreakdown.filter((a) => a.tasksCompleted + a.tasksPending + a.tasksFailed > 0);
  const summary =
    tasks.length === 0
      ? "No agent activity in this period yet. Chat with Jarvis to kick off tasks."
      : `${totalCompleted} task(s) completed, ${totalPending} in progress/pending, ${totalFailed} failed, ` +
        `across ${activeAgents.length} active agent(s).`;

  const report: ReportRecord = {
    id: nanoid(10),
    periodStart: periodStart.toISOString(),
    periodEnd: periodEnd.toISOString(),
    summary,
    agentBreakdown,
    createdAt: new Date().toISOString(),
  };

  reportsStore.upsert(report);
  return report;
}
