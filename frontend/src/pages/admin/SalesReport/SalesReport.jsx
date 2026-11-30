import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./SalesReport.css";
import axiosInstance from "../../../utils/axiosInstance";
import AdminSidebar from "../../../partials/AdminSidebar/AdminSidebar";

const PERIOD_TYPES = [
  { key: "weekly", label: "Weekly" },
  { key: "monthly", label: "Monthly" },
  { key: "yearly", label: "Yearly" },
  { key: "custom", label: "Custom" }
];

const toInputDate = (date) => date.toISOString().split("T")[0];

const SalesReport = () => {
  const navigate = useNavigate();
  const todayStr = toInputDate(new Date());
  const thirtyDaysAgoStr = toInputDate(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  );

  const [type, setType] = useState("monthly");
  const [startDate, setStartDate] = useState(thirtyDaysAgoStr);
  const [endDate, setEndDate] = useState(todayStr);
  const [loading, setLoading] = useState(false);
  const [downloadingFormat, setDownloadingFormat] = useState(null);
  const [report, setReport] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    recentOrders: []
  });

  const buildQueryParams = (selectedType = type, from = startDate, to = endDate) => {
    if (selectedType !== "custom") return "";
    const params = new URLSearchParams();
    if (from) params.set("startDate", from);
    if (to) params.set("endDate", to);
    const query = params.toString();
    return query ? `?${query}` : "";
  };

  const fetchSalesReport = async (
    selectedType = type,
    from = startDate,
    to = endDate
  ) => {
    try {
      setLoading(true);
      const queryString = buildQueryParams(selectedType, from, to);
      const response = await axiosInstance.get(
        `/api/admin/salesReport/getSalesReport/${selectedType}${queryString}`
      );

      if (response?.data?.success === true && response?.data?.data) {
        const data = response.data.data;
        setReport({
          totalRevenue: Number(data.totalRevenue) || 0,
          totalOrders: Number(data.totalOrders) || 0,
          pendingOrders: Number(data.pendingOrders) || 0,
          completedOrders: Number(data.completedOrders) || 0,
          recentOrders: Array.isArray(data.recentOrders)
            ? data.recentOrders.slice(0, 5)
            : []
        });
      }
    } catch (error) {
      console.error(
        error?.response?.data?.message || "Failed to fetch sales report"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (type === "custom" && startDate && endDate && startDate > endDate) {
      return;
    }
    fetchSalesReport(type, startDate, endDate);
  }, [type, startDate, endDate]);

  const getOrderTotal = (order) => {
    if (Array.isArray(order?.items) && order.items.length > 0) {
      return order.items.reduce(
        (sum, item) => sum + (Number(item?.itemTotal) || 0),
        0
      );
    }
    return Number(order?.totalAmount) || 0;
  };

  const getCouponDiscount = (order) => {
    return (
      Number(order?.couponDiscount) ||
      Number(order?.discountAmount) ||
      Number(order?.coupon?.discountAmount) ||
      Number(order?.discount) ||
      0
    );
  };

  const handleDownloadReport = async (format) => {
    try {
      setDownloadingFormat(format);
      const baseQuery = buildQueryParams(type, startDate, endDate);
      const separator = baseQuery ? "&" : "?";
      const response = await axiosInstance.get(
        `/api/admin/salesReport/download/${type}${baseQuery}${separator}format=${format}`,
        { responseType: "blob" }
      );

      const extension = format === "pdf" ? "pdf" : "xlsx";
      const mimeType =
        format === "pdf"
          ? "application/pdf"
          : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

      const blob = new Blob([response.data], { type: mimeType });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `urbansole-sales-report-${type}.${extension}`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(`Failed to download ${format.toUpperCase()} report:`, error);
    } finally {
      setDownloadingFormat(null);
    }
  };

  const isInvalidCustomRange =
    type === "custom" && Boolean(startDate && endDate && startDate > endDate);

  return (
    <div className="us-sr-shell">
      <AdminSidebar />

      <main className="us-sr-main">
        <header className="us-sr-header">
          <div className="us-sr-header-copy">
            <h1 className="us-sr-title">SALES REPORT</h1>
            <p className="us-sr-subtitle">
              Track total revenue, order counts, recent 5 orders, and export reports.
            </p>
          </div>

          <div className="us-sr-header-controls">
            <div className="us-sr-pills">
              {PERIOD_TYPES.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setType(item.key)}
                  className={`us-sr-pill ${type === item.key ? "is-selected" : ""}`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleDownloadReport("excel")}
              disabled={Boolean(downloadingFormat) || isInvalidCustomRange}
              className="us-sr-secondary-btn"
            >
              {downloadingFormat === "excel"
                ? "Downloading..."
                : "Download Excel"}
            </button>

            <button
              type="button"
              onClick={() => handleDownloadReport("pdf")}
              disabled={Boolean(downloadingFormat) || isInvalidCustomRange}
              className="us-sr-primary-btn"
            >
              {downloadingFormat === "pdf" ? "Preparing PDF..." : "Download PDF"}
            </button>
          </div>
        </header>

        {type === "custom" && (
          <section
            className="us-sr-card us-sr-custom-range-bar"
            aria-label="Custom Date Range"
          >
            <div className="us-sr-date-group">
              <label htmlFor="us-sr-start-date" className="us-sr-date-label">
                Start Date
              </label>
              <input
                id="us-sr-start-date"
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(e) => setStartDate(e.target.value)}
                className="us-sr-date-input"
              />
            </div>

            <div className="us-sr-date-group">
              <label htmlFor="us-sr-end-date" className="us-sr-date-label">
                End Date
              </label>
              <input
                id="us-sr-end-date"
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => setEndDate(e.target.value)}
                className="us-sr-date-input"
              />
            </div>

            {isInvalidCustomRange && (
              <span className="us-sr-date-error">
                Start date cannot be after end date.
              </span>
            )}
          </section>
        )}

        <section className="us-sr-kpi-grid" aria-label="Sales Report Summary">
          <div className="us-sr-card us-sr-kpi-card">
            <div className="us-sr-kpi-head">
              <span className="us-sr-col-label">TOTAL REVENUE</span>
              <span className="us-sr-badge">Items Total</span>
            </div>
            <div className="us-sr-kpi-num">
              ₹{report.totalRevenue.toLocaleString("en-IN")}
            </div>
            <div className="us-sr-kpi-sub">Sum of item totals across orders</div>
          </div>

          <div className="us-sr-card us-sr-kpi-card">
            <div className="us-sr-kpi-head">
              <span className="us-sr-col-label">TOTAL ORDERS</span>
              <span className="us-sr-badge">{type.toUpperCase()}</span>
            </div>
            <div className="us-sr-kpi-num">{report.totalOrders}</div>
            <div className="us-sr-kpi-sub">All orders in selected period</div>
          </div>

          <div className="us-sr-card us-sr-kpi-card">
            <div className="us-sr-kpi-head">
              <span className="us-sr-col-label">PENDING ORDERS</span>
              <span className="us-sr-badge">Pending</span>
            </div>
            <div className="us-sr-kpi-num">{report.pendingOrders}</div>
            <div className="us-sr-kpi-sub">Orders awaiting completion</div>
          </div>

          <div className="us-sr-card us-sr-kpi-card">
            <div className="us-sr-kpi-head">
              <span className="us-sr-col-label">COMPLETED ORDERS</span>
              <span className="us-sr-status-pill">Completed</span>
            </div>
            <div className="us-sr-kpi-num">{report.completedOrders}</div>
            <div className="us-sr-kpi-sub">Non-pending orders</div>
          </div>
        </section>

        <section
          className="us-sr-card us-sr-table-card"
          aria-label="Recent 5 Orders"
        >
          <div className="us-sr-table-topbar">
            <div>
              <h2 className="us-sr-section-title">RECENT ORDERS</h2>
              <p className="us-sr-section-sub">
                Latest 5 orders for{" "}
                {type === "custom" && startDate && endDate
                  ? `${startDate} to ${endDate}`
                  : `${type} report`}
              </p>
            </div>

            <div className="us-sr-table-header-right">
              <span className="us-sr-badge">Recent 5</span>
              <button
                type="button"
                onClick={() => navigate("/admin/orderManagement")}
                className="us-sr-secondary-btn"
              >
                View All Orders
              </button>
            </div>
          </div>

          <div className="us-sr-table-scroll">
            <table className="us-sr-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>ORDER ID</th>
                  <th>CUSTOMER</th>
                  <th>DATE</th>
                  <th>COUPON</th>
                  <th>REVENUE</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="us-sr-empty">
                      Loading recent orders...
                    </td>
                  </tr>
                ) : report.recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="us-sr-empty">
                      No recent orders found.
                    </td>
                  </tr>
                ) : (
                  report.recentOrders.slice(0, 5).map((order, index) => {
                    const orderTotal = getOrderTotal(order);
                    const couponDiscount = getCouponDiscount(order);

                    return (
                      <tr key={order?._id || index}>
                        <td>
                          <span className="us-sr-badge">{index + 1}</span>
                        </td>
                        <td className="us-sr-cell-strong">
                          #
                          {order?.orderId ||
                            order?._id?.slice(-6)?.toUpperCase() ||
                            "ORD"}
                        </td>
                        <td>
                          {order?.user?.name ||
                            order?.customerName ||
                            "Customer"}
                        </td>
                        <td className="us-sr-cell-muted">
                          {order?.createdAt
                            ? new Date(order.createdAt).toLocaleDateString(
                                "en-IN",
                                {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric"
                                }
                              )
                            : "-"}
                        </td>
                        <td className="us-sr-cell-strong">
                          {couponDiscount > 0
                            ? `₹${couponDiscount.toLocaleString("en-IN")}`
                            : "₹0"}
                        </td>
                        <td className="us-sr-cell-strong">
                          ₹{orderTotal.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
};

export default SalesReport;