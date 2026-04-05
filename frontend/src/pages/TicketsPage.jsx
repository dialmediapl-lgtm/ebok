const tickets = [
  {
    id: "#4512",
    subject: "Spadki prędkości wieczorem",
    date: "03.04.2026",
    status: "W trakcie",
    message: "Zgłoszenie zostało przekazane do działu technicznego.",
  },
  {
    id: "#4488",
    subject: "Zmiana hasła do Wi-Fi",
    date: "28.03.2026",
    status: "Zamknięte",
    message: "Hasło zostało zmienione i potwierdzone.",
  },
];

export default function TicketsPage() {
  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h3>Zgłoszenia</h3>
          <p>Historia spraw i kontaktu z Biurem Obsługi Klienta</p>
        </div>
        <button className="dark-btn">Nowe zgłoszenie</button>
      </div>

      <div className="stack">
        {tickets.map((ticket) => (
          <div key={ticket.id} className="ticket-box">
            <div className="ticket-top">
              <div>
                <div className="row-title">{ticket.id}</div>
                <div className="row-subtitle">{ticket.subject}</div>
              </div>
              <span className={`badge ${ticket.status === "Zamknięte" ? "success" : "info"}`}>
                {ticket.status}
              </span>
            </div>
            <div className="ticket-date">Data: {ticket.date}</div>
            <p className="ticket-message">{ticket.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}