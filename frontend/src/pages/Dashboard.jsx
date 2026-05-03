import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

const StatCard = ({ icon, label, value, color }) => (
  <div className="card flex items-center gap-4">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${color}`}>
      {icon}
    </div>
    <div>
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
    </div>
  </div>
);

const statusColors = {
  TODO: "badge-todo",
  IN_PROGRESS: "badge-inprogress",
  DONE: "badge-done",
  OVERDUE: "badge-overdue",
};

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const res = await api.get("/dashboard");
      setData(res.data);
    } catch {
      toast.error("Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
    </div>
  );

  const { stats, overdueTasks, recentTasks, myProjects } = data || {};

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Good {new Date().getHours() < 12 ? "morning" : "afternoon"}, {user?.name?.split(" ")[0]}! 👋
        </h1>
        <p className="text-gray-500 mt-1">Here's what's happening with your projects.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="📁" label="Projects" value={stats?.projects ?? 0} color="bg-blue-50" />
        <StatCard icon="📋" label="Total Tasks" value={stats?.totalTasks ?? 0} color="bg-purple-50" />
        <StatCard icon="✅" label="Completed" value={stats?.doneTasks ?? 0} color="bg-green-50" />
        <StatCard icon="⚠️" label="Overdue" value={stats?.overdueTasks ?? 0} color="bg-red-50" />
        {isAdmin && stats?.users !== undefined && (
          <StatCard icon="👥" label="Total Users" value={stats.users} color="bg-yellow-50" />
        )}
        <StatCard icon="🔄" label="In Progress" value={stats?.inProgressTasks ?? 0} color="bg-orange-50" />
        <StatCard icon="○" label="To Do" value={stats?.todoTasks ?? 0} color="bg-gray-50" />
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Overdue Tasks */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <span>⚠️</span> Overdue Tasks
            {overdueTasks?.length > 0 && (
              <span className="bg-red-100 text-red-600 text-xs px-2 py-0.5 rounded-full font-medium">
                {overdueTasks.length}
              </span>
            )}
          </h2>
          {overdueTasks?.length === 0 ? (
            <div className="card text-center py-8 text-gray-500">
              <div className="text-3xl mb-2">🎉</div>
              <p>No overdue tasks! You're on track.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {overdueTasks?.slice(0, 5).map((task) => (
                <Link
                  to={`/projects/${task.project?.id}`}
                  key={task.id}
                  className="card block hover:shadow-md transition-shadow border-l-4 border-l-red-400"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{task.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{task.project?.name}</p>
                    </div>
                    <span className="text-xs text-red-500 font-medium shrink-0">
                      📅 {format(new Date(task.dueDate), "MMM d")}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Recent Tasks */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <span>🕐</span> Recent Activity
          </h2>
          {recentTasks?.length === 0 ? (
            <div className="card text-center py-8 text-gray-500">
              <div className="text-3xl mb-2">📭</div>
              <p>No tasks yet. Create your first task!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentTasks?.slice(0, 6).map((task) => (
                <Link
                  to={`/projects/${task.project?.id}`}
                  key={task.id}
                  className="card flex items-center justify-between hover:shadow-md transition-shadow"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-sm truncate">{task.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{task.project?.name}</p>
                  </div>
                  <span className={`${statusColors[task.status] || "badge-todo"} shrink-0 ml-2`}>
                    {task.status?.replace("_", " ")}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* My Projects */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">📁 My Projects</h2>
          <Link to="/projects" className="text-sm text-blue-600 hover:underline font-medium">
            View all →
          </Link>
        </div>

        {myProjects?.length === 0 ? (
          <div className="card text-center py-8 text-gray-500">
            <div className="text-3xl mb-2">📁</div>
            <p className="mb-3">No projects yet.</p>
            <Link to="/projects" className="btn-primary text-sm">
              Create Project
            </Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {myProjects?.slice(0, 6).map((project) => (
              <Link
                to={`/projects/${project.id}`}
                key={project.id}
                className="card hover:shadow-md transition-shadow group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-lg">
                    {project.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-xs text-gray-400">
                    {format(new Date(project.createdAt), "MMM d")}
                  </span>
                </div>
                <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                  {project.name}
                </h3>
                {project.description && (
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2">{project.description}</p>
                )}
                <div className="flex gap-3 mt-3 text-xs text-gray-500">
                  <span>📋 {project._count?.tasks ?? 0} tasks</span>
                  <span>👥 {project._count?.members ?? 0} members</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
