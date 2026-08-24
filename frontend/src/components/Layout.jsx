import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Layout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="layout">
      {sidebarOpen && <div className="sidebar-overlay" onClick={closeSidebar} />}
      <aside className={`sidebar ${sidebarOpen ? "sidebar--open" : ""}`}>
        <div className="sidebar-header">
          <span className="sidebar-logo">Sales CRM</span>
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className="sidebar-link" onClick={closeSidebar}>
            Dashboard
          </NavLink>
          <NavLink to="/orders" className="sidebar-link" onClick={closeSidebar}>
            Orders
          </NavLink>
          <NavLink to="/customers" className="sidebar-link" onClick={closeSidebar}>
            Customers
          </NavLink>
          <NavLink to="/products" className="sidebar-link" onClick={closeSidebar}>
            Products
          </NavLink>
        </nav>
      </aside>
      <div className="main-wrapper">
        <header className="navbar">
          <button className="hamburger" onClick={() => setSidebarOpen(!sidebarOpen)}>
            &#9776;
          </button>
          <div className="navbar-right">
            <span className="navbar-user">{user?.name}</span>
            <button className="btn btn--sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
