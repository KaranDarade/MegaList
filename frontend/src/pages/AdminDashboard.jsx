import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function AdminDashboard() {
  const [pendingUsers, setPendingUsers] = useState([]);
  const [rejectedUsers, setRejectedUsers] = useState([]);
  const [removedUsers, setRemovedUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [lastLogin, setLastLogin] = useState("");

  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  let isOGAdmin = false;
  let loggedInEmail = "";
  let loggedInName = "";
  let roleLabel = "User";

  if (token) {
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      isOGAdmin = payload.isOGAdmin === true;
      loggedInEmail = payload.email;
      loggedInName = payload.name;

      roleLabel = payload.isOGAdmin
        ? "OG Admin"
        : payload.role === "admin"
        ? "Admin"
        : "User";
    } catch {}
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  /* =========================
     FETCH DATA
  ========================= */
  const fetchAll = async () => {
    const [p, r, rm, a] = await Promise.all([
      fetch("http://localhost:5000/api/admin/pending-users", { headers }),
      fetch("http://localhost:5000/api/admin/rejected-users", { headers }),
      fetch("http://localhost:5000/api/admin/removed-users", { headers }),
      isOGAdmin
        ? fetch("http://localhost:5000/api/admin/users", { headers })
        : null,
    ]);

    if (p?.ok) setPendingUsers(await p.json());
    if (r?.ok) setRejectedUsers(await r.json());
    if (rm?.ok) setRemovedUsers(await rm.json());
    if (a?.ok) setAllUsers(await a.json());
  };

  /* =========================
     FETCH LAST LOGIN
  ========================= */
  const fetchLastLogin = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/auth/profile", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.lastLoginAt) {
        setLastLogin(new Date(data.lastLoginAt).toLocaleString());
      }
    } catch {}
  };

  useEffect(() => {
    fetchAll();
    fetchLastLogin();
  }, []);

  /* =========================
     ACTIONS
  ========================= */
  const approveUser = async (email) => {
    await fetch("http://localhost:5000/api/admin/approve-user", {
      method: "PATCH",
      headers,
      body: JSON.stringify({ email }),
    });
    fetchAll();
  };

  const rejectUser = async (email) => {
    if (!window.confirm("Reject this user?")) return;
    await fetch("http://localhost:5000/api/admin/reject-user", {
      method: "PATCH",
      headers,
      body: JSON.stringify({ email }),
    });
    fetchAll();
  };

  const promoteUser = async (email) => {
    await fetch("http://localhost:5000/api/admin/promote", {
      method: "PATCH",
      headers,
      body: JSON.stringify({ email }),
    });
    fetchAll();
  };

  const demoteAdmin = async (email) => {
    if (!window.confirm("Demote this admin?")) return;
    await fetch("http://localhost:5000/api/admin/demote", {
      method: "PATCH",
      headers,
      body: JSON.stringify({ email }),
    });
    fetchAll();
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  /* =========================
     UI
  ========================= */
  return (
    <div style={styles.container}>
      {/* 🔝 TOP BAR */}
      <div style={styles.topBar}>
        <div
          style={styles.userBadge}
          onClick={() => navigate("/profile")}
          title="Open profile"
        >
          👤 <strong>{loggedInName}</strong> ({roleLabel})
          {lastLogin && (
            <div style={styles.lastLogin}>
              Last login: {lastLogin}
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: "10px" }}>
          <button onClick={() => navigate("/")}>Go to Mega List</button>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </div>

      <h1 style={styles.heading}>Admin Dashboard</h1>

      {/* ================= PENDING ================= */}
      <Section title="Pending Users">
        <Table
          headers={["#", "Name", "Email", "Action"]}
          rows={pendingUsers.map((u, i) => [
            i + 1,
            u.name,
            u.email,
            <>
              <button onClick={() => approveUser(u.email)}>Approve</button>
              <button
                onClick={() => rejectUser(u.email)}
                style={styles.reject}
              >
                Reject
              </button>
            </>,
          ])}
        />
      </Section>

      {/* ================= ADMIN HIERARCHY ================= */}
      {isOGAdmin && (
        <Section title="Admin Hierarchy">
          <Table
            headers={["#", "Name", "Email", "Role", "Promote", "Demote"]}
            rows={allUsers
              .filter(
                (u) =>
                  u.isVerified &&
                  u.isApprovedByAdmin &&
                  !u.isRejected &&
                  !u.isRemovedFromMegaList
              )
              .map((u, i) => [
                i + 1,
                u.name,
                u.email,
                u.isOGAdmin
                  ? "OG Admin"
                  : u.role === "admin"
                  ? "Admin"
                  : "User",
                u.role === "user" ? (
                  <button onClick={() => promoteUser(u.email)}>
                    Promote
                  </button>
                ) : (
                  <button disabled style={styles.disabledBtn}>
                    Promote
                  </button>
                ),
                u.role === "admin" &&
                !u.isOGAdmin &&
                u.email !== loggedInEmail ? (
                  <button onClick={() => demoteAdmin(u.email)}>
                    Demote
                  </button>
                ) : (
                  <button disabled style={styles.disabledBtn}>
                    Demote
                  </button>
                ),
              ])}
          />
        </Section>
      )}

      {/* ================= REMOVED ================= */}
      <Section title="Removed from Mega List">
        <Table
          headers={["#", "Name", "Email"]}
          rows={removedUsers.map((u, i) => [i + 1, u.name, u.email])}
        />
      </Section>

      {/* ================= REJECTED ================= */}
      <Section title="Rejected Users">
        <Table
          headers={["#", "Name", "Email"]}
          rows={rejectedUsers.map((u, i) => [i + 1, u.name, u.email])}
        />
      </Section>
    </div>
  );
}

