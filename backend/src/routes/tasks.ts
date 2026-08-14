import { Router } from "express";
import { tasksStore } from "../db/repository";

export const tasksRouter = Router();

tasksRouter.get("/", (req, res) => {
  const status = req.query.status as string | undefined;
  const tasks = tasksStore
    .all()
    .filter((t) => !status || t.status === status)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ tasks });
});
