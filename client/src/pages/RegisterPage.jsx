import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../utils/api";

function RegisterPage() {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    role: "citizen"
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  function setField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    try {
      setSubmitting(true);
      const data = await apiRequest("/api/auth/register", {
        method: "POST",
        body: JSON.stringify(form)
      });

      login(data.token, data.user);
      navigate("/");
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
          <h2>Your city<br />needs you.</h2>
          <p>Every report helps map urban risk and prioritize maintenance where it matters most.</p>
          <ul>
            <li><strong>◉</strong>Free forever</li>
            <li><strong>◇</strong>Citizen or authority</li>
            <li><strong>★</strong>Earn impact points</li>
          </ul>
        </aside>

        <div className="auth-form-wrap">
          <h3>Create your account</h3>
          <p>Already registered? <Link to="/login">Log in</Link></p>

          {error && <div className="form-banner error">{error}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="input-grid">
              <label>
                First name
                <input type="text" value={form.firstName} onChange={(e) => setField("firstName", e.target.value)} required />
              </label>
              <label>
                Last name
                <input type="text" value={form.lastName} onChange={(e) => setField("lastName", e.target.value)} required />
              </label>
            </div>
            <label>
              Email
              <input type="email" value={form.email} onChange={(e) => setField("email", e.target.value)} required />
            </label>
            <label>
              Password
              <input type="password" value={form.password} onChange={(e) => setField("password", e.target.value)} required minLength={6} />
            </label>

            <div className="role-tiles">
              <button type="button" className={form.role === "citizen" ? "active" : ""} onClick={() => setField("role", "citizen")}>Citizen</button>
              <button type="button" className={form.role === "authority" ? "active" : ""} onClick={() => setField("role", "authority")}>Municipal officer</button>
            </div>

            <button type="submit" className="btn btn-primary full" disabled={submitting}>
              {submitting ? "Creating..." : "Create account"}
            </button>
          </form>

          <div className="divider">or continue with</div>
          <button type="button" className="btn btn-oauth full">Continue with Google</button>
        </div>
      </div>
    </section>
  );
}

export default RegisterPage;
