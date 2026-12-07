import { NavLink, Outlet } from "react-router-dom";

const LINKS = [
  ["/", "Dashboard"],
  ["/pipeline", "Pipeline"],
  ["/health", "Health"],
  ["/deals", "Deals"],
  ["/contacts", "Contacts"],
  ["/organizations", "Organizations"],
] as const;

export default function Layout() {
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">Accountable</div>
        <nav className="nav" aria-label="Main">
          {LINKS.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === "/"}>
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main>
        <Outlet />
      </main>
    </div>
  );
}
