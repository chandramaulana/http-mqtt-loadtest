import { useEffect, useState } from "react";
import { RunProvider, useRun } from "./context/RunContext.jsx";
import { Sidebar } from "./components/Sidebar.jsx";
import { Navbar } from "./components/Navbar.jsx";
import { findNavItem } from "./nav.js";
import { OverviewPage } from "./pages/OverviewPage.jsx";
import { DevicesPage } from "./pages/DevicesPage.jsx";
import { ConfigureRunPage } from "./pages/ConfigureRunPage.jsx";
import { LiveMonitorPage } from "./pages/LiveMonitorPage.jsx";
import { ReportsPage } from "./pages/ReportsPage.jsx";
import { SettingsPage } from "./pages/SettingsPage.jsx";

const SIDEBAR_KEY = "lt.sidebar.collapsed";

function AppInner() {
  const [page, setPage] = useState("overview");
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem(SIDEBAR_KEY) === "1",
  );
  const { state } = useRun();

  useEffect(() => {
    localStorage.setItem(SIDEBAR_KEY, collapsed ? "1" : "0");
  }, [collapsed]);

  const nav = findNavItem(page);
  const runActive = state.runState === "running" || state.runState === "paused";

  return (
    <div className={`app-shell ${collapsed ? "collapsed" : ""}`}>
      <Sidebar
        current={page}
        onNavigate={setPage}
        runActive={runActive}
        wsOnline={state.wsOnline}
      />

      <div className="app-main">
        <Navbar
          title={nav.title}
          runState={state.runState}
          onToggleSidebar={() => setCollapsed((c) => !c)}
        />

        <main className="app-content">
          <div className="page-head">
            <div>
              <h1>{nav.title}</h1>
              <p className="page-sub">{nav.subtitle}</p>
            </div>
          </div>

          {page === "overview" && <OverviewPage onNavigate={setPage} />}
          {page === "devices" && <DevicesPage />}
          {page === "configure" && (
            <ConfigureRunPage runState={state.runState} onStarted={() => setPage("live")} />
          )}
          {page === "live" && <LiveMonitorPage onNavigate={setPage} />}
          {page === "reports" && <ReportsPage />}
          {page === "settings" && <SettingsPage />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <RunProvider>
      <AppInner />
    </RunProvider>
  );
}
