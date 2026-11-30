const ExcelJS = require("exceljs");
const PDFDocument = require("pdfkit");
const Order = require("../../models/order");

const ALLOWED_TYPES = ["weekly", "monthly", "yearly", "custom"];

const parseDateParam = (value, endOfDay = false) => {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;

  if (endOfDay) {
    parsed.setHours(23, 59, 59, 999);
  } else {
    parsed.setHours(0, 0, 0, 0);
  }
  return parsed;
};

const getDateRange = (type, query = {}) => {
  const now = new Date();

  if (type === "custom") {
    const start =
      parseDateParam(query.startDate, false) ||
      new Date(now.getFullYear(), now.getMonth(), 1);
    const end = parseDateParam(query.endDate, true) || now;
    return { startDate: start, endDate: end };
  }

  const startDate = new Date(now);
  if (type === "weekly") {
    startDate.setDate(now.getDate() - 7);
  } else if (type === "yearly") {
    startDate.setFullYear(now.getFullYear() - 1);
  } else {
    startDate.setMonth(now.getMonth() - 1);
  }

  return { startDate, endDate: now };
};

const sumOrderItems = (order) => {
  if (!Array.isArray(order?.items) || order.items.length === 0) {
    return Number(order?.totalAmount) || 0;
  }

  return order.items.reduce(
    (sum, item) => sum + (Number(item?.itemTotal) || 0),
    0
  );
};

const getOrderDiscount = (order) => {
  return (
    Number(order?.couponDiscount) ||
    Number(order?.discountAmount) ||
    Number(order?.coupon?.discountAmount) ||
    Number(order?.discount) ||
    0
  );
};

const getCouponDeduction = (order) => {
  const hasCoupon = Boolean(
    order?.couponCode ||
      order?.coupon?.code ||
      order?.coupon ||
      Number(order?.couponDiscount) > 0
  );
  if (!hasCoupon) return 0;
  return Number(order?.couponDiscount) || Number(order?.discountAmount) || 0;
};

const formatCurrency = (val) => {
  const num = Number(val) || 0;
  return num.toLocaleString("en-IN", {
    minimumFractionDigits: Number.isInteger(num) ? 0 : 2,
    maximumFractionDigits: 2
  });
};

const formatShortDate = (dateValue) => {
  if (!dateValue) return "-";
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "-";
  const day = d.getDate();
  const month = d.getMonth() + 1;
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

const formatPeriodLabel = (type, startDate, endDate) => {
  if (type === "custom") {
    return `Custom (${formatShortDate(startDate)} - ${formatShortDate(endDate)})`;
  }
  return type.charAt(0).toUpperCase() + type.slice(1);
};

const getReportSummaryAndOrders = async (rawType, query = {}) => {
  const type = ALLOWED_TYPES.includes(rawType) ? rawType : "monthly";
  const { startDate, endDate } = getDateRange(type, query);

  const orders = await Order.find({
    createdAt: { $gte: startDate, $lte: endDate }
  })
    .populate("user", "name email")
    .sort({ createdAt: -1 })
    .lean();

  const totalOrders = orders.length;

  const totalRevenue = orders.reduce(
    (acc, order) => acc + sumOrderItems(order),
    0
  );

  const totalDiscounts = orders.reduce(
    (acc, order) => acc + getOrderDiscount(order),
    0
  );

  const totalCouponDeductions = orders.reduce(
    (acc, order) => acc + getCouponDeduction(order),
    0
  );

  const pendingOrders = orders.filter(
    (order) => String(order?.status || "").toLowerCase() === "pending"
  ).length;

  const completedOrders = totalOrders - pendingOrders;
  const recentOrders = orders.slice(0, 5);

  return {
    type,
    startDate,
    endDate,
    periodLabel: formatPeriodLabel(type, startDate, endDate),
    totalRevenue,
    totalOrders,
    totalDiscounts,
    totalCouponDeductions,
    pendingOrders,
    completedOrders,
    recentOrders,
    orders
  };
};

// GET /api/admin/salesReport/getSalesReport/:type
const getSalesReport = async (req, res) => {
  try {
    const {
      type,
      totalRevenue,
      totalOrders,
      totalDiscounts,
      totalCouponDeductions,
      pendingOrders,
      completedOrders,
      recentOrders
    } = await getReportSummaryAndOrders(req.params.type, req.query);

    return res.status(200).json({
      success: true,
      message: "Sales report fetched successfully",
      data: {
        type,
        totalRevenue,
        totalOrders,
        totalDiscounts,
        totalCouponDeductions,
        pendingOrders,
        completedOrders,
        recentOrders
      }
    });
  } catch (error) {
    console.error("getSalesReport error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch sales report"
    });
  }
};

