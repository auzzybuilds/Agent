import assert from "node:assert/strict";
import { test } from "node:test";
import { agentsStore, reportsStore, tasksStore } from "../db/repository";
import { generateReport } from "./reportService";

test("generateReport summarizes task counts per agent", () => {
  const agentId = "test-agent-" + Date.now();
  agentsStore.upsert({
    id: agentId,
    name: "Test Agent",
    role: "custom",
    title: "Test Agent",
    description: "test",
    systemPrompt: "test",
    status: "idle",
    createdAt: new Date().toISOString(),
    builtIn: false,
  });

  const now = new Date().toISOString();
  tasksStore.upsert({
    id: "task-1-" + Date.now(),
    agentId,
    title: "Do a thing",
    input: "test",
    status: "completed",
    requiresApproval: false,
    createdAt: now,
    updatedAt: now,
  });

  const report = generateReport(new Date(Date.now() - 60_000), new Date(Date.now() + 60_000));
  const breakdown = report.agentBreakdown.find((a) => a.agentId === agentId);

  assert.ok(breakdown, "expected a breakdown entry for the test agent");
  assert.equal(breakdown?.tasksCompleted, 1);
  assert.ok(reportsStore.get(report.id), "report should be persisted");
});
