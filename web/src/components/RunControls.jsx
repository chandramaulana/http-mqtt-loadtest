import { api } from "../api/http.js";
import { IconPause, IconPlay, IconStop } from "./Icons.jsx";

const stateLabel = {
  idle: "Idle",
  running: "Berjalan",
  paused: "Dijeda",
  stopping: "Menghentikan…",
};

export function RunControls({ runState }) {
  const isRunning = runState === "running";
  const isPaused = runState === "paused";
  const isActive = isRunning || isPaused;

  return (
    <div className="row">
      <span className={`badge ${isPaused ? "warn" : isActive ? "ok" : "idle"}`}>
        {stateLabel[runState] || runState}
      </span>
      {isRunning && (
        <button onClick={() => api.pauseRun()}>
          <IconPause /> Pause
        </button>
      )}
      {isPaused && (
        <button onClick={() => api.resumeRun()}>
          <IconPlay /> Resume
        </button>
      )}
      <button className="danger" disabled={!isActive} onClick={() => api.stopRun()}>
        <IconStop /> Stop
      </button>
    </div>
  );
}
