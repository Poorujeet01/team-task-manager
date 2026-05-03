const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// ─── Verify JWT Token ─────────────────────────────────────────────────────────
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Access denied. No token provided." });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, name: true, email: true, role: true },
    });

    if (!user) {
      return res.status(401).json({ error: "Invalid token. User not found." });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ error: "Invalid or expired token." });
  }
};

// ─── Only Global ADMIN ────────────────────────────────────────────────────────
const isAdmin = (req, res, next) => {
  if (req.user.role !== "ADMIN") {
    return res.status(403).json({ error: "Access denied. Admins only." });
  }
  next();
};

// ─── Check if user is Project ADMIN or Global ADMIN ──────────────────────────
const isProjectAdmin = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.projectId || req.params.id);
    const userId = req.user.id;

    // Global admin can do anything
    if (req.user.role === "ADMIN") return next();

    // Check if user is project admin
    const membership = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });

    if (!membership || membership.role !== "ADMIN") {
      return res.status(403).json({ error: "Project admin access required." });
    }

    next();
  } catch (error) {
    return res.status(500).json({ error: "Server error checking permissions." });
  }
};

// ─── Check if user is Project Member ─────────────────────────────────────────
const isProjectMember = async (req, res, next) => {
  try {
    const projectId = parseInt(req.params.projectId || req.params.id);
    const userId = req.user.id;

    // Global admin can access all projects
    if (req.user.role === "ADMIN") return next();

    const membership = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });

    if (!membership) {
      return res.status(403).json({ error: "You are not a member of this project." });
    }

    req.membership = membership;
    next();
  } catch (error) {
    return res.status(500).json({ error: "Server error checking membership." });
  }
};

module.exports = { authenticate, isAdmin, isProjectAdmin, isProjectMember };
