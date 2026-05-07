const express = require("express");
const { createTask, listTasks, updateTaskStatus } = require("../controllers/taskController");
const { auth } = require("../middleware/auth");

const router = express.Router();

router.use(auth);
router.post("/", createTask);
router.get("/", listTasks);
router.patch("/:taskId/status", updateTaskStatus);

module.exports = router;
