import React, { useEffect, useMemo, useState } from "react";
import "./Dashboard.css";
import axiosInstance from "../../../utils/axiosInstance";
import AdminSidebar from "../../../partials/AdminSidebar/AdminSidebar";

const WEEK_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const PERIOD_OPTIONS = [
  { key: "weekly", label: "Weekly" },
  { key: "monthly", label: "Monthly" },
  { key: "yearly", label: "Yearly" }
];

const INITIAL_DASHBOARD_STATE = {
  top5Products: [],
  top5Categories: [],
  top5Brands: [],
  totalUsers: 0,
  activeUsers: 0,
  blockedUsers: 0,
  totalSales: 0,
  salesOverview: [],
  maxRevenue: 0
};

const Dashboard = () => {
  const [dashboardData, setDashboardData] = useState(INITIAL_DASHBOARD_STATE);
  const [type, setType] = useState("weekly");
  const [loading, setLoading] = useState(false);

  const getDashboard = async (periodType) => {
    try {
      setLoading(true);
      const response = await axiosInstance.get(
        `/api/admin/dashboard/getDashboard/${periodType}`
      );

      if (response?.data?.success === true && response?.data?.data) {
        const data = response.data.data;
        setDashboardData({
          ...INITIAL_DASHBOARD_STATE,
          ...data,
          salesOverview: Array.isArray(data.salesOverview)
            ? data.salesOverview
            : Array.isArray(data.salesTrend)
            ? data.salesTrend
            : []
        });
      }
    } catch (error) {
      console.error(error?.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getDashboard(type);
  }, [type]);

  const chartSeries = useMemo(() => {
    const rawSales = Array.isArray(dashboardData.salesOverview)
      ? dashboardData.salesOverview
      : [];

    const revenueBySlot = new Map();

    for (const entry of rawSales) {
      const rawSlot = entry?._id ?? entry?.week ?? entry?.slot ?? entry?.id;
      const slotId = Number(rawSlot);
      if (!Number.isNaN(slotId)) {
        const amount =
          Number(entry?.revenue ?? entry?.total ?? entry?.amount ?? 0) || 0;
        const normalizedSlot =
          type === "monthly" ? Math.min(4, Math.max(1, slotId)) : slotId;
        revenueBySlot.set(
          normalizedSlot,
          (revenueBySlot.get(normalizedSlot) || 0) + amount
        );
      }
    }

    if (type === "weekly") {
      return WEEK_DAYS.map((label, idx) => ({
        id: idx + 1,
        label,
        revenue: revenueBySlot.get(idx + 1) ?? 0
      }));
    }

    if (type === "monthly") {
      return Array.from({ length: 4 }, (_, idx) => ({
        id: idx + 1,
        label: `W${idx + 1}`,
        revenue: revenueBySlot.get(idx + 1) ?? 0
      }));
    }

    return MONTHS.map((label, idx) => ({
      id: idx + 1,
      label,
      revenue: revenueBySlot.get(idx + 1) ?? 0
    }));
  }, [type, dashboardData.salesOverview]);

  const peakRevenue = useMemo(() => {
    return Math.max(
      Number(dashboardData.maxRevenue) || 0,
      ...chartSeries.map((item) => item.revenue),
      0
    );
  }, [dashboardData.maxRevenue, chartSeries]);

  const safeMaxRevenue = peakRevenue > 0 ? peakRevenue : 1;

  const lineGeometry = useMemo(() => {
    const width = 720;
    const height = 200;
    const padX = 28;
    const padY = 20;
    const plotW = width - padX * 2;
    const plotH = height - padY * 2;
    const count = chartSeries.length || 1;

    const points = chartSeries.map((item, index) => {
      const x =
        count === 1
          ? width / 2
          : padX + (index / (count - 1)) * plotW;
      const ratio = Math.min(Math.max(item.revenue / safeMaxRevenue, 0), 1);
      const y = padY + plotH - ratio * plotH;
      return { ...item, x, y };
    });

    const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(" ");
    const areaPath =
      points.length > 0
        ? `M ${points[0].x},${padY + plotH} ` +
          points.map((p) => `L ${p.x},${p.y}`).join(" ") +
          ` L ${points[points.length - 1].x},${padY + plotH} Z`
        : "";

    return {
      width,
      height,
      padX,
      padY,
      plotW,
      plotH,
      points,
      polylinePoints,
      areaPath
    };
  }, [chartSeries, safeMaxRevenue]);

  return (
    <div className="us-dash-shell">
      <AdminSidebar />

      <main className="us-dash-main">
        <header className="us-page-header">
          <div className="us-page-header-copy">
            <h1 className="us-page-title">DASHBOARD</h1>
            <p className="us-page-subtitle">
              Monitor store users, sales performance, and top catalog items.
            </p>
          </div>
          <div className="us-header-pills">
            {PERIOD_OPTIONS.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setType(option.key)}
                className={`us-pill-btn ${type === option.key ? "is-selected" : ""}`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </header>

        {/* 1. User Metrics */}
        <section className="us-kpi-grid" aria-label="User Overview">
          <div className="us-card us-kpi-card">
            <div className="us-kpi-head">
              <span className="us-col-label">TOTAL USERS</span>
              <span className="us-soft-badge">All Accounts</span>
            </div>
            <div className="us-kpi-num">{dashboardData.totalUsers || 0}</div>
            <div className="us-kpi-sub">Registered UrbanSole members</div>
          </div>

          <div className="us-card us-kpi-card">
            <div className="us-kpi-head">
              <span className="us-col-label">ACTIVE USERS</span>
              <span className="us-status-pill">Active</span>
            </div>
            <div className="us-kpi-num">{dashboardData.activeUsers || 0}</div>
            <div className="us-kpi-sub">Verified &amp; unrestricted accounts</div>
          </div>

          <div className="us-card us-kpi-card">
            <div className="us-kpi-head">
              <span className="us-col-label">BLOCKED USERS</span>
              <span className="us-soft-badge">Restricted</span>
            </div>
            <div className="us-kpi-num">{dashboardData.blockedUsers || 0}</div>
            <div className="us-kpi-sub">Temporarily or permanently blocked</div>
          </div>
        </section>

        {/* 2. Sales Overview Graph (Line) */}
        <section className="us-card us-chart-card" aria-label="Sales Overview Line Chart">
          <div className="us-section-bar">
            <div>
              <h2 className="us-section-heading">SALES OVERVIEW</h2>
              <p className="us-section-desc">
                {loading
                  ? "Updating sales overview..."
                  : type === "weekly"
                  ? "Daily sales revenue across this week (₹)"
                  : type === "monthly"
                  ? "Weekly sales revenue across this month (₹)"
                  : "Monthly sales revenue across this year (₹)"}
              </p>
            </div>

            <div className="us-revenue-box">
              <span className="us-col-label">TOTAL SALES</span>
              <strong className="us-revenue-amount">
                ₹{(dashboardData.totalSales || 0).toLocaleString("en-IN")}
              </strong>
            </div>
          </div>

          <div className="us-chart-body">
            <div className="us-y-labels">
              <span>₹{safeMaxRevenue.toLocaleString("en-IN")}</span>
              <span>₹{(safeMaxRevenue * 0.75).toLocaleString("en-IN")}</span>
              <span>₹{(safeMaxRevenue * 0.5).toLocaleString("en-IN")}</span>
              <span>₹{(safeMaxRevenue * 0.25).toLocaleString("en-IN")}</span>
              <span>₹0</span>
            </div>

            <div className="us-line-chart-wrap">
              <svg
                viewBox={`0 0 ${lineGeometry.width} ${lineGeometry.height}`}
                className="us-line-svg"
                role="img"
                aria-label="Sales overview line chart"
              >
                <defs>
                  <linearGradient
                    id="usDashAreaGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#111827" stopOpacity="0.18" />
                    <stop offset="100%" stopColor="#111827" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
                  const gridY =
                    lineGeometry.padY + lineGeometry.plotH * (1 - tick);
                  return (
                    <line
                      key={tick}
                      x1={lineGeometry.padX}
                      y1={gridY}
                      x2={lineGeometry.padX + lineGeometry.plotW}
                      y2={gridY}
                      className="us-grid-line"
                    />
                  );
                })}

                {lineGeometry.areaPath && (
                  <path
                    d={lineGeometry.areaPath}
                    fill="url(#usDashAreaGradient)"
                  />
                )}

                <polyline
                  fill="none"
                  points={lineGeometry.polylinePoints}
                  className="us-line-stroke"
                />

                {lineGeometry.points.map((pt) => (
                  <g key={pt.id}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="4.5"
                      className="us-line-dot"
                    >
                      <title>
                        {pt.label}: ₹{pt.revenue.toLocaleString("en-IN")}
                      </title>
                    </circle>
                  </g>
                ))}
              </svg>

              <div
                className="us-x-axis-row"
                style={{
                  gridTemplateColumns: `repeat(${chartSeries.length}, minmax(0, 1fr))`
                }}
              >
                {chartSeries.map((item) => (
                  <span key={item.id} className="us-x-label">
                    {item.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Top Selling Products, Categories & Brands */}
        <section className="us-top-grid" aria-label="Top Selling Breakdown">
          <div className="us-card us-list-card">
            <div className="us-list-header">
              <span className="us-col-label">TOP SELLING PRODUCTS</span>
              <span className="us-col-label">SOLD</span>
            </div>

            <div className="us-list-rows">
              {(dashboardData.top5Products || []).map((item, index) => (
                <div
                  className="us-list-row"
                  key={item?._id || item?.product?._id || index}
                >
                  <div className="us-list-left">
                    <span className="us-soft-badge">{index + 1}</span>
                    <div>
                      <div className="us-item-title">
                        {item?.product?.name || item?.name || "Unnamed Product"}
                      </div>
                      <div className="us-item-meta">
                        {item?.product?.category?.name || "General"} • ₹
                        {Number(item?.product?.price || 0).toLocaleString("en-IN")}
                      </div>
                    </div>
                  </div>
                  <div className="us-item-value">{item?.orders ?? 0}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="us-card us-list-card">
            <div className="us-list-header">
              <span className="us-col-label">TOP SELLING CATEGORIES</span>
              <span className="us-col-label">ORDERS</span>
            </div>

            <div className="us-list-rows">
              {(dashboardData.top5Categories || []).map((cat, index) => (
                <div
                  className="us-list-row"
                  key={cat?._id || cat?.category || index}
                >
                  <div className="us-list-left">
                    <span className="us-soft-badge">{index + 1}</span>
                    <div>
                      <div className="us-item-title">
                        {cat?.category || cat?.name || "Category"}
                      </div>
                    </div>
                  </div>
                  <div className="us-item-value">{cat?.orders ?? 0}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="us-card us-list-card">
            <div className="us-list-header">
              <span className="us-col-label">TOP SELLING BRANDS</span>
              <span className="us-col-label">REVENUE</span>
            </div>

            <div className="us-list-rows">
              {(dashboardData.top5Brands || []).map((brand, index) => {
                const displayMetric =
                  brand?.revenue !== undefined ? brand.revenue : brand?.orders ?? 0;

                return (
                  <div
                    className="us-list-row"
                    key={brand?._id || brand?.brand || index}
                  >
                    <div className="us-list-left">
                      <span className="us-soft-badge">{index + 1}</span>
                      <div>
                        <div className="us-item-title">
                          {brand?.brand || brand?.name || "Brand"}
                        </div>
                      </div>
                    </div>
                    <div className="us-item-value">
                      {brand?.revenue !== undefined
                        ? `₹${Number(displayMetric).toLocaleString("en-IN")}`
                        : displayMetric}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Dashboard;