import { useState } from "react";
import { Link } from "react-router-dom";

function VerifyOtp() {
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [isVerifiedSuccess, setIsVerifiedSuccess] = useState(false);

  const sendOtp = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/auth/send-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setOtpSent(true);
        setMessage("OTP sent to your email");
      } else {
        setMessage(data.message || "Failed to send OTP");
      }
    } catch {
      setMessage("Server error while sending OTP");
    }
  };

  const verifyOtp = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch("http://localhost:5000/api/auth/verify-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, otp }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage(
          "Email verified successfully. Waiting for admin approval."
        );
        setIsVerifiedSuccess(true);
      } else {
        setMessage(data.message || "OTP verification failed");
      }
    } catch {
      setMessage("Server error while verifying OTP");
    }
  };

  return (
    <div style={styles.container}>
      <h2>Verify Email</h2>

      <input
        type="email"
        placeholder="Email Address"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        style={styles.input}
      />

      {!otpSent && (
        <button onClick={sendOtp} style={styles.button}>
          Send OTP
        </button>
      )}

      {otpSent && !isVerifiedSuccess && (
        <form onSubmit={verifyOtp} style={styles.form}>
          <input
            type="text"
            placeholder="Enter OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            style={styles.input}
          />

          <button type="submit" style={styles.button}>
            Verify OTP
          </button>
        </form>
      )}

      {message && <p>{message}</p>}

      {/* ✅ Login link after successful verification */}
      {isVerifiedSuccess && (
        <p style={{ marginTop: "15px" }}>
          Your email is verified.{" "}
          <Link to="/login">Click here to login</Link>
        </p>
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "400px",
    margin: "50px auto",
    padding: "20px",
    border: "1px solid #ddd",
    borderRadius: "6px",
  },
  form: {
    marginTop: "15px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  input: {
    padding: "10px",
    fontSize: "16px",
    marginBottom: "10px",
  },
  button: {
    padding: "10px",
    fontSize: "16px",
    cursor: "pointer",
  },
};

export default VerifyOtp;
