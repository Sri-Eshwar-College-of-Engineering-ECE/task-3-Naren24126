import { Link, useLocation } from "react-router-dom";

const links = [
  { to: "/", label: "Dashboard" },
  { to: "/transactions", label: "Transactions" },
  { to: "/accounts", label: "Accounts" },
  { to: "/performance", label: "Performance" },
];

export default function Navbar() {
  const { pathname } = useLocation();
  return (
    <nav style={styles.nav}>
      <span style={styles.brand}>⚡ HPTDB</span>
      <div style={styles.links}>
        {links.map((l) => (
          <Link key={l.to} to={l.to} style={{ ...styles.link, ...(pathname === l.to ? styles.active : {}) }}>
            {l.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

const styles = {
  nav: { background: "#0f172a", padding: "12px 24px", display: "flex", alignItems: "center", gap: 32, position: "sticky", top: 0, zIndex: 100 },
  brand: { color: "#38bdf8", fontWeight: 700, fontSize: 20, letterSpacing: 1 },
  links: { display: "flex", gap: 20 },
  link: { color: "#94a3b8", textDecoration: "none", fontSize: 14, fontWeight: 500 },
  active: { color: "#38bdf8", borderBottom: "2px solid #38bdf8", paddingBottom: 2 },
};
