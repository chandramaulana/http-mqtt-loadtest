import { IconEdit, IconTrash } from "./Icons.jsx";

export function DeviceTable({ devices, onEdit, onDelete }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Label</th>
            <th>Protokol</th>
            <th>Target endpoint</th>
            <th>Tags</th>
            <th style={{ width: 1 }} />
          </tr>
        </thead>
        <tbody>
          {devices.map((d) => {
            const target = d.protocol === "mqtt" ? d.mqtt?.brokerUrl : d.http?.ingestUrl;
            return (
              <tr key={d.id}>
                <td className="cell-strong">{d.label}</td>
                <td>
                  <span className={`badge proto ${d.protocol === "mqtt" ? "info" : "ok"}`}>
                    {d.protocol.toUpperCase()}
                  </span>
                </td>
                <td className="mono">
                  <span className="truncate" title={target}>
                    {target || "-"}
                  </span>
                </td>
                <td>
                  {(d.tags || []).length === 0 ? (
                    <span className="muted">-</span>
                  ) : (
                    <div className="row" style={{ gap: 4 }}>
                      {d.tags.map((t) => (
                        <span key={t} className="badge no-dot">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </td>
                <td>
                  <div className="row" style={{ gap: 6, flexWrap: "nowrap", justifyContent: "flex-end" }}>
                    <button className="sm" onClick={() => onEdit(d)}>
                      <IconEdit /> Edit
                    </button>
                    <button className="danger sm" onClick={() => onDelete(d)}>
                      <IconTrash /> Hapus
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
