import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function Profile() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    name: "",
    bio: "",
    country: "",
    avatar: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  /* =========================
     FETCH PROFILE
  ========================= */
  const fetchProfile = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/auth/profile", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to load profile");
        return;
      }

      setProfile(data);
      setForm({
        name: data.name || "",
        bio: data.bio || "",
        country: data.country || "",
        avatar: data.avatar || "",
      });
    } catch {
      setError("Server error");
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  /* =========================
     UPDATE PROFILE
  ========================= */
  const updateProfile = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      const res = await fetch("http://localhost:5000/api/auth/profile", {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Update failed");
        return;
      }

      setMessage("Profile updated successfully");
      fetchProfile(); // ✅ re-fetch canonical data
    } catch {
      setError("Server error");
    }
  };

  if (!profile) {
    return <p style={{ textAlign: "center" }}>Loading profile…</p>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.topBar}>
        <button onClick={() => navigate("/")}>← Back</button>
      </div>

      <h1 style={styles.heading}>My Profile</h1>

      {error && <p style={styles.error}>{error}</p>}
      {message && <p style={styles.success}>{message}</p>}

      <div style={styles.card}>
        <img
          src={form.avatar || "https://i.pravatar.cc/150"}
          alt="avatar"
          style={styles.avatar}
        />

        <p><strong>Email:</strong> {profile.email}</p>
        <p>
          <strong>Role:</strong>{" "}
          {profile.isOGAdmin ? "OG Admin" : profile.role}
        </p>
        <p>
          <strong>Joined:</strong>{" "}
          {new Date(profile.createdAt).toLocaleString()}
        </p>

        <form onSubmit={updateProfile} style={styles.form}>
          <input
            type="text"
            placeholder="Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />

          <input
            type="text"
            placeholder="Country"
            value={form.country}
            onChange={(e) => setForm({ ...form, country: e.target.value })}
          />

          <input
            type="text"
            placeholder="Avatar URL"
            value={form.avatar}
            onChange={(e) => setForm({ ...form, avatar: e.target.value })}
          />

          <textarea
            placeholder="Bio"
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />

          <button type="submit">Save Changes</button>
        </form>
      </div>
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "600px",
    margin: "0 auto",
    padding: "30px",
    fontFamily: "Segoe UI, sans-serif",
  },
  topBar: { marginBottom: "10px" },
  heading: { textAlign: "center", marginBottom: "20px" },
  card: {
    background: "#fff",
    padding: "25px",
    borderRadius: "8px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
    textAlign: "center",
  },
  avatar: {
    width: "120px",
    height: "120px",
    borderRadius: "50%",
    marginBottom: "15px",
    objectFit: "cover",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    marginTop: "15px",
  },
  error: { color: "red", textAlign: "center" },
  success: { color: "green", textAlign: "center" },
};

export default Profile;
