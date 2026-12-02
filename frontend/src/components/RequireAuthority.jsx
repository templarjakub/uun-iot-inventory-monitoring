import { Link, Outlet } from "react-router-dom";
import { useProfile } from "../context/ProfileContext.jsx";

// Celý adminApp je jen pro profil Authorities.
// Bez něj zobrazíme hlášku o chybějícím oprávnění (Routes.md → configuration).
export default function RequireAuthority() {
  const { isAuthority } = useProfile();

  if (!isAuthority) {
    return (
      <div className="panel panel--warning">
        <h2>Chybí oprávnění</h2>
        <p>Správa skladu a IoT je dostupná jen pro profil Správce (Authorities).</p>
        <Link to="/stockOverview">Zpět na přehled zásob</Link>
      </div>
    );
  }

  return <Outlet />;
}
