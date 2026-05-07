const express = require("express");
const { createProject, listProjects, addMember } = require("../controllers/projectController");
const { auth } = require("../middleware/auth");

const router = express.Router();

router.use(auth);
router.post("/", createProject);
router.get("/", listProjects);
router.post("/:projectId/members", addMember);

module.exports = router;
