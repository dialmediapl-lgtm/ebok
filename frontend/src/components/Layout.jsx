import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Wifi,
  LayoutDashboard,
  FileText,
  Receipt,
  User,
  Bell,
  LogOut,
  ChevronRight,
} from "lucide-react";

export default function Layout() {
  const navigate = useNavigate();
  const storedUser = localStorage.getItem("ebok_user");
  const user = storedUser ? JSON.parse(storedUser) : null;

  const logout = async () => {
    const token = localStorage.getItem("ebok_token");

    try {
      if (token) {
        await fetch("http://192.168.50.5:8001/logout.php", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }
    } catch (e) {
      console.error(e);
    }

    localStorage.removeItem("ebok_logged");
    localStorage.removeItem("ebok_user");
    localStorage.removeItem("ebok_token");
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="brand-row">
            <div className="brand-icon">
              <Wifi size={22} />
            </div>
            <div>
              <div className="brand-kicker">Panel klienta</div>
              <div className="brand-title">eBOK Fiber</div>
            </div>
          </div>

          <div className="user-box">
            <div className="user-label">Zalogowano jako</div>
            <div className="user-name">
              {user ? `${user.name} ${user.lastname}` : "Brak danych"}
            </div>
            <div className="user-id">
              ID klienta: {user ? user.id : "-"}
            </div>
          </div>
        </div>

        <nav className="nav-menu">
          <NavItem
            to="/"
            label="Dashboard"
            icon={<LayoutDashboard size={18} />}
            end
          />
          <NavItem
            to="/invoices"
            label="Faktury"
            icon={<FileText size={18} />}
          />
          <NavItem
            to="/ledger"
            label="Rozliczenia"
            icon={<Receipt size={18} />}
          />
          <NavItem
            to="/profile"
            label="Profil"
            icon={<User size={18} />}
          />
        </nav>

        <div className="sidebar-help">
          <div className="help-card">
            <div className="help-title">Potrzebujesz pomocy?</div>
            <div className="help-text">Obsługa płatności i dokumentów w jednym miejscu.</div>
            <button className="help-button">Kontakt z BOK</button>
          </div>
        </div>

        <button className="logout-btn" onClick={logout}>
          <LogOut size={18} />
          Wyloguj
        </button>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <div className="topbar-kicker">Dzień dobry 👋</div>
            <h1>Witaj w swoim panelu klienta</h1>
            <p>Przegląd usług, faktur i rozliczeń w jednym miejscu.</p>
          </div>

          <button className="notify-btn">
            <Bell size={18} />
            Powiadomienia
          </button>
        </header>

        <Outlet />
      </main>
    </div>
  );
}

function NavItem({ to, label, icon, end = false }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
    >
      <span className="nav-left">
        {icon}
        {label}
      </span>
      <ChevronRight size={16} />
    </NavLink>
  );
}
