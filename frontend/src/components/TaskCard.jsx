import { format } from "date-fns";

const statusConfig = {
  TODO: { label: "To Do", class: "badge-todo", icon: "○" },
  IN_PROGRESS: { label: "In Progress", class: "badge-inprogress", icon: "◎" },
  DONE: { label: "Done", class: "badge-done", icon: "●" },
  OVERDUE: { label: "Overdue", class: "badge-overdue", icon: "⚠" },
};

const priorityConfig = {
  LOW: { label: "Low", class: "badge-low" },
  MEDIUM: { label: "Medium", class: "badge-medium" },
  HIGH: { label: "High", class: "badge-high" },
};

export default function TaskCard({ task, onEdit, onDelete, onStatusChange, currentUserId, isProjectAdmin }) {
  const status = statusConfig[task.status] || statusConfig.TODO;
  const priority = priorityConfig[task.priority] || priorityConfig.MEDIUM;

  // Check if this task is overdue
  const isOverdue =
    task.dueDate &&
    new Date(task.dueDate) < new Date() &&
    task.status !== "DONE";

  const canEdit =
    isProjectAdmin ||
    task.creator?.id === currentUserId ||
    task.assignee?.id === currentUserId;

  return (
    <div
      className={`card hover:shadow-md transition-shadow ${
        isOverdue ? "border-l-4 border-l-red-400" : ""
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900 text-sm leading-snug">
            {task.title}
          </h3>
          {task.description && (
            <p className="text-gray-500 text-xs mt-1 line-clamp-2">{task.description}</p>
          )}
        </div>

        {canEdit && (
          <div className="flex gap-1 shrink-0">
            <button
              onClick={() => onEdit(task)}
              className="w-7 h-7 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-blue-600 transition-colors text-xs"
              title="Edit"
            >
              ✏️
            </button>
            <button
              onClick={() => onDelete(task.id)}
              className="w-7 h-7 rounded-lg hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-red-600 transition-colors text-xs"
              title="Delete"
            >
              🗑️
            </button>
          </div>
        )}
      </div>

      {/* Badges */}
      <div className="flex flex-wrap gap-2 mb-3">
        <span className={status.class}>
          {status.icon} {status.label}
        </span>
        <span className={priority.class}>{priority.label}</span>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between text-xs text-gray-500">
        <div>
          {task.assignee ? (
            <span className="flex items-center gap-1">
              <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
                {task.assignee.name.charAt(0)}
              </span>
              {task.assignee.name}
            </span>
          ) : (
            <span className="text-gray-400">Unassigned</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {task.dueDate && (
            <span className={isOverdue ? "text-red-500 font-medium" : ""}>
              📅 {format(new Date(task.dueDate), "MMM d")}
            </span>
          )}

          {/* Quick status change */}
          {onStatusChange && task.status !== "DONE" && (
            <button
              onClick={() => onStatusChange(task.id, task.status === "TODO" ? "IN_PROGRESS" : "DONE")}
              className="text-blue-500 hover:text-blue-700 font-medium"
              title={task.status === "TODO" ? "Start task" : "Mark done"}
            >
              {task.status === "TODO" ? "▶ Start" : "✓ Done"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
