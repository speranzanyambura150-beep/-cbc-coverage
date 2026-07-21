import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../store";
const adminNav = [
  { to: "/", label: "Overview", end: true },
  { to: "/schemes", label: "Schemes" },
  { to: "/approvals", label: "Approvals" },
  { to: "/reports", label: "Reports" },
  { to: "/teachers", label: "Teachers" },
  { to: "/curriculum", label: "Curriculum" },
  { to: "/setup", label: "Setup" },
  { to: "/alerts", label: "Alerts" },
];
const teacherNav = [
  { to: "/", label: "My teaching", end: true },
  { to: "/schemes", label: "Schemes" },
  { to: "/log", label: "Log lesson" },
  { to: "/records", label: "Records of work" },
];
export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const nav = user?.role === "admin" ? adminNav : teacherNav;
  const signOut = () => {
    logout();
    navigate("/");
  };
  return (
    <div className="flex min-h-screen bg-sand">
      <aside className="w-64 bg-forest text-white flex flex-col p-5">
        <div className="mb-8">
          <div className="font-serif text-xl font-bold">CBC Coverage</div>
          <div className="text-xs tracking-widest opacity-60">CURRICULUM TRACKER</div>
        </div>
        <nav className="flex flex-col gap-1 flex-1">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `rounded-lg px-4 py-2.5 ${isActive ? "bg-amber text-black font-medium" : "opacity-80"}`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-4 border-t border-white/10 pt-3">
          <NavLink to="/profile"
            className={({ isActive }) => `block rounded-lg px-4 py-2 text-sm ${isActive ? "bg-amber text-black font-medium" : "opacity-80"}`}>
            {user?.name || "Profile"}
            <span className="block text-xs opacity-60 capitalize">{user?.role}</span>
          </NavLink>
          <button onClick={signOut} className="text-left text-sm opacity-70 px-4 py-2 mt-1">
            Sign out
          </button>
        </div>
      </aside>
      <main className="flex-1 p-10 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}