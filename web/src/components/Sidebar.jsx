import { NAV_SECTIONS } from "../nav.js";
import { APP_VERSION, BUILD_TIME, formatBuildTime } from "../lib/buildInfo.js";

/**
 * Primary navigation. `runActive` lights a pulsing dot on the Live Monitor
 * entry so an in-progress run is visible from any page.
 */
export function Sidebar({ current, onNavigate, runActive, wsOnline }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo">LT</div>
        <div className="sidebar-brand-text">
          <div className="sidebar-brand-title">Load Tester</div>
          <div className="sidebar-brand-sub">HTTP / MQTT</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {NAV_SECTIONS.map((section) => (
          <div key={section.label}>
            <div className="sidebar-section-label">{section.label}</div>
            {section.items.map((item) => {
              const Icon = item.icon;
              const active = current === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${active ? "active" : ""}`}
                  onClick={() => onNavigate(item.id)}
                  title={item.label}
                  aria-current={active ? "page" : undefined}
                >
                  <span className="nav-item-icon">
                    <Icon />
                  </span>
                  <span className="nav-item-label">{item.label}</span>
                  {item.id === "live" && runActive && <span className="nav-item-dot" />}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-build" title={`Build ${BUILD_TIME}`}>
          <span className="sidebar-build-version">v{APP_VERSION}</span>
          <span className="sidebar-build-time">{formatBuildTime()}</span>
        </div>
        <div className="sidebar-status" title={wsOnline ? "WebSocket terhubung" : "WebSocket terputus"}>
          <span className={`dot ${wsOnline ? "online" : "offline"}`} />
          <span>{wsOnline ? "Terhubung" : "Terputus"}</span>
        </div>
      </div>
    </aside>
  );
}
