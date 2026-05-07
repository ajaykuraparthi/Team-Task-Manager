const { z } = require("zod");
const prisma = require("../config/db");
const asyncHandler = require("../utils/asyncHandler");

const createProjectSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
});

const addMemberSchema = z.object({
  email: z.string().email(),
  role: z.enum(["OWNER", "MEMBER"]).optional(),
});

const createProject = asyncHandler(async (req, res) => {
  const parsed = createProjectSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Validation failed", errors: parsed.error.issues });

  const project = await prisma.project.create({
    data: {
      name: parsed.data.name,
      description: parsed.data.description,
      members: {
        create: { userId: req.user.id, role: "OWNER" },
      },
    },
  });

  return res.status(201).json(project);
});

const listProjects = asyncHandler(async (req, res) => {
  const projects = await prisma.project.findMany({
    where: { members: { some: { userId: req.user.id } } },
    include: {
      members: { include: { user: { select: { id: true, name: true, email: true, role: true } } } },
      tasks: true,
    },
    orderBy: { createdAt: "desc" },
  });
  return res.json(projects);
});

const addMember = asyncHandler(async (req, res) => {
  const projectId = Number(req.params.projectId);
  const parsed = addMemberSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Validation failed", errors: parsed.error.issues });

  const membership = await prisma.projectMember.findFirst({
    where: { projectId, userId: req.user.id },
  });
  if (!membership) return res.status(403).json({ message: "You are not in this project" });
  if (!(req.user.role === "ADMIN" || membership.role === "OWNER")) {
    return res.status(403).json({ message: "Only project owners or admins can add members" });
  }

  const member = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!member) return res.status(404).json({ message: "User not found" });

  const exists = await prisma.projectMember.findFirst({
    where: { projectId, userId: member.id },
  });
  if (exists) return res.status(409).json({ message: "User is already in this project" });

  const newMember = await prisma.projectMember.create({
    data: { projectId, userId: member.id, role: parsed.data.role || "MEMBER" },
    include: { user: { select: { id: true, name: true, email: true, role: true } } },
  });

  return res.status(201).json(newMember);
});

module.exports = { createProject, listProjects, addMember };
