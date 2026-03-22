import { useEffect, useState, useCallback } from "react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { getStats, bulkInsert, seedAccounts } from "../api";
import StatCard from "../components/StatCard";

const COLORS = ["#38bdf8", "#34d399", "#f87171", "#fbbf24", "#a78bfa"];

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bulkCount, setBulkCount] = useState(100);
  const [bulkResult, setBulkResult] = useState(null);
  const [bulkMsg, setBulkMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await getStats();
      setStats(data.data);
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Failed to load stats");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleBulk = async () => {
    setBulkMsg("");
    try {
      const { data } = await bulkInsert(bulkCount);
      setBulkResult(data);
      setBulkMsg(`✓ ${data.inserted} inserted in ${data.executionTimeMs}ms — ${data.throughput}`);
      load();
    } catch (err) {
      setBulkMsg("✗ " + (err.response?.data?.error || err.message));
    }
  };

  const handleSeed = async () => {
    try {
      await seedAccounts();
      setBulkMsg("✓ Accounts seeded!");
    } catch (err) {
      setBulkMsg("✗ " + (err.response?.data?.error || err.message));
    }
  };

  if (loading) return <div style={s.center}>Loading...</div>;
  if (error) return (
    <div style={s.page}>
      <div style={s.errorBox}>
        <strong>⚠ Could not connect to backend</strong>
        <p style={{ marginTop: 8, fontSize: 13 }}>{error}</p>
        <button onClick={load} style={{ ...s.btn, marginTop: 12 }}>Retry</button>
      </div>
    </div>
  );

  const execTime = stats?.executionTime || {};
  const statusBreakdown = stats?.statusBreakdown || [];
  const typeBreakdown = stats?.typeBreakdown || [];

  return (
    <div style={s.page}>
      <h2 style={s.h2}>Database Overview</h2>
      <div style={s.cards}>
        <StatCard title="Total Transactions" value={stats?.totalTransactions ?? 0} color="#38bdf8" />
        <StatCard title="Avg Exec Time" value={`${(execTime.avg || 0).toFixed(1)} ms`} color="#34d399" />
        <StatCard title="Max Exec Time" value={`${execTime.max || 0} ms`} color="#f87171" />
        <StatCard title="Min Exec Time" value={`${execTime.min || 0} ms`} color="#fbbf24" />
      </div>

      <div style={s.row}>
        <div style={s.card}>
          <h3 style={s.h3}>Transaction Status</h3>
          {statusBreakdown.length === 0 ? (
            <div style={s.empty}>No data yet — insert some transactions</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={statusBreakdown} dataKey="count" nameKey="_id" cx="50%" cy="50%" outerRadius={80} label={({ _id, count }) => `${_id}: ${count}`}>
                  {statusBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div style={s.card}>
          <h3 style={s.h3}>Transaction Types & Volume</h3>
          {typeBreakdown.length === 0 ? (
            <div style={s.empty}>No data yet — insert some transactions</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={typeBreakdown}>
                <XAxis dataKey="_id" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={{ background: "#1e293b", border: "none" }} />
                <Legend />
                <Bar dataKey="count" fill="#38bdf8" name="Count" />
                <Bar dataKey="totalAmount" fill="#34d399" name="Total Amount" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div style={s.card}>
        <h3 style={s.h3}>Bulk Load Test</h3>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <input type="number" value={bulkCount} onChange={(e) => setBulkCount(Number(e.target.value))} style={s.input} min={1} max={10000} />
          <button onClick={handleBulk} style={s.btn}>Insert Transactions</button>
          <button onClick={handleSeed} style={{ ...s.btn, background: "#334155" }}>Seed Accounts</button>
        </div>
        {bulkMsg && (
          <div style={{ color: bulkMsg.startsWith("✓") ? "#34d399" : "#f87171", marginTop: 10, fontSize: 13 }}>
            {bulkMsg}
          </div>
        )}
      </div>
    </div>
  );
}

const s = {
  page: { padding: 24 },
  h2: { color: "#f1f5f9", marginBottom: 20 },
  h3: { color: "#94a3b8", fontSize: 14, marginBottom: 12 },
  cards: { display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 24 },
  row: { display: "flex", gap: 16, marginBottom: 16, flexWrap: "wrap" },
  card: { background: "#1e293b", borderRadius: 10, padding: 20, flex: 1, minWidth: 300 },
  center: { color: "#94a3b8", textAlign: "center", marginTop: 80, fontSize: 16 },
  empty: { color: "#475569", fontSize: 13, textAlign: "center", padding: "40px 0" },
  errorBox: { background: "#1e293b", border: "1px solid #f87171", borderRadius: 10, padding: 24, maxWidth: 480, color: "#fca5a5" },
  input: { background: "#0f172a", border: "1px solid #334155", color: "#f1f5f9", padding: "8px 12px", borderRadius: 6, width: 100 },
  btn: { background: "#0ea5e9", color: "#fff", border: "none", padding: "8px 16px", borderRadius: 6, cursor: "pointer", fontWeight: 600 },
};
