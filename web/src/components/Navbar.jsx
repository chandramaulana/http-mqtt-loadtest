import { Clock } from "./Clock.jsx";
import { IconMenu } from "./Icons.jsx";

/**
 * Top bar: sidebar toggle + build/version badge on the left, live clock on the
 * right, with the current page title between them.
 */
export function Navbar({ title, onToggleSidebar, runState }) {
  const isActive = runState === "running" || runState === "paused";

  return (
    <header className="navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleSidebar}
          title="Tampilkan/sembunyikan sidebar"
          aria-label="Toggle sidebar"
        >
          <IconMenu />
        </button>
        <span className="navbar-title">{title}</span>
      </div>

      <div className="navbar-right">
        {isActive && (
          <span className={`badge ${runState === "paused" ? "warn" : "ok"}`}>
            {runState === "paused" ? "Run dijeda" : "Run berjalan"}
          </span>
        )}
        <Clock />
      </div>
    </header>
  );
}
