import { Link } from "react-router-dom";

export default function NotFoundRoute() {
  return (
    <div className="panel panel--warning">
      <h2>Stránka nenalezena</h2>
      <Link to="/stockOverview">Zpět na přehled zásob</Link>
    </div>
  );
}
