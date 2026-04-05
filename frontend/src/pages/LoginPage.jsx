import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Wifi } from "lucide-react";

export default function LoginPage() {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!login || !password) {
      alert("Wpisz ID klienta i PIN");
      return;
    }

    setLoading(true);

    try {
      const res = await axios.post("http://192.168.50.5:8001/login.php", {
        login,
        password,
      });

      localStorage.setItem("ebok_token", res.data.token);
      localStorage.setItem("ebok_user", JSON.stringify(res.data.user));
      localStorage.setItem("ebok_logged", "1");

      navigate("/");
    } catch (err) {
      console.error(err);
      alert("Nie udało się zalogować");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <Wifi size={28} />
        </div>
        <div className="login-kicker">Nowoczesny panel klienta</div>
        <h1>Zaloguj się do eBOK</h1>
        <p>Użyj ID klienta i PIN-u.</p>

        <form onSubmit={handleLogin} className="login-form">
          <label>ID klienta</label>
          <input
            type="text"
            placeholder="np. 1"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
          />

          <label>PIN</label>
          <input
            type="password"
            placeholder="Wpisz PIN"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <button type="submit" disabled={loading}>
            {loading ? "Logowanie..." : "Zaloguj się"}
          </button>
        </form>
      </div>
    </div>
  );
}
