export default function ProfilePage() {
  return (
    <div className="panel">
      <div className="panel-head">
        <div>
          <h3>Profil klienta</h3>
          <p>Podstawowe informacje o koncie abonenta</p>
        </div>
      </div>

      <div className="profile-grid">
        <div className="profile-item">
          <span>Imię i nazwisko</span>
          <strong>Jan Kowalski</strong>
        </div>
        <div className="profile-item">
          <span>E-mail</span>
          <strong>jan.kowalski@example.pl</strong>
        </div>
        <div className="profile-item">
          <span>Telefon</span>
          <strong>600 700 800</strong>
        </div>
        <div className="profile-item">
          <span>Adres</span>
          <strong>ul. Przykładowa 10, 00-001 Warszawa</strong>
        </div>
        <div className="profile-item">
          <span>Usługa</span>
          <strong>Internet światłowodowy 600 Mb/s</strong>
        </div>
        <div className="profile-item">
          <span>Status konta</span>
          <strong>Aktywne</strong>
        </div>
      </div>
    </div>
  );
}