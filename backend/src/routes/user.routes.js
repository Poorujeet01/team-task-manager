const router = require("express").Router();
const { PrismaClient } = require("@prisma/client");
const { authenticate } = require("../middleware/auth.middleware");
const prisma = new PrismaClient();

router.use(authenticate);

// Get all users (for assigning tasks / adding members)
router.get("/", async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, createdAt: true },
      orderBy: { name: "asc" },
    });
    res.json({ users });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch users." });
  }
});

// Get project members
router.get("/project/:projectId", async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId);
    const members = await prisma.projectMember.findMany({
      where: { projectId },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
    res.json({ members });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch project members." });
  }
});

module.exports = router;
