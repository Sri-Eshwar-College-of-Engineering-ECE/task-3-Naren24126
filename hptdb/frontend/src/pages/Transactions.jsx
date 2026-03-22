import { useEffect, useState, useCallback } from "react";
import { getTransactions, createTransaction, rollbackTransaction } from "../api";

const STATUS_COLOR = { COMMITTED: "#34d399", PENDING: "#fbbf24", ROLLED_BACK: "#f87171", FAILED: "#f87171" };

export default function Transactions() {
  const [txs, setTxs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ status: "", type: "" });
  const [form, setForm] = useState({ type: "TRANSFER", amount: "", fromAccount: "", toAccount: "", currency: "USD" });
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await getTransactions({ ...filters, page, limit: 15 });
      setTxs(data.data);
      setTotal(data.total);
    } catch (err) {
      console.error(err);
    }
  }, [filters, page]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await createTransaction({ ...form, amount: Number(form.amount) });
      setMsg("✓ Transaction committed");
      load();
    } catch (err) {
      setMsg("✗ " + (err.response?.data?.error || err.message));
    }
  };

  const handleRollback = async (id) => {
    try {
      await rollbackTransaction(id);
      setMsg("✓ Rolled back");
      load();
    } catch (err) {
      setMsg("✗ " + (err.response?.data?.error || err.message));
    }
  };

  return (
    <div style={s.page}>
      <h2 style={s.h2}>Transactions</h2>

      <div style={s.card}>
        <h3 style={s.h3}>New Transaction</h3>
        <form onSubmit={handleCreate} style={s.form}>
          {["type", "amount", "fromAccount", "toAccount"].map((f) => (
            <div key={f} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <label style={s.label}>{f}</label>
              {f === "type" ? (
                <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} style={s.input}>
                  {["TRANSFER", "CREDIT", "DEBIT"].map((t) => <option key={t}>{t}</option>)}
                </select>
              ) : (
                <input value={form[f]} onChange={(e) => setForm({ ...form, [f]: e.target.value })} style={s.input} placeholder={f} required={f === "amount"} />
              )}
            </div>
          ))}
          <button type="submit" style={s.btn}>Commit</button>
        </form>
        {msg && <div style={{ color: msg.startsWith("✓") ? "#34d399" : "#f87171", marginTop: 8, fontSize: 13 }}>{msg}</div>}
      </div>

      <div style={s.card}>
        <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ color: "#94a3b8", fontSize: 13 }}>Total: {total}</span>
          {["status", "type"].map((f) => (
            <input key={f} placeholder={`Filter ${f}`} value={filters[f]} onChange={(e) => setFilters({ ...filters, [f]: e.target.value })} style={{ ...s.input, width: 140 }} />
          ))}
        </div>
        <div style={{ overflowX: "auto" }}>
          <table style={s.table}>
            <thead>
              <tr>{["TxID", "Type", "Amount", "From", "To", "Status", "Time(ms)", "Action"].map((h) => <th key={h} style={s.th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {txs.map((tx) => (
                <tr key={tx.txId} style={s.tr}>
                  <td style={s.td}><span style={{ fontFamily: "monospace", fontSize: 11 }}>{tx.txId?.slice(0, 8)}…</span></td>
                  <td style={s.td}>{tx.type}</td>
                  <td style={s.td}>${tx.amount?.toLocaleString()}</td>
                  <td style={s.td}>{tx.fromAccount || "—"}</td>
                  <td style={s.td}>{tx.toAccount || "—"}</td>
                  <td style={s.td}><span style={{ color: STATUS_COLOR[tx.status], fontWeight: 600 }}>{tx.status}</span></td>
                  <td style={s.td}>{tx.executionTimeMs ?? "—"}</td>
                  <td style={s.td}>
                    {tx.status === "COMMITTED" && (
                      <button onClick={() => handleRollback(tx.txId)} style={s.rollbackBtn}>Rollback</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} style={s.pageBtn}>← Prev</button>
          <span style={{ color: "#94a3b8", fontSize: 13, alignSelf: "center" }}>Page {page}</span>
          <button onClick={() => setPage((p) => p + 1)} disabled={txs.length < 15} style={s.pageBtn}>Next →</button>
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
  rollbackBtn: { background: "#7f1d1d", color: "#fca5a5", border: "none", padding: "4px 10px", borderRadius: 4, cursor: "pointer", fontSize: 12 },
  table: { width: "100%", borderCollapse: "collapse" },
  th: { color: "#64748b", fontSize: 12, textAlign: "left", padding: "8px 12px", borderBottom: "1px solid #334155" },
  td: { color: "#cbd5e1", fontSize: 13, padding: "8px 12px", borderBottom: "1px solid #1e293b" },
  tr: { transition: "background 0.1s" },
  pageBtn: { background: "#334155", color: "#94a3b8", border: "none", padding: "6px 14px", borderRadius: 6, cursor: "pointer" },
};
