import { createContext, useContext, useEffect, useReducer, useRef } from "react";
import { connectWs } from "../api/ws.js";
import { api } from "../api/http.js";

const RunContext = createContext(null);

const initialState = {
  runState: "idle", // idle | running | paused | stopping
  runId: null,
  config: null,
  totals: null,
  msgPerSec: 0,
  latency: { p50: 0, p95: 0, p99: 0 },
  timeline: [],
  devices: [],
  lastCompleted: null,
  startedAt: null,
  wsOnline: false,
};

function reducer(state, action) {
  switch (action.type) {
    case "ws_status":
      return { ...state, wsOnline: action.online };
    // A new run clears metrics but must not clobber connection state, which is
    // owned by the socket rather than by the run.
    case "reset_for_new_run":
      return {
        ...initialState,
        wsOnline: state.wsOnline,
        runState: "running",
        runId: action.runId,
        config: action.config,
        startedAt: Date.now(),
      };
    case "run:started":
      return {
        ...initialState,
        wsOnline: state.wsOnline,
        runState: "running",
        runId: action.payload.runId,
        config: action.payload.config,
        startedAt: Date.now(),
      };
    case "run:paused":
      return { ...state, runState: "paused" };
    case "run:resumed":
      return { ...state, runState: "running" };
    case "run:stopped":
      return { ...state, runState: "stopping" };
    case "run:completed":
      return { ...state, runState: "idle", lastCompleted: action.payload.summary };
    case "metrics:aggregate":
      return {
        ...state,
        totals: action.payload.totals,
        msgPerSec: action.payload.msgPerSec,
        latency: action.payload.latency,
        timeline: [...state.timeline, action.payload.timelinePoint].slice(-300),
      };
    case "metrics:devices":
      return { ...state, devices: action.payload.devices };
    case "sync_status":
      return {
        ...state,
        runState: action.status.state,
        runId: action.status.runId,
        config: action.status.config,
        totals: action.status.totals ?? state.totals,
      };
    default:
      return state;
  }
}

export function RunProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const dispatchRef = useRef(dispatch);
  dispatchRef.current = dispatch;

  useEffect(() => {
    const disconnect = connectWs(
      (msg) => dispatchRef.current({ type: msg.type, payload: msg.payload }),
      (online) => dispatchRef.current({ type: "ws_status", online }),
    );

    api
      .runStatus()
      .then((status) => dispatchRef.current({ type: "sync_status", status }))
      .catch(() => {});

    return disconnect;
  }, []);

  return <RunContext.Provider value={{ state, dispatch }}>{children}</RunContext.Provider>;
}

export function useRun() {
  const ctx = useContext(RunContext);
  if (!ctx) throw new Error("useRun must be used within RunProvider");
  return ctx;
}
