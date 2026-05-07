let token = localStorage.getItem("token") || "";
const page = document.body.dataset.page;

const api = async (path, options = {}) => {
  const res = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
};

const requireAuth = async () => {
  if (!token) {
    window.location.href = "/login.html";
    return null;
  }
  try {
    const { user } = await api("/api/auth/me");
    return user;
  } catch (_error) {
    localStorage.removeItem("token");
    token = "";
    window.location.href = "/login.html";
    return null;
  }
};

const renderNav = (user) => {
  const nav = document.getElementById("app-nav");
  if (!nav) return;
  nav.className = "card top-nav";
  nav.innerHTML = `
    <div>
      <strong>ProjectFlow</strong>
      <div class="muted">${user.name} (${user.role})</div>
    </div>
    <nav class="nav-links">
      <a class="btn ghost" href="/dashboard.html">Dashboard</a>
      <a class="btn ghost" href="/projects.html">Projects</a>
      <a class="btn ghost" href="/tasks.html">Tasks</a>
      <a class="btn ghost" href="/team.html">Team</a>
      <button class="btn ghost" id="logout-btn">Logout</button>
    </nav>
  `;
  document.getElementById("logout-btn").addEventListener("click", () => {
    localStorage.removeItem("token");
    window.location.href = "/login.html";
  });
};

const statusPill = (status) => {
  if (status === "DONE") return '<span class="pill done">DONE</span>';
  if (status === "IN_PROGRESS") return '<span class="pill progress">IN PROGRESS</span>';
  return '<span class="pill todo">TODO</span>';
};

const setMessage = (message, isError = false) => {
  const el = document.getElementById("page-message") || document.getElementById("auth-message");
  if (!el) return;
  el.className = isError ? "muted error" : "muted";
  el.textContent = message;
};

const renderProjects = (projects) => {
  const container = document.getElementById("project-list");
  if (!container) return;
  if (!projects.length) {
    container.innerHTML = "<p class='muted'>No projects yet.</p>";
    return;
  }

  container.innerHTML = projects
    .map(
      (p) => `
        <article class="card">
          <h3>${p.name} <span class="muted">#${p.id}</span></h3>
          <p class="muted">${p.description || "No description"}</p>
          <p><strong>Members:</strong> ${p.members.length} | <strong>Tasks:</strong> ${p.tasks.length}</p>
        </article>
      `
    )
    .join("");
};

const renderTasks = (tasks, containerId) => {
  const container = document.getElementById(containerId);
  if (!container) return;
  if (!tasks.length) {
    container.innerHTML = "<p class='muted'>No tasks found.</p>";
    return;
  }

  container.innerHTML = `
    <table class="data-table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Title</th>
          <th>Project</th>
          <th>Assignee</th>
          <th>Status</th>
          <th>Due</th>
        </tr>
      </thead>
      <tbody>
        ${tasks
          .map(
            (t) => `
          <tr>
            <td>#${t.id}</td>
            <td>${t.title}</td>
            <td>${t.project?.name || "-"}</td>
            <td>${t.assignee?.name || "-"}</td>
            <td>${statusPill(t.status)}</td>
            <td>${t.dueDate ? new Date(t.dueDate).toLocaleString() : "-"}</td>
          </tr>
        `
          )
          .join("")}
      </tbody>
    </table>
  `;
};

const initSignup = () => {
  const form = document.getElementById("signup-form");
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(form));
    try {
      const data = await api("/api/auth/signup", { method: "POST", body: JSON.stringify(body) });
      localStorage.setItem("token", data.token);
      window.location.href = "/dashboard.html";
    } catch (error) {
      setMessage(error.message, true);
    }
  });
};

const initLogin = () => {
  const form = document.getElementById("login-form");
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(form));
    try {
      const data = await api("/api/auth/login", { method: "POST", body: JSON.stringify(body) });
      localStorage.setItem("token", data.token);
      window.location.href = "/dashboard.html";
    } catch (error) {
      setMessage(error.message, true);
    }
  });
};

