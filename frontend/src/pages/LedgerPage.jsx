import { useEffect, useState } from "react";
import axios from "axios";

export default function LedgerPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("ebok_token");

    axios
      .get("http://192.168.50.5:8001/ledger.php", {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setRows(res.data || []);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, []);

  const money = (val, plus = false) => {
    if (!val) return "-";
    const v = Number(val);
    return `${plus && v > 0 ? "+" : ""}${v.toFixed(2)} zł`;
  };

  if (loading) return <div className="panel">Ładowanie...</div>;

  return (
    <div className="panel">
      <h3>Rozliczenia</h3>

      <div className="ledger-table">
        <div className="ledger-header">
          <div>Data</div>
          <div>Płatność</div>
          <div>Użytkownik</div>
          <div>Zobowiązanie</div>
          <div>Przychód</div>
          <div>Rozchód</div>
          <div>Po</div>
          <div>Opis</div>
        </div>

        {rows.map((row) => (
          <div className="ledger-row" key={row.id}>
            <div>{row.date}</div>
            <div>{row.payment_date || "-"}</div>
            <div>{row.user}</div>

            <div className="red">{money(row.obligation)}</div>
            <div className="green">{money(row.income, true)}</div>
            <div>{money(row.expense)}</div>

            <div className={row.balance_after < 0 ? "red" : ""}>
              {money(row.balance_after)}
            </div>

            <div>{row.description}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