/* =========================
   REUSABLE
========================= */

const Section = ({ title, children }) => (
  <div style={styles.card}>
    <h2 style={styles.sectionTitle}>{title}</h2>
    {children}
  </div>
);

const Table = ({ headers, rows }) => (
  <table style={styles.table}>
    <thead>
      <tr>
        {headers.map((h) => (
          <th key={h} style={styles.th}>
            {h}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.length === 0 ? (
        <tr>
          <td colSpan={headers.length} style={styles.empty}>
            No data
          </td>
        </tr>
      ) : (
        rows.map((row, i) => (
          <tr key={i}>
            {row.map((cell, j) => (
              <td key={j} style={styles.td}>
                {cell}
              </td>
            ))}
          </tr>
        ))
      )}
    </tbody>
  </table>
);

/* =========================
   STYLES
========================= */

const styles = {
  container: { maxWidth: "1100px", margin: "0 auto", padding: "30px" },
  topBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "10px",
  },
  userBadge: {
    background: "#f4f6f8",
    padding: "8px 14px",
    borderRadius: "20px",
    fontSize: "14px",
    cursor: "pointer",
  },
  lastLogin: {
    fontSize: "11px",
    color: "#666",
    marginTop: "2px",
  },
  heading: { textAlign: "center", margin: "20px 0 40px" },
  sectionTitle: { textAlign: "center", marginBottom: "15px" },
  card: {
    background: "#fff",
    padding: "20px",
    marginBottom: "30px",
    borderRadius: "8px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
  },
  table: { width: "100%", borderCollapse: "collapse" },
  th: {
    border: "1px solid #ddd",
    padding: "12px",
    backgroundColor: "#f4f6f8",
    textAlign: "center",
  },
  td: { border: "1px solid #ddd", padding: "12px", textAlign: "center" },
  empty: { padding: "20px", textAlign: "center", color: "#777" },
  reject: { color: "red", marginLeft: "8px" },
  disabledBtn: { opacity: 0.5, cursor: "not-allowed" },
};

export default AdminDashboard;
