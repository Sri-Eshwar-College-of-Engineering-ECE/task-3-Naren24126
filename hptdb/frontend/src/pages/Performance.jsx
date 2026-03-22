import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { getIndexStats, getQueryPerformance } from "../api";

export default function Performance() {
  const [indexes, setIndexes] = useState({ transactions: [], accounts: [] });
  const [perf, setPerf] = useState({ logs: [], averageMs: 0 });

  useEffect(() => {
    getIndexStats()
      .then(({ data }) => setIndexes(data.data))
      .catch((err) => console.error(err));
    getQueryPerformance()
      .then(({ data }) => setPerf(data.data))
      .catch((err) => console.error(err));
  }, []);

  const chartData = perf.logs.slice(0, 20).map((l, i) => ({ i: i + 1, ms: l.executionTimeMs, op: l.operation }));

  return (
    <div style={s.page}>
      <h2 style={s.h2}>Performance & Optimization</h2>

      <div style={s.card}>
        <h3 style={s.h3}>Query Execution Time (last 20 ops) — Avg: {perf.averageMs} ms</h3>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="i" stroke="#94a3b8" />
            <YAxis stroke="#94a3b8" unit="ms" />
            <Tooltip contentStyle={{ background: "#1e293b", border: "none" }} formatter={(v) => [`${v} ms`]} />
            <Line type="monotone" dataKey="ms" stroke="#38bdf8" dot={false} strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div style={s.row}>
        {[["Transactions", indexes.transactions], ["Accounts", indexes.accounts]].map(([name, idxs]) => (
          <div key={name} style={s.card}>
            <h3 style={s.h3}>{name} Indexes ({idxs.length})</h3>
            {idxs.map((idx, i) => (
              <div key={i} style={s.indexRow}>
                <span style={{ color: "#38bdf8", fontFamily: "monospace", fontSize: 12 }}>{idx.name}</span>
                <span style={{ color: "#64748b", fontSize: 11 }}>{JSON.stringify(idx.key)}</span>
                {idx.unique && <span style={s.badge}>UNIQUE</span>}
              </div>
            ))}
          </div>
        ))}
      </div>

      <div style={s.card}>
        <h3 style={s.h3}>Recent Query Logs</h3>
        <table style={s.table}>
          <thead>
            <tr>{["Operation", "Collection", "Exec Time", "Index Used", "Docs Examined", "Docs Returned"].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {perf.logs.slice(0, 20).map((l, i) => (
              <tr key={i}>
                <td style={s.td}>{l.operation}</td>
                <td style={s.td}>{l.collection}</td>
                <td style={s.td}><span style={{ color: l.executionTimeMs > 100 ? "#f87171" : "#34d399" }}>{l.executionTimeMs} ms</span></td>
                <td style={s.td}>{l.indexUsed ? "✓" : "✗"}</td>
                <td style={s.td}>{l.docsExamined}</td>
                <td style={s.td}>{l.docsReturned}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const s = {
  page: { padding: 24 },
  h2: { color: "#f1f5f9", marginBottom: 20 },
  h3: { color: "#94a3b8", fontSize: 14, marginBottom: 12 },
  card: { background: "#1e293b", borderRadius: 10, padding: 20, marginBottom: 16, flex: 1, minWidth: 300 },
  row: { display: "flex", gap: 16, flexWrap: "wrap" },
  indexRow: { display: "flex", gap: 12, alignItems: "center", padding: "6px 0", borderBottom: "1px solid #0f172a" },
  badge: { background: "#1d4ed8", color: "#bfdbfe", fontSize: 10, padding: "2px 6px", borderRadius: 4 },
  table: { width: "100%", borderCollapse: "collapse" },
  th: { color: "#64748b", fontSize: 12, textAlign: "left", padding: "8px 12px", borderBottom: "1px solid #334155" },
  td: { color: "#cbd5e1", fontSize: 13, padding: "8px 12px", borderBottom: "1px solid #1e293b" },
};
