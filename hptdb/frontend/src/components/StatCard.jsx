export default function StatCard({ title, value, sub, color = "#38bdf8" }) {
  return (
    <div style={{ background: "#1e293b", borderRadius: 10, padding: "20px 24px", minWidth: 160, borderLeft: `4px solid ${color}` }}>
      <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 6 }}>{title}</div>
      <div style={{ color: "#f1f5f9", fontSize: 28, fontWeight: 700 }}>{value}</div>
      {sub && <div style={{ color: "#64748b", fontSize: 12, marginTop: 4 }}>{sub}</div>}
    </div>
  );
}
