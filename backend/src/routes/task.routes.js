const router = require("express").Router();
const {
  getTasksByProject,
  getTask,
  createTask,
  updateTask,
  deleteTask,
} = require("../controllers/task.controller");
const { authenticate, isProjectMember } = require("../middleware/auth.middleware");

router.use(authenticate);

// Project-specific task routes
router.get("/project/:projectId", isProjectMember, getTasksByProject);
router.post("/project/:projectId", isProjectMember, createTask);

// Individual task routes
router.get("/:id", getTask);
router.put("/:id", updateTask);
router.delete("/:id", deleteTask);

module.exports = router;
