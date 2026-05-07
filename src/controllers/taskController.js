const { z } = require("zod");
const prisma = require("../config/db");
const asyncHandler = require("../utils/asyncHandler");

const createTaskSchema = z.object({
  projectId: z.number().int().positive(),
  title: z.string().min(2),
  description: z.string().optional(),
  assigneeId: z.number().int().positive().optional(),
  dueDate: z.string().datetime().optional(),
});

const updateStatusSchema = z.object({
  status: z.enum(["TODO", "IN_PROGRESS", "DONE"]),
});

const createTask = asyncHandler(async (req, res) => {
  const parsed = createTaskSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Validation failed", errors: parsed.error.issues });

  const projectMembership = await prisma.projectMember.findFirst({
    where: { projectId: parsed.data.projectId, userId: req.user.id },
  });
  if (!projectMembership) return res.status(403).json({ message: "You are not in this project" });

  if (parsed.data.assigneeId) {
    const assigneeMembership = await prisma.projectMember.findFirst({
      where: { projectId: parsed.data.projectId, userId: parsed.data.assigneeId },
    });
    if (!assigneeMembership) return res.status(400).json({ message: "Assignee must be in the project" });
  }

  const task = await prisma.task.create({
    data: {
      projectId: parsed.data.projectId,
      title: parsed.data.title,
      description: parsed.data.description,
      assigneeId: parsed.data.assigneeId,
      dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : undefined,
      creatorId: req.user.id,
    },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      creator: { select: { id: true, name: true, email: true } },
      project: { select: { id: true, name: true } },
    },
  });
  return res.status(201).json(task);
});

const listTasks = asyncHandler(async (req, res) => {
  const projectId = req.query.projectId ? Number(req.query.projectId) : undefined;
  const where = {
    project: { members: { some: { userId: req.user.id } } },
    ...(projectId ? { projectId } : {}),
  };
  const tasks = await prisma.task.findMany({
    where,
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      creator: { select: { id: true, name: true, email: true } },
      project: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return res.json(tasks);
});

const updateTaskStatus = asyncHandler(async (req, res) => {
  const taskId = Number(req.params.taskId);
  const parsed = updateStatusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Validation failed", errors: parsed.error.issues });

  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return res.status(404).json({ message: "Task not found" });

  const membership = await prisma.projectMember.findFirst({
    where: { projectId: task.projectId, userId: req.user.id },
  });
  if (!membership) return res.status(403).json({ message: "You are not in this project" });
  if (!(req.user.role === "ADMIN" || task.assigneeId === req.user.id || task.creatorId === req.user.id)) {
    return res.status(403).json({ message: "Only admin, creator, or assignee can update status" });
  }

  const updated = await prisma.task.update({
    where: { id: taskId },
    data: { status: parsed.data.status },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      creator: { select: { id: true, name: true, email: true } },
      project: { select: { id: true, name: true } },
    },
  });

  return res.json(updated);
});

module.exports = { createTask, listTasks, updateTaskStatus };
