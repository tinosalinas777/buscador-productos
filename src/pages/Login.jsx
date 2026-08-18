import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) {
      // Mismo criterio que en AlmacénExpress: si Supabase no está
      // configurado, decilo explícito en vez de "contraseña incorrecta".
      setError(
        error.message === "Supabase no está configurado."
          ? "Supabase no está configurado en este entorno (falta el .env con VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY)."
          : "Email o contraseña incorrectos.",
      );
      return;
    }
    navigate("/");
  };

  return (
    <div className="login-screen">
      <form className="login-card" onSubmit={handleSubmit}>
        <p className="eyebrow">Acceso privado</p>
        <h1>Investigar Rotación</h1>
        <p className="sub">Iniciá sesión para usar la herramienta.</p>

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
        />

        <label htmlFor="password">Contraseña</label>
        <input
          id="password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />

        {error && <p className="error-text">{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? "Ingresando…" : "Ingresar"}
        </button>
      </form>
    </div>
  );
}
