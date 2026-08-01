import { IconInbox } from "./Icons.jsx";

/** Consistent empty/zero-data placeholder used across pages. */
export function EmptyState({ icon: Icon = IconInbox, title, children, action }) {
  return (
    <div className="empty-state">
      <Icon />
      {title && <strong>{title}</strong>}
      {children && <div>{children}</div>}
      {action}
    </div>
  );
}
