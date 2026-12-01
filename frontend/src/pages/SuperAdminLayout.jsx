import { Outlet } from "react-router-dom";
import api from "../api";
import { useAuth } from "../store";

/** Shell for the platform-wide pages (only the super admin sees this). */
export default function SuperAdminLayout() {
  const user = useAuth((s) => s.user);
  const refresh = useAuth((s) => s.refresh);
  const logout = useAuth((s) => s.logout);

  const signOut = async () => {
    try {
      if (refresh) await api.post("/auth/logout/", { refresh });
    } catch {
      /* token may already be invalid, sign out anyway */
    }
    logout();
    window.location.href = "/login";
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f2ec] md:flex-row">
      <aside className="flex shrink-0 flex-col bg-[#3a5a40] text-white md:min-h-screen md:w-64">
        <div className="px-6 pb-4 pt-7">
          <div className="font-serif text-2xl font-bold leading-tight">CBC Coverage</div>
          <div className="mt-1 text-[11px] font-medium uppercase tracking-[0.18em] text-white/70">
            Platform administration
          </div>
        </div>

        <nav className="px-4 pb-4 md:flex-1 md:pt-4">
          <a
            href="/"
            aria-current="page"
            className="block rounded-xl bg-[#e0a82e] px-4 py-3 font-semibold text-black"
          >
            All schools
          </a>
        </nav>

        <div className="flex items-center justify-between gap-3 border-t border-white/10 px-5 py-4">
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{user?.name || user?.username}</div>
            <div className="text-xs text-white/70">Super Administrator</div>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="shrink-0 rounded-lg px-3 py-1.5 text-sm text-white/85 hover:bg-white/10"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 md:px-12 md:py-12">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
