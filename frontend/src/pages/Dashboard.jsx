import { useState, useEffect } from "react";
import api from "../api/axios";

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    totalCustomers: 0,
    totalProducts: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [ordersRes, customersRes, productsRes] = await Promise.all([
          api.get("/orders", { params: { limit: 10000 } }),
          api.get("/customers", { params: { limit: 10000 } }),
          api.get("/products", { params: { limit: 10000 } }),
        ]);

        const orders = ordersRes.data.data || [];
        const pending = orders.filter((o) => o.status === "PENDING").length;
        const completed = orders.filter((o) => o.status === "DELIVERED").length;
        const revenue = orders.reduce(
          (total, item) => total + (item.totalAmount || 0),
          0,
        );

        setStats({
          totalOrders: ordersRes.data.totalRecords || 0,
          pendingOrders: pending,
          completedOrders: completed,
          totalCustomers: customersRes.data.totalRecords || 0,
          totalProducts: productsRes.data.totalRecords || 0,
          totalRevenue: revenue,
        });
      } catch (err) {
        console.error("error loading dashboard:", err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  const cards = [
    { label: "Total Orders", value: stats.totalOrders },
    { label: "Pending Orders", value: stats.pendingOrders },
    { label: "Completed Orders", value: stats.completedOrders },
    { label: "Total Customers", value: stats.totalCustomers },
    { label: "Total Products", value: stats.totalProducts },
    {
      label: "Total Revenue",
      value: `₹${stats.totalRevenue.toLocaleString("en-IN")}`,
    },
  ];

  return (
    <div>
      <h1 className="page-title">Dashboard</h1>
      <div className="cards-grid">
        {cards.map((card) => (
          <div className="card" key={card.label}>
            <span className="card-label">{card.label}</span>
            <span className="card-value">{card.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
