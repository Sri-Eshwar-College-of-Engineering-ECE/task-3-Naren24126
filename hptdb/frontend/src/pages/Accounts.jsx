import { useEffect, useState } from "react";
import { getAccounts, createAccount, seedAccounts } from "../api";

export default function Accounts() {
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState({ owner: "", balance: 10000, currency: "USD" });
  const [msg, setMsg] = useState("");

  const load = async () => {
    const { data } = await getAccounts();
    setAccounts(data.data);
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await createAccount({ ...form, balance: Number(form.balance) });
      setMsg("✓ Account created");
      load();
    } catch (err) {
      setMsg("✗ " + (err.response?.data?.error || err.message));
    }
  };

  const handleSeed = async () => {
    await seedAccounts();
    setMsg("✓ Seeded 10 accounts");
    load();
  };

  return (
    <div style={s.page}>
      <h2 style={s.h2}>Accounts</h2>

      <div style={s.card}>
        <h3 style={s.h3}>Create Account</h3>
        <form onSubmit={handleCreate} style={s.form}>
          {["owner", "balance"].map((f) => (
            <div key={f} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <label style={s.label}>{f}</label>
              <input value={form[f]} onChange={(e) => setForm({ ...form, [f]: e.target.value })} style={s.input} placeholder={f} required />
            </div>
          ))}
          <button type="submit" style={s.btn}>Create</button>
          <button type="button" onClick={handleSeed} style={{ ...s.btn, background: "#334155" }}>Seed 10 Accounts</button>
        </form>
        {msg && <div style={{ color: msg.startsWith("✓") ? "#34d399" : "#f87171", marginTop: 8, fontSize: 13 }}>{msg}</div>}
      </div>

      <div style={s.card}>
        <h3 style={s.h3}>All Accounts ({accounts.length})</h3>
        <div style={{ overflowX: "auto" }}>
          <table style={s.table}>
            <thead>
              <tr>{["Account ID", "Owner", "Balance", "Currency", "Version", "Locked"].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.accountId}>
                  <td style={s.td}><span style={{ fontFamily: "monospace", fontSize: 12 }}>{a.accountId}</span></td>
                  <td style={s.td}>{a.owner}</td>
                  <td style={s.td}><span style={{ color: "#34d399", fontWeight: 600 }}>${a.balance?.toLocaleString()}</span></td>
                  <td style={s.td}>{a.currency}</td>
                  <td style={s.td}>{a.version}</td>
                  <td style={s.td}>{a.isLocked ? "🔒" : "✓"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const s = {
  page: { padding: 24 },
  h2: { color: "#f1f5f9", marginBottom: 20 },
  h3: { color: "#94a3b8", fontSize: 14, marginBottom: 12 },
  card: { background: "#1e293b", borderRadius: 10, padding: 20, marginBottom: 16 },
  form: { display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" },
  label: { color: "#64748b", fontSize: 11 },
  input: { background: "#0f172a", border: "1px solid #334155", color: "#f1f5f9", padding: "8px 10px", borderRadius: 6, fontSize: 13 },
  btn: { background: "#0ea5e9", color: "#fff", border: "none", padding: "8px 18px", borderRadius: 6, cursor: "pointer", fontWeight: 600, height: 36 },
  table: { width: "100%", borderCollapse: "collapse" },
  th: { color: "#64748b", fontSize: 12, textAlign: "left", padding: "8px 12px", borderBottom: "1px solid #334155" },
  td: { color: "#cbd5e1", fontSize: 13, padding: "8px 12px", borderBottom: "1px solid #1e293b" },
};