const initDashboard = async () => {
  const user = await requireAuth();
  if (!user) return;
  renderNav(user);

  const load = async () => {
    const { summary, tasks } = await api("/api/dashboard");
    const stats = document.getElementById("stats-grid");
    stats.innerHTML = `
      <article class="card"><h3>${summary.total}</h3><p class="muted">Total Tasks</p></article>
      <article class="card"><h3>${summary.todo}</h3><p class="muted">TODO</p></article>
      <article class="card"><h3>${summary.inProgress}</h3><p class="muted">In Progress</p></article>
      <article class="card"><h3>${summary.done}</h3><p class="muted">Done</p></article>
      <article class="card"><h3>${summary.overdue}</h3><p class="muted">Overdue</p></article>
      <article class="card"><h3>${summary.assignedToMe}</h3><p class="muted">Assigned To Me</p></article>
    `;
    renderTasks(tasks, "dashboard-tasks");
  };

  document.getElementById("refresh-dashboard")?.addEventListener("click", load);
  await load();
};

const initProjects = async () => {
  const user = await requireAuth();
  if (!user) return;
  renderNav(user);

  const projectForm = document.getElementById("project-form");
  const memberForm = document.getElementById("member-form");

  const loadProjects = async () => {
    const projects = await api("/api/projects");
    renderProjects(projects);
  };

  projectForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await api("/api/projects", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(new FormData(projectForm))),
      });
      setMessage("Project created.");
      await loadProjects();
    } catch (error) {
      setMessage(error.message, true);
    }
  });

  memberForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const formData = Object.fromEntries(new FormData(memberForm));
    const projectId = Number(formData.projectId);
    try {
      await api(`/api/projects/${projectId}/members`, {
        method: "POST",
        body: JSON.stringify({ email: formData.email, role: formData.role }),
      });
      setMessage("Member added.");
      await loadProjects();
    } catch (error) {
      setMessage(error.message, true);
    }
  });

  document.getElementById("refresh-projects")?.addEventListener("click", loadProjects);
  await loadProjects();
};

const initTasks = async () => {
  const user = await requireAuth();
  if (!user) return;
  renderNav(user);

  const taskForm = document.getElementById("task-form");
  const statusForm = document.getElementById("status-form");

  const loadTasks = async () => {
    const tasks = await api("/api/tasks");
    renderTasks(tasks, "task-list");
  };

  taskForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(taskForm));
    body.projectId = Number(body.projectId);
    if (body.assigneeId) body.assigneeId = Number(body.assigneeId);
    else delete body.assigneeId;
    if (body.dueDate) body.dueDate = new Date(body.dueDate).toISOString();
    else delete body.dueDate;

    try {
      await api("/api/tasks", {
        method: "POST",
        body: JSON.stringify(body),
      });
      setMessage("Task created.");
      await loadTasks();
    } catch (error) {
      setMessage(error.message, true);
    }
  });

  statusForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const formData = Object.fromEntries(new FormData(statusForm));
    try {
      await api(`/api/tasks/${Number(formData.taskId)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: formData.status }),
      });
      setMessage("Task status updated.");
      await loadTasks();
    } catch (error) {
      setMessage(error.message, true);
    }
  });

  document.getElementById("refresh-tasks")?.addEventListener("click", loadTasks);
  await loadTasks();
};

const initTeam = async () => {
  const user = await requireAuth();
  if (!user) return;
  renderNav(user);

  const loadTeam = async () => {
    const projects = await api("/api/projects");
    const container = document.getElementById("team-list");
    if (!projects.length) {
      container.innerHTML = "<p class='muted'>No projects found.</p>";
      return;
    }

    container.innerHTML = projects
      .map(
        (project) => `
      <article class="card">
        <h3>${project.name} <span class="muted">#${project.id}</span></h3>
        <table class="data-table">
          <thead>
            <tr>
              <th>Member</th>
              <th>Email</th>
              <th>Project Role</th>
              <th>System Role</th>
            </tr>
          </thead>
          <tbody>
            ${project.members
              .map(
                (member) => `
              <tr>
                <td>${member.user.name}</td>
                <td>${member.user.email}</td>
                <td>${member.role}</td>
                <td>${member.user.role}</td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </article>
    `
      )
      .join("");
  };

  document.getElementById("refresh-team")?.addEventListener("click", loadTeam);
  await loadTeam();
};

if (page === "signup") initSignup();
if (page === "login") initLogin();
if (page === "dashboard") initDashboard();
if (page === "projects") initProjects();
if (page === "tasks") initTasks();
if (page === "team") initTeam();
