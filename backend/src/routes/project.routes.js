const router = require("express").Router();
const {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
} = require("../controllers/project.controller");
const {
  authenticate,
  isProjectAdmin,
  isProjectMember,
} = require("../middleware/auth.middleware");

// All routes require authentication
router.use(authenticate);

router.get("/", getProjects);
router.post("/", createProject);

router.get("/:id", isProjectMember, getProject);
router.put("/:id", isProjectAdmin, updateProject);
router.delete("/:id", isProjectAdmin, deleteProject);

// Member management
router.post("/:id/members", isProjectAdmin, addMember);
router.delete("/:id/members/:userId", isProjectAdmin, removeMember);

module.exports = router;
