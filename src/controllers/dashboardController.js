const prisma = require("../config/db");
const asyncHandler = require("../utils/asyncHandler");

const getDashboard = asyncHandler(async (req, res) => {
  const tasks = await prisma.task.findMany({
    where: { project: { members: { some: { userId: req.user.id } } } },
    include: { project: { select: { id: true, name: true } } },
  });

  const now = new Date();
  const summary = {
    total: tasks.length,
    todo: tasks.filter((t) => t.status === "TODO").length,
    inProgress: tasks.filter((t) => t.status === "IN_PROGRESS").length,
    done: tasks.filter((t) => t.status === "DONE").length,
    overdue: tasks.filter((t) => t.dueDate && t.dueDate < now && t.status !== "DONE").length,
    assignedToMe: tasks.filter((t) => t.assigneeId === req.user.id).length,
  };

  return res.json({ summary, tasks });
});

module.exports = { getDashboard };
