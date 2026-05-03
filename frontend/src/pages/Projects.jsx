import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import Modal from "../components/Modal";
import toast from "react-hot-toast";

export default function Projects() {
  const { isAdmin } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await api.get("/projects");
      setProjects(res.data.projects);
    } catch {
      toast.error("Failed to load projects.");
    } finally {
      setLoading(false);
    }
  };

  const openModal = (project = null) => {
    setEditingProject(project);
    setForm({ name: project?.name || "", description: project?.description || "" });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProject(null);
    setForm({ name: "", description: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("Project name is required.");
    try {
      setSubmitting(true);
      if (editingProject) {
        const res = await api.put(`/projects/${editingProject.id}`, form);
        setProjects(projects.map((p) => (p.id === editingProject.id ? res.data.project : p)));
        toast.success("Project updated!");
      } else {
        const res = await api.post("/projects", form);
        setProjects([res.data.project, ...projects]);
        toast.success("Project created! 🎉");
      }
      closeModal();
    } catch (err) {
      toast.error(err.response?.data?.error || "Operation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (project) => {
    if (!confirm(`Delete "${project.name}"? All tasks will be deleted too.`)) return;
    try {
      await api.delete(`/projects/${project.id}`);
      setProjects(projects.filter((p) => p.id !== project.id));
      toast.success("Project deleted.");
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to delete.");
    }
  };

  const filtered = projects.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.description?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
          <p className="text-gray-500 text-sm mt-1">{projects.length} total projects</p>
        </div>
        <button onClick={() => openModal()} className="btn-primary flex items-center gap-2 self-start">
          <span>+</span> New Project
        </button>
      </div>

      {/* Search */}
      <input
        type="text"
        placeholder="🔍 Search projects..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="input-field max-w-sm"
      />

      {/* Projects Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <div className="text-5xl mb-3">📁</div>
          <p className="text-lg font-medium mb-1">No projects found</p>
          <p className="text-sm mb-6">Create your first project to get started!</p>
          <button onClick={() => openModal()} className="btn-primary">Create Project</button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((project) => (
            <div key={project.id} className="card hover:shadow-md transition-shadow group">
              {/* Color bar */}
              <div className="w-full h-1.5 bg-blue-600 rounded-full mb-4 opacity-60" />

              <div className="flex items-start justify-between mb-3">
                <div className="w-11 h-11 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-xl">
                  {project.name.charAt(0).toUpperCase()}
                </div>
                {(isAdmin || project.members?.some((m) => m.userId === project.ownerId && m.role === "ADMIN")) && (
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => openModal(project)}
                      className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-blue-600 transition-colors"
                    >
                      ✏️
                    </button>
                    <button
                      onClick={() => handleDelete(project)}
                      className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-red-600 transition-colors"
                    >
                      🗑️
                    </button>
                  </div>
                )}
              </div>

              <Link to={`/projects/${project.id}`}>
                <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors text-lg leading-tight">
                  {project.name}
                </h3>
                {project.description && (
                  <p className="text-gray-500 text-sm mt-1.5 line-clamp-2">{project.description}</p>
                )}
              </Link>

              <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                <div className="flex -space-x-2">
                  {project.members?.slice(0, 4).map((m) => (
                    <div
                      key={m.id}
                      className="w-7 h-7 rounded-full bg-gray-300 border-2 border-white flex items-center justify-center text-xs font-bold text-gray-700"
                      title={m.user?.name}
                    >
                      {m.user?.name?.charAt(0)}
                    </div>
                  ))}
                  {project.members?.length > 4 && (
                    <div className="w-7 h-7 rounded-full bg-gray-200 border-2 border-white flex items-center justify-center text-xs font-bold text-gray-500">
                      +{project.members.length - 4}
                    </div>
                  )}
                </div>
                <div className="flex gap-3 text-xs text-gray-500">
                  <span>📋 {project._count?.tasks ?? 0}</span>
                  <span>{format(new Date(project.createdAt), "MMM d")}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Project Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingProject ? "Edit Project" : "Create New Project"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Project Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., E-commerce Website"
              className="input-field"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Brief project description..."
              rows={3}
              className="input-field resize-none"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={closeModal} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary flex-1">
              {submitting ? "Saving..." : editingProject ? "Update" : "Create Project"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
