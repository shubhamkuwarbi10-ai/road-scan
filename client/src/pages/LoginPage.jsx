import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../utils/api";

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    try {
      setSubmitting(true);
      const data = await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });

      login(data.token, data.user);
      setSuccess("Logged in successfully. Redirecting...");
      setTimeout(() => navigate("/"), 450);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="auth-page container">
      <div className="auth-card">
        <aside className="auth-panel">
          <div className="panel-brand">Road<span>Scan</span></div>
          <h2>Report. Vote.<br /><span>Resolve.</span></h2>
          <p>Drive faster civic response by reporting and validating road hazards together.</p>
          <ul>
            <li><strong>◎</strong>Pin exact locations</li>
            <li><strong>◈</strong>Track resolutions</li>
            <li><strong>▲</strong>Community voting</li>
          </ul>
          <small>Trusted by 2,400+ citizens across Delhi NCR</small>
        </aside>

        <div className="auth-form-wrap">
          <h3>Welcome back</h3>
          <p>New here? <Link to="/register">Create account</Link></p>

          {success && <div className="form-banner success">{success}</div>}
          {error && <div className="form-banner error">{error}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <label>
              Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label>
              Password
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            <a className="forgot-link" href="#">Forgot password?</a>
            <button type="submit" className="btn btn-primary full" disabled={submitting}>
              {submitting ? "Logging in..." : "Log in to RoadScan"}
            </button>
          </form>

          <div className="divider">or continue with</div>
          <button type="button" className="btn btn-oauth full">Continue with Google</button>
        </div>
      </div>
    </section>
  );
}

export default LoginPage;