// GET /api/admin/salesReport/download/:type?format=excel|pdf&startDate=...&endDate=...
const downloadSalesReport = async (req, res) => {
  try {
    const format = String(req.query.format || "excel").toLowerCase();
    const report = await getReportSummaryAndOrders(req.params.type, req.query);
    const fileBaseName = `urbansole-sales-report-${report.type}`;

    if (format === "pdf") {
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${fileBaseName}.pdf"`
      );

      const doc = new PDFDocument({ margin: 40, size: "A4" });
      doc.pipe(res);

      const pageWidth =
        doc.page.width - doc.page.margins.left - doc.page.margins.right;

      // Centered Title & Period
      doc
        .font("Helvetica-Bold")
        .fontSize(20)
        .fillColor("#000000")
        .text("Urban Sole Sales Report", { align: "center" });

      doc.moveDown(0.5);
      doc
        .font("Helvetica")
        .fontSize(12)
        .fillColor("#111111")
        .text(`Period: ${report.periodLabel}`, { align: "center" });

      doc.moveDown(1.4);

      // Summary Statistics Section
      const summaryTitle = "Summary Statistics";
      const summaryX = doc.page.margins.left;
      const summaryY = doc.y;
      doc.font("Helvetica").fontSize(14).fillColor("#000000").text(summaryTitle, summaryX, summaryY);
      const summaryTitleWidth = doc.widthOfString(summaryTitle);
      doc
        .moveTo(summaryX, summaryY + 16)
        .lineTo(summaryX + summaryTitleWidth, summaryY + 16)
        .lineWidth(1)
        .stroke("#000000");

      doc.moveDown(0.7);
      doc.font("Helvetica").fontSize(10.5).fillColor("#000000");
      doc.text(`Total Orders: ${report.totalOrders}`);
      doc.moveDown(0.25);
      doc.text(`Total Order Amount: Rs. ${formatCurrency(report.totalRevenue)}`);
      doc.moveDown(0.25);
      doc.text(
        `Total Discounts Given: Rs. ${formatCurrency(report.totalDiscounts)}`
      );
      doc.moveDown(0.25);
      doc.text(
        `Total Coupon Deductions: Rs. ${formatCurrency(
          report.totalCouponDeductions
        )}`
      );

      doc.moveDown(1.6);

      // Detailed Order History Table
      doc
        .font("Helvetica-Bold")
        .fontSize(13)
        .fillColor("#000000")
        .text("Detailed Order History");

      doc.moveDown(0.6);

      const columns = [
        { key: "orderId", label: "Order ID", width: pageWidth * 0.2 },
        { key: "customer", label: "Customer", width: pageWidth * 0.22 },
        { key: "amount", label: "Amount", width: pageWidth * 0.16 },
        { key: "discount", label: "Discount", width: pageWidth * 0.14 },
        { key: "payment", label: "Payment", width: pageWidth * 0.16 },
        { key: "date", label: "Date", width: pageWidth * 0.12 }
      ];

      const drawTableHeader = (yPos) => {
        const rowHeight = 22;
        doc
          .save()
          .rect(doc.page.margins.left, yPos, pageWidth, rowHeight)
          .fill("#f0f1f3")
          .restore();

        let curX = doc.page.margins.left;
        doc.font("Helvetica-Bold").fontSize(9.5).fillColor("#000000");

        for (const col of columns) {
          doc.text(col.label, curX + 4, yPos + 6, {
            width: col.width - 8,
            ellipsis: true
          });
          curX += col.width;
        }

        doc
          .moveTo(doc.page.margins.left, yPos + rowHeight)
          .lineTo(doc.page.margins.left + pageWidth, yPos + rowHeight)
          .lineWidth(0.75)
          .stroke("#b0b5ba");

        return yPos + rowHeight;
      };

      let currentY = drawTableHeader(doc.y);
      const rowHeight = 21;
      const bottomLimit = doc.page.height - doc.page.margins.bottom - rowHeight;

      for (const order of report.orders) {
        if (currentY > bottomLimit) {
          doc.addPage();
          currentY = drawTableHeader(doc.page.margins.top);
        }

        const orderId =
          order?.orderId ||
          order?._id?.toString().slice(-6).toUpperCase() ||
          "ORD";
        const customer = order?.user?.name || order?.customerName || "Customer";
        const amountStr = `Rs. ${formatCurrency(sumOrderItems(order))}`;
        const discountStr = `Rs. ${formatCurrency(getOrderDiscount(order))}`;
        const paymentStr =
          order?.paymentMethod ||
          order?.payment?.method ||
          order?.paymentStatus ||
          "N/A";
        const dateStr = formatShortDate(order?.createdAt);

        const rowCells = [
          `#${orderId}`,
          customer,
          amountStr,
          discountStr,
          paymentStr,
          dateStr
        ];

        let curX = doc.page.margins.left;
        doc.font("Helvetica").fontSize(9).fillColor("#111111");

        columns.forEach((col, idx) => {
          doc.text(String(rowCells[idx] ?? ""), curX + 4, currentY + 6, {
            width: col.width - 8,
            ellipsis: true
          });
          curX += col.width;
        });

        currentY += rowHeight;
        doc
          .moveTo(doc.page.margins.left, currentY)
          .lineTo(doc.page.margins.left + pageWidth, currentY)
          .lineWidth(0.5)
          .stroke("#c5c9ce");
      }

      doc.end();
      return;
    }

    // Default / Excel (.xlsx)
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Sales Report");

    sheet.addRow(["Period", report.periodLabel]);
    sheet.addRow(["Total Revenue (INR)", report.totalRevenue]);
    sheet.addRow(["Total Orders", report.totalOrders]);
    sheet.addRow(["Total Discounts Given (INR)", report.totalDiscounts]);
    sheet.addRow([
      "Total Coupon Deductions (INR)",
      report.totalCouponDeductions
    ]);
    sheet.addRow(["Pending Orders", report.pendingOrders]);
    sheet.addRow(["Completed Orders", report.completedOrders]);
    sheet.addRow([]);

    const headerRow = sheet.addRow([
      "Order ID",
      "Customer",
      "Date",
      "Payment",
      "Discount (INR)",
      "Amount (INR)"
    ]);
    headerRow.font = { bold: true };

    report.orders.forEach((order) => {
      const orderId =
        order?.orderId || order?._id?.toString().slice(-6).toUpperCase() || "";
      const customer = order?.user?.name || order?.customerName || "Customer";
      const dateStr = formatShortDate(order?.createdAt);
      const paymentStr =
        order?.paymentMethod ||
        order?.payment?.method ||
        order?.paymentStatus ||
        "N/A";
      const discount = getOrderDiscount(order);
      const total = sumOrderItems(order);

      sheet.addRow([
        `#${orderId}`,
        customer,
        dateStr,
        paymentStr,
        discount,
        total
      ]);
    });

    sheet.columns = [
      { width: 18 },
      { width: 24 },
      { width: 16 },
      { width: 18 },
      { width: 18 },
      { width: 18 }
    ];

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${fileBaseName}.xlsx"`
    );

    const buffer = await workbook.xlsx.writeBuffer();
    return res.status(200).send(Buffer.from(buffer));
  } catch (error) {
    console.error("downloadSalesReport error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to download sales report"
    });
  }
};

module.exports = {
  getSalesReport,
  downloadSalesReport
};