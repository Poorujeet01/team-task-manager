const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// ─── Get Tasks for a Project ──────────────────────────────────────────────────
const getTasksByProject = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId);
    const { status, priority, assigneeId } = req.query;

    const where = { projectId };
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (assigneeId) where.assigneeId = parseInt(assigneeId);

    const tasks = await prisma.task.findMany({
      where,
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    // Auto-mark overdue tasks
    const now = new Date();
    const updatedTasks = tasks.map((task) => {
      if (
        task.dueDate &&
        new Date(task.dueDate) < now &&
        task.status !== "DONE"
      ) {
        return { ...task, status: "OVERDUE" };
      }
      return task;
    });

    res.json({ tasks: updatedTasks });
  } catch (error) {
    console.error("getTasksByProject error:", error);
    res.status(500).json({ error: "Failed to fetch tasks." });
  }
};

// ─── Get Single Task ──────────────────────────────────────────────────────────
const getTask = async (req, res) => {
  try {
    const task = await prisma.task.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
    });

    if (!task) return res.status(404).json({ error: "Task not found." });
    res.json({ task });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch task." });
  }
};

// ─── Create Task ──────────────────────────────────────────────────────────────
const createTask = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId);
    const { title, description, status, priority, dueDate, assigneeId } = req.body;
    const creatorId = req.user.id;

    if (!title) {
      return res.status(400).json({ error: "Task title is required." });
    }

    // Verify project exists
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return res.status(404).json({ error: "Project not found." });

    // If assigneeId given, verify they're a project member
    if (assigneeId) {
      const isMember = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId, userId: parseInt(assigneeId) } },
      });
      if (!isMember) {
        return res.status(400).json({ error: "Assignee must be a project member." });
      }
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        status: status || "TODO",
        priority: priority || "MEDIUM",
        dueDate: dueDate ? new Date(dueDate) : null,
        projectId,
        assigneeId: assigneeId ? parseInt(assigneeId) : null,
        creatorId,
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
      },
    });

    res.status(201).json({ message: "Task created!", task });
  } catch (error) {
    console.error("createTask error:", error);
    res.status(500).json({ error: "Failed to create task." });
  }
};

// ─── Update Task ──────────────────────────────────────────────────────────────
const updateTask = async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    const { title, description, status, priority, dueDate, assigneeId } = req.body;

    const existingTask = await prisma.task.findUnique({ where: { id: taskId } });
    if (!existingTask) return res.status(404).json({ error: "Task not found." });

    // Check permission: creator, assignee, project admin, or global admin can update
    const userId = req.user.id;
    const isGlobalAdmin = req.user.role === "ADMIN";
    const isCreator = existingTask.creatorId === userId;
    const isAssignee = existingTask.assigneeId === userId;

    if (!isGlobalAdmin && !isCreator && !isAssignee) {
      const membership = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: { projectId: existingTask.projectId, userId },
        },
      });
      if (!membership || membership.role !== "ADMIN") {
        return res.status(403).json({ error: "You don't have permission to update this task." });
      }
    }

    const task = await prisma.task.update({
      where: { id: taskId },
      data: {
        ...(title && { title }),
        ...(description !== undefined && { description }),
        ...(status && { status }),
        ...(priority && { priority }),
        ...(dueDate !== undefined && { dueDate: dueDate ? new Date(dueDate) : null }),
        ...(assigneeId !== undefined && { assigneeId: assigneeId ? parseInt(assigneeId) : null }),
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        creator: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
    });

    res.json({ message: "Task updated!", task });
  } catch (error) {
    console.error("updateTask error:", error);
    res.status(500).json({ error: "Failed to update task." });
  }
};

// ─── Delete Task ──────────────────────────────────────────────────────────────
const deleteTask = async (req, res) => {
  try {
    const taskId = parseInt(req.params.id);
    const userId = req.user.id;
    const isGlobalAdmin = req.user.role === "ADMIN";

    const task = await prisma.task.findUnique({ where: { id: taskId } });
    if (!task) return res.status(404).json({ error: "Task not found." });

    if (!isGlobalAdmin && task.creatorId !== userId) {
      const membership = await prisma.projectMember.findUnique({
        where: { projectId_userId: { projectId: task.projectId, userId } },
      });
      if (!membership || membership.role !== "ADMIN") {
        return res.status(403).json({ error: "You don't have permission to delete this task." });
      }
    }

    await prisma.task.delete({ where: { id: taskId } });
    res.json({ message: "Task deleted successfully." });
  } catch (error) {
    console.error("deleteTask error:", error);
    res.status(500).json({ error: "Failed to delete task." });
  }
};

module.exports = { getTasksByProject, getTask, createTask, updateTask, deleteTask };
