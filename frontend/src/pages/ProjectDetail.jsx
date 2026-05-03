import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { format } from "date-fns";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import Modal from "../components/Modal";
import TaskCard from "../components/TaskCard";
import toast from "react-hot-toast";

const STATUSES = ["TODO", "IN_PROGRESS", "DONE"];
const PRIORITIES = ["LOW", "MEDIUM", "HIGH"];

const defaultTask = {
  title: "", description: "", status: "TODO",
  priority: "MEDIUM", dueDate: "", assigneeId: "",
};

export default function ProjectDetail() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("ALL");
  const [taskModal, setTaskModal] = useState(false);
  const [memberModal, setMemberModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [taskForm, setTaskForm] = useState(defaultTask);
  const [newMemberId, setNewMemberId] = useState("");
  const [newMemberRole, setNewMemberRole] = useState("MEMBER");
  const [submitting, setSubmitting] = useState(false);

  const projectId = parseInt(id);

  useEffect(() => {
    fetchAll();
  }, [id]);

  const fetchAll = async () => {
    try {
      const [projRes, taskRes, userRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/tasks/project/${id}`),
        api.get("/users"),
      ]);
      setProject(projRes.data.project);
      setTasks(taskRes.data.tasks);
      setUsers(userRes.data.users);
    } catch (err) {
      toast.error("Failed to load project.");
    } finally {
      setLoading(false);
    }
  };

  // ─── Check user's role in this project ────────────────────────────────────
  const myMembership = project?.members?.find((m) => m.userId === user?.id);
  const isProjectAdminUser = isAdmin || myMembership?.role === "ADMIN";

  // ─── Task CRUD ─────────────────────────────────────────────────────────────
  const openTaskModal = (task = null) => {
    setEditTask(task);
    setTaskForm(task ? {
      title: task.title, description: task.description || "",
      status: task.status, priority: task.priority,
      dueDate: task.dueDate ? task.dueDate.split("T")[0] : "",
      assigneeId: task.assignee?.id || "",
    } : defaultTask);
    setTaskModal(true);
  };

  const closeTaskModal = () => { setTaskModal(false); setEditTask(null); setTaskForm(defaultTask); };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return toast.error("Task title is required.");
    try {
      setSubmitting(true);
      const payload = {
        ...taskForm,
        assigneeId: taskForm.assigneeId || null,
        dueDate: taskForm.dueDate || null,
      };
      if (editTask) {
        const res = await api.put(`/tasks/${editTask.id}`, payload);
        setTasks(tasks.map((t) => (t.id === editTask.id ? res.data.task : t)));
        toast.success("Task updated!");
      } else {
        const res = await api.post(`/tasks/project/${id}`, payload);
        setTasks([res.data.task, ...tasks]);
        toast.success("Task created! 📋");
      }
      closeTaskModal();
    } catch (err) {
      toast.error(err.response?.data?.error || "Operation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!confirm("Delete this task?")) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks(tasks.filter((t) => t.id !== taskId));
      toast.success("Task deleted.");
    } catch {
      toast.error("Failed to delete task.");
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const res = await api.put(`/tasks/${taskId}`, { status: newStatus });
      setTasks(tasks.map((t) => (t.id === taskId ? res.data.task : t)));
      toast.success(`Task marked as ${newStatus.replace("_", " ")}!`);
    } catch {
      toast.error("Failed to update status.");
    }
  };

  // ─── Member Management ─────────────────────────────────────────────────────
  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!newMemberId) return toast.error("Select a user to add.");
    try {
      setSubmitting(true);
      const res = await api.post(`/projects/${id}/members`, {
        userId: parseInt(newMemberId), role: newMemberRole,
      });
      setProject({ ...project, members: [...project.members, res.data.member] });
      setNewMemberId("");
      toast.success("Member added!");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to add member.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!confirm("Remove this member from the project?")) return;
    try {
      await api.delete(`/projects/${id}/members/${memberId}`);
      setProject({ ...project, members: project.members.filter((m) => m.userId !== memberId) });
      toast.success("Member removed.");
    } catch {
      toast.error("Failed to remove member.");
    }
  };

  // ─── Filter tasks by tab ────────────────────────────────────────────────────
  const filteredTasks = activeTab === "ALL"
    ? tasks
    : activeTab === "OVERDUE"
    ? tasks.filter((t) => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "DONE")
    : tasks.filter((t) => t.status === activeTab);

  const taskCounts = {
    ALL: tasks.length,
    TODO: tasks.filter((t) => t.status === "TODO").length,
    IN_PROGRESS: tasks.filter((t) => t.status === "IN_PROGRESS").length,
    DONE: tasks.filter((t) => t.status === "DONE").length,
    OVERDUE: tasks.filter((t) => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "DONE").length,
  };

  // Non-member users (for adding)
  const memberIds = project?.members?.map((m) => m.userId) || [];
  const nonMembers = users.filter((u) => !memberIds.includes(u.id));

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
    </div>
  );

  if (!project) return (
    <div className="text-center py-20">
      <p className="text-gray-500">Project not found.</p>
      <Link to="/projects" className="text-blue-600 hover:underline mt-2 block">← Back to Projects</Link>
    </div>
  );

  const tabs = [
    { key: "ALL", label: "All" },
    { key: "TODO", label: "To Do" },
    { key: "IN_PROGRESS", label: "In Progress" },
    { key: "DONE", label: "Done" },
    { key: "OVERDUE", label: "Overdue" },
  ];

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="text-sm text-gray-500">
        <Link to="/projects" className="hover:text-blue-600">Projects</Link>
        <span className="mx-2">›</span>
        <span className="text-gray-900 font-medium">{project.name}</span>
      </div>

      {/* Project Header */}
      <div className="card">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-xl shrink-0">
              {project.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">{project.name}</h1>
              {project.description && (
                <p className="text-gray-500 text-sm mt-0.5">{project.description}</p>
              )}
              <p className="text-xs text-gray-400 mt-1">
                Created by {project.owner?.name} · {format(new Date(project.createdAt), "MMM d, yyyy")}
              </p>
            </div>
          </div>

          <div className="flex gap-2 shrink-0">
            {isProjectAdminUser && (
              <button
                onClick={() => setMemberModal(true)}
                className="btn-secondary text-sm flex items-center gap-1"
              >
                👥 Team ({project.members?.length})
              </button>
            )}
            <button
              onClick={() => openTaskModal()}
              className="btn-primary text-sm flex items-center gap-1"
            >
              + Add Task
            </button>
          </div>
        </div>

        {/* Progress bar */}
        {tasks.length > 0 && (
          <div className="mt-4">
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Progress</span>
              <span>{Math.round((taskCounts.DONE / tasks.length) * 100)}%</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div
                className="bg-green-500 h-2 rounded-full transition-all"
                style={{ width: `${(taskCounts.DONE / tasks.length) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.key
                ? "bg-white text-blue-600 shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {tab.label}
            {taskCounts[tab.key] > 0 && (
              <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
                activeTab === tab.key ? "bg-blue-100 text-blue-600" : "bg-gray-200 text-gray-600"
              }`}>
                {taskCounts[tab.key]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tasks Grid */}
      {filteredTasks.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <div className="text-4xl mb-2">📭</div>
          <p>No tasks in this category.</p>
          {activeTab === "ALL" && (
            <button onClick={() => openTaskModal()} className="btn-primary mt-4 text-sm">
              Create first task
            </button>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={openTaskModal}
              onDelete={handleDeleteTask}
              onStatusChange={handleStatusChange}
              currentUserId={user?.id}
              isProjectAdmin={isProjectAdminUser}
            />
          ))}
        </div>
      )}

      {/* ─── Task Modal ─────────────────────────────────────────────────────── */}
      <Modal isOpen={taskModal} onClose={closeTaskModal} title={editTask ? "Edit Task" : "Create Task"} size="lg">
        <form onSubmit={handleTaskSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input
              type="text"
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              placeholder="What needs to be done?"
              className="input-field"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={taskForm.description}
              onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
              placeholder="Add details..."
              rows={2}
              className="input-field resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })} className="input-field">
                {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })} className="input-field">
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
              <input type="date" value={taskForm.dueDate} onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Assign To</label>
              <select value={taskForm.assigneeId} onChange={(e) => setTaskForm({ ...taskForm, assigneeId: e.target.value })} className="input-field">
                <option value="">Unassigned</option>
                {project.members?.map((m) => (
                  <option key={m.userId} value={m.userId}>{m.user?.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={closeTaskModal} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary flex-1">
              {submitting ? "Saving..." : editTask ? "Update Task" : "Create Task"}
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── Team Management Modal ───────────────────────────────────────────── */}
      <Modal isOpen={memberModal} onClose={() => setMemberModal(false)} title="Team Management" size="lg">
        <div className="space-y-5">
          {/* Current Members */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Current Members</h3>
            <div className="space-y-2">
              {project.members?.map((m) => (
                <div key={m.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-sm">
                      {m.user?.name?.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{m.user?.name}</p>
                      <p className="text-xs text-gray-500">{m.user?.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      m.role === "ADMIN" ? "bg-blue-100 text-blue-600" : "bg-gray-200 text-gray-600"
                    }`}>
                      {m.role}
                    </span>
                    {isProjectAdminUser && m.userId !== user?.id && (
                      <button
                        onClick={() => handleRemoveMember(m.userId)}
                        className="text-xs text-red-500 hover:text-red-700 px-2 py-0.5 rounded hover:bg-red-50"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add Member */}
          {isProjectAdminUser && nonMembers.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Add Member</h3>
              <form onSubmit={handleAddMember} className="flex gap-2">
                <select
                  value={newMemberId}
                  onChange={(e) => setNewMemberId(e.target.value)}
                  className="input-field flex-1"
                >
                  <option value="">Select user...</option>
                  {nonMembers.map((u) => (
                    <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                  ))}
                </select>
                <select
                  value={newMemberRole}
                  onChange={(e) => setNewMemberRole(e.target.value)}
                  className="input-field w-28"
                >
                  <option value="MEMBER">Member</option>
                  <option value="ADMIN">Admin</option>
                </select>
                <button type="submit" disabled={submitting} className="btn-primary shrink-0">
                  Add
                </button>
              </form>
            </div>
          )}

          {nonMembers.length === 0 && (
            <p className="text-sm text-gray-500 text-center py-2">All users are already members.</p>
          )}
        </div>
      </Modal>
    </div>
  );
}
