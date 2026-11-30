
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";

const MainLayout = () => {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const user = JSON.parse(
    localStorage.getItem("user") ||
      sessionStorage.getItem("user") ||
      "null"
  );

  const role = user?.role;

  const adminMenuItems = [
    { icon: "▦", label: "Dashboard", path: "/dashboard" },
    { icon: "♙", label: "Members", path: "/members" },
    {
      icon: "✉",
      label: "Registration Requests",
      path: "/registration-requests",
    },
    { icon: "৳", label: "Payments", path: "/payments" },
    { icon: "↗", label: "Expenses", path: "/expenses" },
    { icon: "▤", label: "Reports", path: "/reports" },
    { icon: "⚙", label: "Settings", path: "/settings" },
  ];

  const memberMenuItems = [
    { icon: "▦", label: "Dashboard", path: "/dashboard" },
    { icon: "▤", label: "Monthly Reports", path: "/reports" },
  ];

  const menuItems =
    role === "admin" ? adminMenuItems : memberMenuItems;

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    setMenuOpen(false);
    navigate("/login");
  };

  const renderNavigation = () => (
    <nav className="space-y-2">
      {menuItems.map(({ icon, label, path }) => (
        <NavLink
          key={label}
          to={path}
          end
          onClick={() => setMenuOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-4 rounded-xl px-4 py-3 transition ${
              isActive
                ? "bg-blue-600 text-white shadow-lg shadow-blue-900/30"
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
            }`
          }
        >
          <span className="text-lg">{icon}</span>
          <span className="text-sm font-medium">{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  const renderUserInfo = () => (
    <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-4">
      <p className="text-sm font-semibold text-white">
        {user?.name || "User"}
      </p>

      <p className="mt-1 text-xs capitalize text-blue-400">
        {role || "Unknown"} Account
      </p>
    </div>
  );

  const renderLogout = () => (
    <button
      onClick={handleLogout}
      className="flex w-full items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500 hover:text-white"
    >
      <span className="text-lg">↪</span>
      Logout
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed left-0 top-0 hidden h-screen w-64 flex-col bg-slate-950 p-6 text-white lg:flex">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Bachelor
            <span className="text-blue-400">House</span>
          </h1>

          <p className="mt-2 text-xs tracking-widest text-slate-400">
            HOUSE MANAGEMENT
          </p>
        </div>

        {renderUserInfo()}

        <div className="mt-8 flex-1">
          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Main Menu
          </p>

          {renderNavigation()}
        </div>

        <div className="mb-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <p className="text-sm font-semibold">Need Help?</p>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            Manage your house finances with ease.
          </p>
        </div>

        {renderLogout()}
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm lg:hidden">
        <h1 className="text-xl font-extrabold tracking-tight text-slate-950">
          Bachelor
          <span className="text-blue-500">House</span>
        </h1>

        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-2xl text-slate-800 transition hover:bg-slate-200"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </header>

      {/* Mobile Menu Overlay */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 lg:hidden"
          onClick={() => setMenuOpen(false)}
        >
          <aside
            className="flex h-full w-72 max-w-[85%] flex-col bg-slate-950 p-5 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-extrabold tracking-tight">
                Bachelor
                <span className="text-blue-400">House</span>
              </h1>

              <button
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-1 text-xl text-slate-300 hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            <p className="mt-2 text-xs tracking-widest text-slate-400">
              HOUSE MANAGEMENT
            </p>

            {renderUserInfo()}

            <div className="mt-8 flex-1 overflow-y-auto">
              <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
                Main Menu
              </p>

              {renderNavigation()}
            </div>

            <div className="mb-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-sm font-semibold">Need Help?</p>
              <p className="mt-1 text-xs leading-5 text-slate-400">
                Manage your house finances with ease.
              </p>
            </div>

            {renderLogout()}
          </aside>
        </div>
      )}

      {/* Page Content */}
      <main className="min-h-screen min-w-0 lg:ml-64">
        <Outlet />
      </main>
    </div>
  );
};

export default MainLayout;
