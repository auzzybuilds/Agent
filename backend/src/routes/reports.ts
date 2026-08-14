import { Router } from "express";
import { reportsStore } from "../db/repository";
import { generateReport } from "../services/reportService";

export const reportsRouter = Router();

reportsRouter.get("/", (_req, res) => {
  const reports = reportsStore.all().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ reports });
});

/** Generate a fresh progress report, defaulting to "since the start of the day". */
reportsRouter.post("/generate", (req, res) => {
  const periodStart = req.body?.periodStart ? new Date(req.body.periodStart) : startOfToday();
  const periodEnd = req.body?.periodEnd ? new Date(req.body.periodEnd) : new Date();
  const report = generateReport(periodStart, periodEnd);
  res.status(201).json({ report });
});

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
