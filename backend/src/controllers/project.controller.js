const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// ─── Get All Projects (for logged-in user) ────────────────────────────────────
const getProjects = async (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === "ADMIN";

    let projects;
    if (isAdmin) {
      // Admin sees all projects
      projects = await prisma.project.findMany({
        include: {
          owner: { select: { id: true, name: true, email: true } },
          members: {
            include: { user: { select: { id: true, name: true, email: true } } },
          },
          _count: { select: { tasks: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    } else {
      // Members see only their projects
      projects = await prisma.project.findMany({
        where: {
          OR: [
            { ownerId: userId },
            { members: { some: { userId } } },
          ],
        },
        include: {
          owner: { select: { id: true, name: true, email: true } },
          members: {
            include: { user: { select: { id: true, name: true, email: true } } },
          },
          _count: { select: { tasks: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    }

    res.json({ projects });
  } catch (error) {
    console.error("getProjects error:", error);
    res.status(500).json({ error: "Failed to fetch projects." });
  }
};

// ─── Get Single Project ───────────────────────────────────────────────────────
const getProject = async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
        tasks: {
          include: {
            assignee: { select: { id: true, name: true, email: true } },
            creator: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!project) {
      return res.status(404).json({ error: "Project not found." });
    }

    res.json({ project });
  } catch (error) {
    console.error("getProject error:", error);
    res.status(500).json({ error: "Failed to fetch project." });
  }
};

// ─── Create Project ───────────────────────────────────────────────────────────
const createProject = async (req, res) => {
  try {
    const { name, description } = req.body;
    const userId = req.user.id;

    if (!name) {
      return res.status(400).json({ error: "Project name is required." });
    }

    const project = await prisma.project.create({
      data: {
        name,
        description,
        ownerId: userId,
        members: {
          create: { userId, role: "ADMIN" }, // Creator is project admin
        },
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
      },
    });

    res.status(201).json({ message: "Project created!", project });
  } catch (error) {
    console.error("createProject error:", error);
    res.status(500).json({ error: "Failed to create project." });
  }
};

// ─── Update Project ───────────────────────────────────────────────────────────
const updateProject = async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const { name, description } = req.body;

    const project = await prisma.project.update({
      where: { id: projectId },
      data: { name, description },
    });

    res.json({ message: "Project updated!", project });
  } catch (error) {
    console.error("updateProject error:", error);
    res.status(500).json({ error: "Failed to update project." });
  }
};

// ─── Delete Project ───────────────────────────────────────────────────────────
const deleteProject = async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);

    await prisma.project.delete({ where: { id: projectId } });
    res.json({ message: "Project deleted successfully." });
  } catch (error) {
    console.error("deleteProject error:", error);
    res.status(500).json({ error: "Failed to delete project." });
  }
};

// ─── Add Member to Project ────────────────────────────────────────────────────
const addMember = async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const { userId, role } = req.body;

    if (!userId) {
      return res.status(400).json({ error: "userId is required." });
    }

    // Check project exists
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return res.status(404).json({ error: "Project not found." });

    // Check user exists
    const user = await prisma.user.findUnique({ where: { id: parseInt(userId) } });
    if (!user) return res.status(404).json({ error: "User not found." });

    // Check not already a member
    const existing = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: parseInt(userId) } },
    });
    if (existing) return res.status(400).json({ error: "User is already a member." });

    const member = await prisma.projectMember.create({
      data: {
        projectId,
        userId: parseInt(userId),
        role: role || "MEMBER",
      },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    res.status(201).json({ message: "Member added!", member });
  } catch (error) {
    console.error("addMember error:", error);
    res.status(500).json({ error: "Failed to add member." });
  }
};

// ─── Remove Member from Project ───────────────────────────────────────────────
const removeMember = async (req, res) => {
  try {
    const projectId = parseInt(req.params.id);
    const userId = parseInt(req.params.userId);

    await prisma.projectMember.delete({
      where: { projectId_userId: { projectId, userId } },
    });

    res.json({ message: "Member removed successfully." });
  } catch (error) {
    console.error("removeMember error:", error);
    res.status(500).json({ error: "Failed to remove member." });
  }
};

module.exports = {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
};
