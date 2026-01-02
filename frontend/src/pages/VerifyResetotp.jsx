import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";

function VerifyResetOtp() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const email = state?.email;

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!email) return <p style={{ textAlign: "center" }}>Invalid access</p>;

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(
        "http://localhost:5000/api/auth/verify-reset-otp",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, otp }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Invalid OTP");
        setLoading(false);
        return;
      }

      navigate("/reset-password", { state: { email } });
    } catch {
      setError("Server error");
      setLoading(false);
    }
  };

  return (
    <div style={styles.container}>
      <h2>Verify OTP</h2>
      <p style={styles.subtitle}>Check your email for the 6-digit OTP</p>

      {error && <p style={styles.error}>{error}</p>}

      <form onSubmit={handleVerify} style={styles.form}>
        <input
          type="text"
          placeholder="Enter OTP"
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          required
        />

        <button type="submit" disabled={loading}>
          {loading ? "Verifying..." : "Verify OTP"}
        </button>
      </form>
    </div>
  );
}

const styles = {
  container: { maxWidth: "400px", margin: "60px auto", textAlign: "center" },
  subtitle: { color: "#666", fontSize: "14px" },
  form: { display: "flex", flexDirection: "column", gap: "12px", marginTop: "20px" },
  error: { color: "red" },
};

export default VerifyResetOtp;
