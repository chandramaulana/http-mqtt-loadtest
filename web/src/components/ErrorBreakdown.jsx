import { IconCheck } from "./Icons.jsx";
import { EmptyState } from "./EmptyState.jsx";
import { num, pct } from "../lib/format.js";

export function ErrorBreakdown({ errors }) {
  if (!errors || !errors.length) {
    return (
      <EmptyState icon={IconCheck} title="Belum ada error">
        Semua pesan terkirim tanpa kegagalan.
      </EmptyState>
    );
  }

  const total = errors.reduce((sum, e) => sum + e.count, 0);
  const sorted = errors.slice().sort((a, b) => b.count - a.count);

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Alasan</th>
            <th className="numeric">Jumlah</th>
            <th style={{ width: "34%" }}>Proporsi</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((e) => {
            const share = (e.count / total) * 100;
            return (
              <tr key={e.reason}>
                <td className="mono">
                  <span className="truncate" title={e.reason}>
                    {e.reason}
                  </span>
                </td>
                <td className="numeric cell-strong">{num(e.count)}</td>
                <td>
                  <div className="row" style={{ gap: 10, flexWrap: "nowrap" }}>
                    <div className="progress-track" style={{ flex: 1 }}>
                      <div
                        className="progress-fill"
                        style={{ width: `${share}%`, background: "var(--status-critical)" }}
                      />
                    </div>
                    <span className="muted" style={{ minWidth: 44, textAlign: "right" }}>
                      {pct(share)}
                    </span>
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
