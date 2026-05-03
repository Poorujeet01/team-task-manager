const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const getDashboard = async (req, res) => {
  try {
    const userId = req.user.id;
    const isAdmin = req.user.role === "ADMIN";
    const now = new Date();

    // ─── Projects Count ────────────────────────────────────────────────────
    let projectsCount, myProjects;
    if (isAdmin) {
      projectsCount = await prisma.project.count();
      myProjects = await prisma.project.findMany({
        include: {
          owner: { select: { id: true, name: true } },
          _count: { select: { tasks: true, members: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      });
    } else {
      projectsCount = await prisma.project.count({
        where: { OR: [{ ownerId: userId }, { members: { some: { userId } } }] },
      });
      myProjects = await prisma.project.findMany({
        where: { OR: [{ ownerId: userId }, { members: { some: { userId } } }] },
        include: {
          owner: { select: { id: true, name: true } },
          _count: { select: { tasks: true, members: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      });
    }

    // ─── Tasks assigned to me ──────────────────────────────────────────────
    const myTasksQuery = isAdmin
      ? {}
      : { OR: [{ assigneeId: userId }, { creatorId: userId }] };

    const [totalTasks, todoTasks, inProgressTasks, doneTasks] = await Promise.all([
      prisma.task.count({ where: myTasksQuery }),
      prisma.task.count({ where: { ...myTasksQuery, status: "TODO" } }),
      prisma.task.count({ where: { ...myTasksQuery, status: "IN_PROGRESS" } }),
      prisma.task.count({ where: { ...myTasksQuery, status: "DONE" } }),
    ]);

    // ─── Overdue Tasks ─────────────────────────────────────────────────────
    const overdueTasks = await prisma.task.findMany({
      where: {
        ...myTasksQuery,
        dueDate: { lt: now },
        status: { notIn: ["DONE"] },
      },
      include: {
        assignee: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { dueDate: "asc" },
      take: 10,
    });

    // ─── Recent Tasks ──────────────────────────────────────────────────────
    const recentTasks = await prisma.task.findMany({
      where: myTasksQuery,
      include: {
        assignee: { select: { id: true, name: true } },
        project: { select: { id: true, name: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 8,
    });

    // ─── Users count (admin only) ──────────────────────────────────────────
    const usersCount = isAdmin ? await prisma.user.count() : null;

    res.json({
      stats: {
        projects: projectsCount,
        totalTasks,
        todoTasks,
        inProgressTasks,
        doneTasks,
        overdueTasks: overdueTasks.length,
        ...(isAdmin && { users: usersCount }),
      },
      overdueTasks,
      recentTasks,
      myProjects,
    });
  } catch (error) {
    console.error("getDashboard error:", error);
    res.status(500).json({ error: "Failed to fetch dashboard data." });
  }
};

module.exports = { getDashboard };
