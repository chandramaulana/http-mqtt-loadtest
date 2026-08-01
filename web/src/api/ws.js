/**
 * WebSocket client with auto-reconnect.
 *
 * @param onMessage  called with each parsed server message
 * @param onStatus   called with `true`/`false` as the socket opens/closes, so
 *                   the UI can surface connectivity
 * @returns disconnect function
 */
export function connectWs(onMessage, onStatus) {
  let ws;
  let closedByUser = false;
  let retryTimer = null;

  function connect() {
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    ws = new WebSocket(`${proto}//${window.location.host}/ws`);

    ws.onopen = () => onStatus?.(true);

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        onMessage(msg);
      } catch {
        // ignore malformed message
      }
    };

    ws.onclose = () => {
      onStatus?.(false);
      if (closedByUser) return;
      retryTimer = setTimeout(connect, 2000);
    };
  }

  connect();

  return () => {
    closedByUser = true;
    if (retryTimer) clearTimeout(retryTimer);
    ws?.close();
  };
}
