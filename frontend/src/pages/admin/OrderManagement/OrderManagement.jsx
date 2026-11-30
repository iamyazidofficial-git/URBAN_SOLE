import React, { useState, useEffect, useRef } from "react";
import "./OrderManagement.css";
import AdminSidebar from "../../../partials/AdminSidebar/AdminSidebar";
import axiosInstance from "../../../utils/axiosInstance";
import { useNavigate } from "react-router-dom";

export default function OrderManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [orders, setOrders] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  const [filterBox, setFilterBox] = useState(false);
  const [sort,setSort]=useState("")

  const navigate = useNavigate();
  const filterWrapperRef = useRef(null);

  const fetchOrders = async () => {
    try {
      const params = new URLSearchParams({
        page: currentPage,
        limit: 8,
        search: searchTerm,
      });

      if (statusFilter) params.append("status", statusFilter)
      if (paymentFilter) params.append("paymentMethod", paymentFilter)
      if (sort) params.append("sort",sort)

      const response = await axiosInstance.get(
        `/admin/order/getOrder/?${params.toString()}`
      );

      if (response?.data?.success === true) {
        const result = response.data.data;
        setOrders(result.orders || []);
        setCurrentPage(result.currentPage || 1);
        setTotalPages(result.totalPages || 1);
        setTotalOrders(result.totalOrders || 0);
      }
    } catch (error) {
      console.log(error?.response?.data?.message || "Something went wrong");
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [searchTerm, statusFilter, paymentFilter, sort,currentPage]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (filterWrapperRef.current && !filterWrapperRef.current.contains(e.target)) {
        setFilterBox(false);
      }
    };

    if (filterBox) {
      document.addEventListener("mousedown", handleOutsideClick);
    }

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [filterBox]);

  const changePage = (type) => {
    if (type === "previous" && currentPage > 1) {
      setCurrentPage((prev) => prev - 1);
    } else if (type === "next" && currentPage < totalPages) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  return (
    <>
      <AdminSidebar />
      <div className="pm-container">
        {/* Header Controls */}
        <div className="pm-header">
          <div>
            <h1 className="pm-title">Order Management</h1>
            <p className="pm-subtitle">
              Manage customer orders and track fulfillment statuses
            </p>
          </div>

          <div className="pm-search-box">
            <svg
              className="pm-search-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className="pm-search-input"
              placeholder="Search by Order ID or Customer Name..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>

        {/* Sort & Filter Controls */}
        <div className="ms-toolbar-right" ref={filterWrapperRef}>
          <span className="ms-sort-text">SORT BY:</span>
          <div className="ms-sort-select-container">
            <select
  className="ms-sort-box-select"
  value={sort}
  onChange={(e) => {
    setSort(e.target.value);
    setCurrentPage(1);
  }}
>
  <option value="newest">NEWEST</option>
  <option value="oldest">OLDEST</option>
  <option value="bigorder">BIG ORDER</option>
  <option value="smallorder">SMALL ORDER</option>
</select>
          </div>

          <button
            type="button"
            className={`ms-filter-trigger-box ${filterBox ? "is-open" : ""}`}
            onClick={() => setFilterBox((prev) => !prev)}
            aria-expanded={filterBox}
          >
            <span>FILTERS</span>
            <svg
              className="ms-filter-chevron"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {filterBox && (
            <div className="ms-filter-popup" role="dialog" aria-label="Order Filters">
              <div className="ms-filter-popup-header">
                <span className="ms-filter-popup-title">FILTER ORDERS</span>
                <button
                  type="button"
                  className="ms-filter-close-btn"
                  onClick={() => setFilterBox(false)}
                  aria-label="Close filter popup"
                >
                  ×
                </button>
              </div>

              <div className="ms-filter-bar">
                <div className="ms-filter-group">
                  <span className="ms-filter-label">STATUS:</span>
                  <div className="ms-filter-select-container">
                    <select
                      className="ms-filter-select"
                      value={statusFilter}
                      onChange={(e) => {
                        setStatusFilter(e.target.value);
                        setCurrentPage(1);
                      }}
                    >
                      <option value="">ALL STATUS</option>
                      <option value="DELIVERED">DELIVERED</option>
                      <option value="RETURNED">RETURNED</option>
                      <option value="RETURN_REQUESTED">RETURN_REQUESTED</option>
                      <option value="RETURN_REJECTED">RETURN_REJECTED</option>
                      <option value="RETURN_APPROVED">RETURN_APPROVED</option>
                      <option value="PENDING">PENDING</option>
                      <option value="PLACED">PLACED</option>
                      <option value="SHIPPED">SHIPPED</option>
                      <option value="OUT_OF_DELIVERY">OUT_OF_DELIVERY</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </div>
                </div>

                <div className="ms-filter-group">
                  <span className="ms-filter-label">PAYMENT:</span>
                  <div className="ms-filter-select-container">
                    <select
                      className="ms-filter-select"
                      value={paymentFilter}
                      onChange={(e) => {
                        setPaymentFilter(e.target.value);
                        setCurrentPage(1);
                      }}
                    >
                      <option value="">ALL PAYMENTS</option>
                      <option value="RAZORPAY">RAZOR PAY</option>
                      <option value="CASHONDELIVERY">CASH ON DELIVERY</option>
                      <option value="WALLET">WALLET</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="ms-filter-popup-footer">
                <button
                  type="button"
                  className="ms-filter-reset-btn"
                  onClick={() => {
                    setStatusFilter("");
                    setPaymentFilter("");
                    setCurrentPage(1);
                  }}
                >
                  RESET
                </button>
                <button
                  type="button"
                  className="ms-filter-done-btn"
                  onClick={() => setFilterBox(false)}
                >
                  DONE
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Main Table Card */}
        <div className="pm-table-card">
          <table className="pm-table">
            <thead>
              <tr>
                <th>ORDER ID</th>
                <th>CUSTOMER NAME</th>
                <th>ORDER DATE</th>
                <th>AMOUNT</th>
                <th>PAYMENT METHOD</th>
                <th>DELIVERY STATUS</th>
                <th className="pm-text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {orders.length > 0 ? (
                orders.map((order) => (
                  <tr key={order._id}>
                    <td className="pm-cell-id-bold">{order.orderId}</td>
                    <td className="pm-prod-name">{order.user?.name}</td>
                    <td className="pm-cell-date">
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : ""}
                    </td>
                    <td className="pm-cell-price">
                      ₹{order.pricing.totalAmount.toLocaleString()}
                    </td>
                    <td className="pm-cell-payment">
                      {order.payment?.method === "CASHONDELIVERY"
                        ? "COD"
                        : order.payment?.method === "RAZORPAY"
                          ? "RAZOR PAY"
                          : order.payment?.method || "N/A"}
                    </td>
                    <td>
                      <span
                        className={`od-status-badge ${order?.orderStatus?.toLowerCase()}`}
                      >
                        {order?.orderStatus
                          ?.replace(/_/g, " ")
                          .toLowerCase()
                          .replace(/\b\w/g, (l) => l.toUpperCase())}
                      </span>
                    </td>
                    <td className="pm-cell-actions">
                      <button
                        className="pm-action-link"
                        onClick={() =>
                          navigate(`/admin/orderManagement/orderDetails`, {
                            state: { orderId: order._id },
                          })
                        }
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="pm-empty-row">
                    No orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Footer & Pagination */}
          <div className="pm-footer">
            <span className="pm-footer-count">
              show {currentPage} of {totalPages} ({totalOrders} total entries)
            </span>

            <div className="pm-pagination">
              <button
                className="pm-page-nav"
                disabled={currentPage === 1}
                onClick={() => changePage("previous")}
              >
                ← Previous
              </button>

              <button
                className="pm-page-num active"
                onClick={() => setCurrentPage(currentPage)}
              >
                {currentPage}
              </button>

              <button
                className="pm-page-nav"
                disabled={currentPage === totalPages}
                onClick={() => changePage("next")}
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}