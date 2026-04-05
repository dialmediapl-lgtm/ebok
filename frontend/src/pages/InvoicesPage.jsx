import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  CalendarDays,
  ArrowRight,
  CheckCircle2,
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

export default function InvoicesPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sortMode, setSortMode] = useState("date_desc");
  const [details, setDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const perPage = 12;

  useEffect(() => {
    const token = localStorage.getItem("ebok_token");

    if (!token) {
      setError("Brak tokenu logowania");
      setLoading(false);
      return;
    }

    axios
      .get("http://192.168.50.5:8001/ledger.php", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .then((res) => {
        const data = Array.isArray(res.data) ? res.data : [];
        setRows(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Błąd pobierania rozliczeń:", err);
        setError("Nie udało się pobrać rozliczeń z API.");
        setLoading(false);
      });
  }, []);

  const filteredRows = useMemo(() => {
    let data = [...rows];

    const query = search.trim().toLowerCase();
    if (query) {
      data = data.filter((row) => {
        return (
          String(row.description || "").toLowerCase().includes(query) ||
          String(row.document_number || "").toLowerCase().includes(query) ||
          String(row.date || "").toLowerCase().includes(query)
        );
      });
    }

    data.sort((a, b) => {
      if (sortMode === "date_desc") return String(b.date).localeCompare(String(a.date));
      if (sortMode === "date_asc") return String(a.date).localeCompare(String(b.date));
      if (sortMode === "balance_desc") return Number(b.balance_after) - Number(a.balance_after);
      if (sortMode === "balance_asc") return Number(a.balance_after) - Number(b.balance_after);
      return 0;
    });

    return data;
  }, [rows, search, sortMode]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / perPage));

  const paginatedRows = useMemo(() => {
    const start = (page - 1) * perPage;
    return filteredRows.slice(start, start + perPage);
  }, [filteredRows, page]);

  const pageStart = filteredRows.length === 0 ? 0 : (page - 1) * perPage + 1;
  const pageEnd = Math.min(page * perPage, filteredRows.length);

  useEffect(() => {
    setPage(1);
  }, [search, sortMode]);

  const money = (value, plus = false) => {
    if (value === null || value === undefined) return "-";
    const num = Number(value);
    const sign = plus && num > 0 ? "+" : "";
    return `${sign}${num.toFixed(2)} zł`;
  };

  const openDetails = async (row) => {
    if (!row.docid) {
      alert("Ten wpis nie ma powiązanego dokumentu.");
      return;
    }

    const token = localStorage.getItem("ebok_token");
    setDetailsLoading(true);

    try {
      const res = await axios.get(
        `http://192.168.50.5:8001/document_details.php?docid=${row.docid}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setDetails(res.data);
    } catch (err) {
      console.error(err);
      alert("Nie udało się pobrać szczegółów dokumentu.");
    } finally {
      setDetailsLoading(false);
    }
  };

  return (
    <div className="content-grid">
      <section className="panel soft-panel">
        <div className="panel-head">
          <div>
            <h3>Rozliczenia</h3>
            <p>Historia faktur i wpłat w czytelnej formie</p>
          </div>
        </div>

        <div className="invoice-toolbar invoice-toolbar-secondary">
          <div className="invoice-search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Szukaj po numerze, opisie, dacie..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="invoice-sort-box">
            <ArrowUpDown size={16} />
            <select value={sortMode} onChange={(e) => setSortMode(e.target.value)}>
              <option value="date_desc">Najnowsze</option>
              <option value="date_asc">Najstarsze</option>
              <option value="balance_desc">Saldo malejąco</option>
              <option value="balance_asc">Saldo rosnąco</option>
            </select>
          </div>
        </div>
      </section>

      {loading && (
        <section className="panel soft-panel">
          <p>Ładowanie danych...</p>
        </section>
      )}

      {error && (
        <section className="panel soft-panel">
          <p style={{ color: "red" }}>{error}</p>
        </section>
      )}

      {!loading && !error && filteredRows.length === 0 && (
        <section className="panel soft-panel">
          <p>Brak wpisów do wyświetlenia.</p>
        </section>
      )}

      {!loading && !error && filteredRows.length > 0 && (
        <>
          <section className="panel soft-panel">
            <div className="docs-header-row">
              <div>
                <h3 className="docs-header-title">Historia rozliczeń</h3>
                <p className="docs-header-subtitle">
                  Pokazano {pageStart}-{pageEnd} z {filteredRows.length}
                </p>
              </div>
              <div className="docs-count-box">
                <span>Na stronie</span>
                <strong>{perPage}</strong>
              </div>
            </div>

            <div className="ledger-list">
              {paginatedRows.map((row) => (
                <article key={row.id} className="ledger-card">
                  <div className="ledger-date-col">
                    <div className="ledger-date-main">{row.date}</div>
                    <div className="ledger-date-sub">
                      {row.payment_date ? `Płatność: ${row.payment_date}` : "—"}
                    </div>
                  </div>

                  <div className="ledger-middle-col">
                    <div className="ledger-description">
                      {row.description}
                    </div>
                    <div className="ledger-tags">
                      <span className="ledger-tag">
                        <CalendarDays size={13} />
                        {row.document_number || "Brak numeru"}
                      </span>
                      <span className="ledger-tag">{row.user || "-"}</span>
                    </div>
                  </div>

                  <div className="ledger-values-col">
                    <div className="ledger-value-grid">
                      <div>
                        <span>Zobowiązanie</span>
                        <strong>{money(row.obligation)}</strong>
                      </div>
                      <div>
                        <span>Przychód</span>
                        <strong className="value-positive">{money(row.income, true)}</strong>
                      </div>
                      <div>
                        <span>Rozchód</span>
                        <strong className="value-negative">{money(row.expense)}</strong>
                      </div>
                      <div>
                        <span>Po</span>
                        <strong>{money(row.balance_after)}</strong>
                      </div>
                    </div>

                    <div className="ledger-actions">
                      {!row.document_status || row.document_status === "Opłacona" ? (
                        <button className="invoice-paid-btn" onClick={() => openDetails(row)}>
                          <CheckCircle2 size={16} />
                          Szczegóły
                        </button>
                      ) : (
                        <>
                          <button
                            className="invoice-primary-btn"
                            onClick={() => alert(`Tu podłączymy płatność dla ${row.document_number}`)}
                          >
                            <ArrowRight size={16} />
                            Zapłać
                          </button>
                          <button
                            className="invoice-secondary-btn"
                            onClick={() => openDetails(row)}
                          >
                            Szczegóły
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="panel soft-panel">
            <div className="pagination-bar">
              <button
                className="ghost-btn"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                <ChevronLeft size={16} />
                Poprzednia
              </button>

              <div className="pagination-pages">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .slice(Math.max(0, page - 3), Math.min(totalPages, page + 2))
                  .map((pageNumber) => (
                    <button
                      key={pageNumber}
                      className={
                        pageNumber === page ? "pagination-page active" : "pagination-page"
                      }
                      onClick={() => setPage(pageNumber)}
                    >
                      {pageNumber}
                    </button>
                  ))}
              </div>

              <button
                className="ghost-btn"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Następna
                <ChevronRight size={16} />
              </button>
            </div>
          </section>
        </>
      )}

      {details && (
        <div className="modal-overlay" onClick={() => setDetails(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="section-eyebrow">Szczegóły dokumentu</div>
                <h3>{details.number}</h3>
              </div>
              <button className="modal-close-btn" onClick={() => setDetails(null)}>
                <X size={18} />
              </button>
            </div>

            {detailsLoading ? (
              <p>Ładowanie...</p>
            ) : (
              <>
                <div className="modal-info-grid">
                  <div className="profile-item">
                    <span>Data dokumentu</span>
                    <strong>{details.date}</strong>
                  </div>
                  <div className="profile-item">
                    <span>Termin płatności</span>
                    <strong>{details.payment_date}</strong>
                  </div>
                  <div className="profile-item">
                    <span>Status</span>
                    <strong>{details.status}</strong>
                  </div>
                  <div className="profile-item">
                    <span>Kwota</span>
                    <strong>{Number(details.amount).toFixed(2)} zł</strong>
                  </div>
                  <div className="profile-item">
                    <span>Klient</span>
                    <strong>{details.customer_name || "-"}</strong>
                  </div>
                  <div className="profile-item">
                    <span>Adres</span>
                    <strong>{details.address || "-"}</strong>
                  </div>
                </div>

                <div className="modal-section">
                  <h4>Powiązane wpisy</h4>
                  <div className="stack">
                    {details.entries && details.entries.length > 0 ? (
                      details.entries.map((entry) => (
                        <div key={entry.id} className="list-row">
                          <div>
                            <div className="row-title">{entry.date}</div>
                            <div className="row-subtitle">
                              {entry.comment || "Brak opisu"} • {entry.user || "-"}
                            </div>
                          </div>
                          <div className="row-right">
                            <strong>{Number(entry.value).toFixed(2)} zł</strong>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p>Brak wpisów dla tego dokumentu.</p>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
