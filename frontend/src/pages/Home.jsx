import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function Home() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const USERS_PER_PAGE = 5;

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  let isAdmin = false;
  let isOGAdmin = false;
  let loggedInEmail = "";
  let loggedInName = "";
  let roleLabel = "User";

  if (token) {
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      isAdmin = payload.role === "admin";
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

  /* =========================
     FETCH USERS
  ========================= */
  const fetchUsers = async (query = "") => {
    try {
      const res = await fetch(
        `http://localhost:5000/api/users/approved${query}`
      );
      const data = await res.json();
      if (!res.ok) return setError(data.message);
      setUsers(data);
    } catch {
      setError("Server error");
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  /* =========================
     ACTIONS
  ========================= */
  const handleLogout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  const applyDateFilter = () => {
    let query = "";
    if (fromDate || toDate) query = `?from=${fromDate}&to=${toDate}`;
    setCurrentPage(1);
    fetchUsers(query);
  };

  const removeUser = async (email) => {
    if (!window.confirm("Remove user from Mega List?")) return;

    const res = await fetch("http://localhost:5000/api/admin/remove-user", {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email }),
    });

    const data = await res.json();
    if (res.ok) {
      setMessage(data.message);
      fetchUsers();
    } else {
      setError(data.message);
    }
  };

  /* =========================
     FILTERING & PAGINATION
  ========================= */
  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredUsers.length / USERS_PER_PAGE);
  const startIndex = (currentPage - 1) * USERS_PER_PAGE;
  const currentUsers = filteredUsers.slice(
    startIndex,
    startIndex + USERS_PER_PAGE
  );

  /* =========================
     UI
  ========================= */
  return (
    <div style={styles.container}>
      <div style={styles.topBar}>
        {/* 👤 CLICKABLE USER BADGE */}
        <div
          style={styles.userBadge}
          onClick={() => navigate("/profile")}
          title="Open profile"
        >
          👤 <strong>{loggedInName}</strong> ({roleLabel})
        </div>

        <div style={{ display: "flex", gap: "10px" }}>
          {(isAdmin || isOGAdmin) && (
            <button onClick={() => navigate("/admin")}>
              Admin Dashboard
            </button>
          )}
          <button onClick={handleLogout}>Logout</button>
        </div>
      </div>

      <h1 style={styles.heading}>Mega List</h1>

      {error && <p style={styles.error}>{error}</p>}
      {message && <p style={styles.success}>{message}</p>}

      <div style={styles.card}>
        <div style={styles.filters}>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
          <button onClick={applyDateFilter}>Filter</button>
        </div>

        <input
          type="text"
          placeholder="Search name or email"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setCurrentPage(1);
          }}
          style={styles.search}
        />

        <table style={styles.table}>
          <thead>
            <tr>
              {["#", "Name", "Email", "Role", isAdmin ? "Action" : null]
                .filter(Boolean)
                .map((h) => (
                  <th key={h} style={styles.th}>
                    {h}
                  </th>
                ))}
            </tr>
          </thead>
          <tbody>
            {currentUsers.map((u, i) => (
              <tr key={u.email}>
                <td style={styles.td}>{startIndex + i + 1}</td>
                <td style={styles.td}>{u.name}</td>
                <td style={styles.td}>{u.email}</td>
                <td style={styles.td}>
                  {u.isOGAdmin
                    ? "OG Admin"
                    : u.role === "admin"
                    ? "Admin"
                    : "User"}
                </td>
                {isAdmin && (
                  <td style={styles.td}>
                    {!u.isOGAdmin &&
                    u.role !== "admin" &&
                    u.email !== loggedInEmail ? (
                      <button
                        onClick={() => removeUser(u.email)}
                        style={styles.remove}
                      >
                        Remove
                      </button>
                    ) : (
                      <span style={{ opacity: 0.6 }}>Protected</span>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const styles = {
  container: { maxWidth: "1100px", margin: "0 auto", padding: "30px" },
  topBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  userBadge: {
    background: "#f4f6f8",
    padding: "8px 14px",
    borderRadius: "20px",
    fontSize: "14px",
    cursor: "pointer",
  },
  heading: { textAlign: "center", margin: "30px 0" },
  card: { background: "#fff", padding: "20px", borderRadius: "8px" },
  filters: { display: "flex", gap: "10px", marginBottom: "15px" },
  search: { marginBottom: "15px", padding: "8px", width: "100%" },
  table: { width: "100%", borderCollapse: "collapse" },
  th: { border: "1px solid #ddd", padding: "12px", background: "#f4f6f8" },
  td: { border: "1px solid #ddd", padding: "12px", textAlign: "center" },
  remove: { color: "red" },
  error: { color: "red", textAlign: "center" },
  success: { color: "green", textAlign: "center" },
};

export default Home;
