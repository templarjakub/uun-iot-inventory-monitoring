import { NavLink, Outlet } from "react-router-dom";
import { PROFILES, useProfile } from "../context/ProfileContext.jsx";

export default function Layout() {
  const { profile, setProfile, isAuthority } = useProfile();

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header__brand">
          <span className="app-header__logo">⚖</span>
          <span>BIOT Sklad</span>
        </div>

        <nav className="app-header__nav">
          <NavLink to="/stockOverview">Přehled zásob</NavLink>
          {isAuthority && <NavLink to="/configuration">Správa skladu a IoT</NavLink>}
        </nav>

        <label className="app-header__profile">
          <span>Profil</span>
          <select value={profile} onChange={(e) => setProfile(e.target.value)}>
            {Object.entries(PROFILES).map(([code, label]) => (
              <option key={code} value={code}>
                {label} ({code})
              </option>
            ))}
          </select>
        </label>
      </header>

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
