import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

const statusOptions = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];

const OrderDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    api
      .get(`/orders/${id}`)
      .then((res) => setOrder(res.data))
      .catch((err) => {
        console.error("order load failed:", err);
        setError(err.response?.data?.message || "Failed to load order");
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleStatusChange = async (newStatus) => {
    setUpdating(true);
    try {
      await api.put(`/orders/${id}/status`, { status: newStatus });
      setOrder({ ...order, status: newStatus });
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to update status");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <div className="loading">Loading order...</div>;
  if (error) return <div className="error-msg">{error}</div>;
  if (!order) return <div className="error-msg">Order not found</div>;

  return (
    <div>
      <div style={{ marginBottom: "16px" }}>
        <button
          className="btn btn--sm btn--secondary"
          onClick={() => navigate("/orders")}
        >
          &larr; Back to Orders
        </button>
      </div>

      <h1 className="page-title">Order Detail</h1>

      <div className="detail-grid">
        <div className="detail-item">
          <span className="detail-label">Order ID</span>
          <span className="detail-value">{order._id}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Customer</span>
          <span className="detail-value">{order.customer?.name}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Email</span>
          <span className="detail-value">{order.customer?.email}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Phone</span>
          <span className="detail-value">{order.customer?.phone}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">City</span>
          <span className="detail-value">{order.customer?.city}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Created By</span>
          <span className="detail-value">{order.createdBy?.name}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Date</span>
          <span className="detail-value">
            {new Date(order.createdAt).toLocaleDateString("en-IN")}
          </span>
        </div>
        <div className="detail-item">
          <span className="detail-label">Status</span>
          {isAdmin() ? (
            <select
              value={order.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              disabled={updating}
              className="filter-select"
            >
              {statusOptions.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          ) : (
            <span className={`status-badge status--${order.status.toLowerCase()}`}>
              {order.status}
            </span>
          )}
        </div>
      </div>

      <h2 className="section-title">Order Items</h2>
      <div className="table-wrapper">
        <table className="table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Quantity</th>
              <th>Unit Price</th>
              <th>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {order.items?.map((item) => (
              <tr key={item._id}>
                <td>{item.product?.name}</td>
                <td>{item.product?.category}</td>
                <td>{item.quantity}</td>
                <td>₹{item.purchasePrice.toLocaleString("en-IN")}</td>
                <td>₹{(item.purchasePrice * item.quantity).toLocaleString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan="4" className="total-label">Total Amount</td>
              <td className="total-value">₹{order.totalAmount.toLocaleString("en-IN")}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

export default OrderDetail;
