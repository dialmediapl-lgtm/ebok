import { useEffect, useState } from "react";
import axios from "axios";
import {
  Wallet,
  User,
  FileText,
  ShieldCheck,
  CircleDollarSign,
  Receipt,
} from "lucide-react";

export default function DashboardPage() {
  const [user, setUser] = useState(null);
  const [summary, setSummary] = useState(null);
  const [invoiceDocs, setInvoiceDocs] = useState([]);
  const [settlementDocs, setSettlementDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("ebok_user");
    const token = localStorage.getItem("ebok_token");
    const parsedUser = storedUser ? JSON.parse(storedUser) : null;

    setUser(parsedUser);

    if (!token) {
      setLoading(false);
      return;
    }

    Promise.all([
      axios.get("http://192.168.50.5:8001/dashboard_summary.php", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }),
      axios.get("http://192.168.50.5:8001/invoice_amounts.php?status=all&kind=invoice", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }),
      axios.get("http://192.168.50.5:8001/invoice_amounts.php?status=all&kind=settlement", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }),
    ])
      .then(([summaryRes, invoiceRes, settlementRes]) => {
        setSummary(summaryRes.data || null);

        const invoices = Array.isArray(invoiceRes.data) ? invoiceRes.data : [];
        const settlements = Array.isArray(settlementRes.data) ? settlementRes.data : [];

        setInvoiceDocs(Array.from(new Map(invoices.map((item) => [item.id, item])).values()));
        setSettlementDocs(Array.from(new Map(settlements.map((item) => [item.id, item])).values()));
        setLoading(false);
      })
      .catch((err) => {
        console.error("Błąd dashboard:", err);
        setLoading(false);
      });
  }, []);

  const lastInvoice = summary?.last_invoice || null;

  return (
    <div className="content-grid">
      <section className="stats-grid">
        <StatCard
          title="Klient"
          value={user ? `${user.name} ${user.lastname}` : "-"}
          subtitle={user ? `ID klienta: ${user.id}` : "Brak danych"}
          icon={<User size={22} />}
          tone="info"
        />

        <StatCard
          title="Saldo"
          value={summary ? `${Number(summary.balance).toFixed(2)} zł` : "-"}
          subtitle="Aktualne saldo klienta"
          icon={<Wallet size={22} />}
          tone="danger"
        />

        <StatCard
          title="Faktury opłacone"
          value={summary ? String(summary.invoice_paid) : "-"}
          subtitle="Liczone z documents"
          icon={<ShieldCheck size={22} />}
          tone="success"
        />

        <StatCard
          title="Faktury do zapłaty"
          value={summary ? String(summary.invoice_unpaid) : "-"}
          subtitle="Liczone z documents"
          icon={<CircleDollarSign size={22} />}
          tone="danger"
        />
      </section>

      <section className="two-col">
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Podstawowe informacje</h3>
              <p>Dane klienta po zalogowaniu</p>
            </div>
          </div>

          <div className="profile-grid">
            <div className="profile-item">
              <span>ID klienta</span>
              <strong>{user ? user.id : "-"}</strong>
            </div>
            <div className="profile-item">
              <span>Imię</span>
              <strong>{user ? user.name : "-"}</strong>
            </div>
            <div className="profile-item">
              <span>Nazwisko</span>
              <strong>{user ? user.lastname : "-"}</strong>
            </div>
            <div className="profile-item">
              <span>E-mail</span>
              <strong>{user ? user.email : "-"}</strong>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Ostatnia faktura</h3>
              <p>Najświeższy dokument typu faktura</p>
            </div>
          </div>

          {loading && <p>Ładowanie...</p>}

          {!loading && !lastInvoice && <p>Brak faktur.</p>}

          {!loading && lastInvoice && (
            <div className="list-row">
              <div>
                <div className="row-title">{lastInvoice.number}</div>
                <div className="row-subtitle">
                  {lastInvoice.date} • {Number(lastInvoice.amount).toFixed(2)} zł • Typ {lastInvoice.type}
                </div>
              </div>

              <div className="row-right">
                <span
                  className={`badge ${
                    lastInvoice.status === "Opłacona" ? "success" : "warning"
                  }`}
                >
                  {lastInvoice.status}
                </span>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="two-col">
        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Ostatnie faktury</h3>
              <p>Tylko dokumenty typu faktura</p>
            </div>
          </div>

          {loading && <p>Ładowanie...</p>}
          {!loading && invoiceDocs.length === 0 && <p>Brak faktur do wyświetlenia.</p>}

          {!loading && invoiceDocs.length > 0 && (
            <div className="stack">
              {invoiceDocs.slice(0, 5).map((invoice) => (
                <div key={invoice.id} className="list-row">
                  <div>
                    <div className="row-title">{invoice.number}</div>
                    <div className="row-subtitle">
                      {invoice.date} • {Number(invoice.amount).toFixed(2)} zł
                    </div>
                  </div>

                  <div className="row-right">
                    <span
                      className={`badge ${
                        invoice.status === "Opłacona" ? "success" : "warning"
                      }`}
                    >
                      {invoice.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Ostatnie rozliczenia</h3>
              <p>Dokumenty typu rozliczenie</p>
            </div>
          </div>

          {loading && <p>Ładowanie...</p>}
          {!loading && settlementDocs.length === 0 && <p>Brak rozliczeń do wyświetlenia.</p>}

          {!loading && settlementDocs.length > 0 && (
            <div className="stack">
              {settlementDocs.slice(0, 5).map((item) => (
                <div key={item.id} className="list-row">
                  <div>
                    <div className="row-title">
                      <Receipt size={16} style={{ verticalAlign: "middle", marginRight: 6 }} />
                      {item.number}
                    </div>
                    <div className="row-subtitle">
                      {item.date} • {Number(item.amount).toFixed(2)} zł
                    </div>
                  </div>

                  <div className="row-right">
                    <span
                      className={`badge ${
                        item.status === "Opłacona" ? "success" : "warning"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function StatCard({ title, value, subtitle, icon, tone }) {
  return (
    <div className={`stat-card ${tone}`}>
      <div className="stat-top">
        <div>
          <div className="stat-title">{title}</div>
          <div className="stat-value">{value}</div>
          <div className="stat-subtitle">{subtitle}</div>
        </div>
        <div className="stat-icon">{icon}</div>
      </div>
    </div>
  );
}
