import React, { useState, useMemo } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { useDeferredRender } from '../hooks/useDeferredRender';
import { api } from '../services/api';
import { formatCurrency, formatPercent, formatCompactNumber, formatPeriod } from '../utils/format';
import {
  TrendingUp,
  Activity,
  BarChart2,
  FileText,
  FileSpreadsheet,
  Sparkles,
  UploadCloud,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';

const MONTH_NAMES_MAP = {
  ocak: 1, şubat: 2, subat: 2, mart: 3, nisan: 4, mayıs: 5, mayis: 5, haziran: 6,
  temmuz: 7, ağustos: 8, agustos: 8, eylül: 9, eylul: 9, ekim: 10, kasım: 11, kasim: 11, aralık: 12, aralik: 12,
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  jan: 1, feb: 2, mar: 3, apr: 4, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};

const parseRecordDate = (dateStr, fallbackYear) => {
  if (!dateStr) return { year: Number(fallbackYear) || new Date().getFullYear(), month: 1 };
  const str = String(dateStr).toLowerCase().trim();
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})/);
  if (isoMatch) {
    return { year: parseInt(isoMatch[1], 10), month: parseInt(isoMatch[2], 10) };
  }
  const parts = str.split(/\s+/);
  let year = Number(fallbackYear) || new Date().getFullYear();
  let month = 1;
  for (const part of parts) {
    if (MONTH_NAMES_MAP[part] !== undefined) month = MONTH_NAMES_MAP[part];
    else if (/^\d{4}$/.test(part)) year = parseInt(part, 10);
  }
  return { year, month };
};

const cleanAsciiForPdf = (str) => {
  if (!str) return '';
  return String(str)
    .replace(/ı/g, 'i').replace(/İ/g, 'I')
    .replace(/ş/g, 's').replace(/Ş/g, 'S')
    .replace(/ğ/g, 'g').replace(/Ğ/g, 'G')
    .replace(/ç/g, 'c').replace(/Ç/g, 'C')
    .replace(/ö/g, 'o').replace(/Ö/g, 'O')
    .replace(/ü/g, 'u').replace(/Ü/g, 'U')
    .replace(/₺/g, 'TRY ')
    .replace(/€/g, 'EUR ');
};

const getUncategorized = (r) => {
  if (r?.uncategorized_expense !== undefined && r?.uncategorized_expense !== null) {
    return Number(r.uncategorized_expense) || 0;
  }
  const exp = Number(r?.expenses) || 0;
  const named =
    (Number(r?.rent_expense) || 0) +
    (Number(r?.personnel_expense) || 0) +
    (Number(r?.marketing_expense) || 0) +
    (Number(r?.material_expense) || 0) +
    (Number(r?.other_expense) || 0);
  return Math.max(0, exp - named);
};

const FILTER_TABS = [
  { id: 'all', label: 'All Time' },
  { id: '3months', label: 'Last 3 Months' },
  { id: '6months', label: 'Last 6 Months' },
  { id: 'custom', label: 'Custom Period' },
];

function ReportsSkeleton() {
  return (
    <div className="card" style={{ flexShrink: 0, padding: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', gap: '1rem' }}>
        <div>
          <div className="skeleton" style={{ width: '220px', height: '28px', marginBottom: '8px' }} />
          <div className="skeleton" style={{ width: '360px', height: '16px' }} />
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <div className="skeleton" style={{ width: '130px', height: '38px' }} />
          <div className="skeleton" style={{ width: '130px', height: '38px' }} />
        </div>
      </div>
      <div className="skeleton" style={{ width: '100%', height: '320px', marginBottom: '1.5rem' }} />
      <div className="skeleton" style={{ width: '100%', height: '220px' }} />
    </div>
  );
}

function EmptyReportsState({ onLoadDemo, isDemoLoading, onNavigateUpload, actionError }) {
  return (
    <div className="card empty-state" style={{ flexShrink: 0, padding: '4rem 2rem', textAlign: 'center' }}>
      <div style={{ maxWidth: '480px', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ width: '56px', height: '56px', borderRadius: '12px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-accent)', marginBottom: '1.25rem' }}>
          <FileText size={28} />
        </div>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.5rem' }}>
          No Financial Data Available Yet
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '2rem' }}>
          Upload your financial records or load the sample SME dataset to generate interactive ledgers, PDF briefings, and Excel workbooks.
        </p>

        {actionError && (
          <div className="alert alert-danger" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
            <AlertCircle size={16} />
            <span>{actionError}</span>
          </div>
        )}

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button type="button" className="btn btn-primary" onClick={onNavigateUpload}>
            <UploadCloud size={16} /> Go to Upload Center
          </button>
          <button type="button" className="btn btn-outline" onClick={onLoadDemo} disabled={isDemoLoading}>
            <RefreshCw size={16} />
            {isDemoLoading ? 'Loading Demo Data...' : 'Load Demo Data'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Reports() {
  const context = useOutletContext() || {};
  const {
    financialRecords,
    personnel = [],
    menu = [],
    businessType = 'general',
    businessName = 'My Business',
    currency = 'USD',
    isLoading = false,
    fetchData,
  } = context;

  const navigate = useNavigate();
  const isReady = useDeferredRender(40);

  const [filterType, setFilterType] = useState('all');
  const [startMonth, setStartMonth] = useState(1);
  const [startYear, setStartYear] = useState(new Date().getFullYear() - 1);
  const [endMonth, setEndMonth] = useState(new Date().getMonth() + 1);
  const [endYear, setEndYear] = useState(new Date().getFullYear());

  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [actionError, setActionError] = useState(null);

  const years = Array.from({ length: 8 }, (_, i) => new Date().getFullYear() - 5 + i);
  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  const handleLoadDemo = async () => {
    try {
      setIsDemoLoading(true);
      setActionError(null);
      await api.loadDemoData();
      if (typeof fetchData === 'function') await fetchData();
    } catch (err) {
      setActionError(err.message || 'Demo data could not be loaded.');
    } finally {
      setIsDemoLoading(false);
    }
  };

  const sortedRecords = useMemo(() => {
    if (!Array.isArray(financialRecords) || financialRecords.length === 0) return [];
    return [...financialRecords].sort((a, b) => {
      const dA = parseRecordDate(a?.date, a?.year);
      const dB = parseRecordDate(b?.date, b?.year);
      return (dA.year * 12 + dA.month) - (dB.year * 12 + dB.month);
    });
  }, [financialRecords]);

  const filteredRecords = useMemo(() => {
    if (sortedRecords.length === 0) return [];
    if (filterType === 'all') return sortedRecords;
    if (filterType === '3months') return sortedRecords.slice(-3);
    if (filterType === '6months') return sortedRecords.slice(-6);
    if (filterType === 'custom') {
      const startVal = startYear * 12 + startMonth;
      const endVal = endYear * 12 + endMonth;
      return sortedRecords.filter((r) => {
        const d = parseRecordDate(r?.date, r?.year);
        const val = d.year * 12 + d.month;
        return val >= startVal && val <= endVal;
      });
    }
    return sortedRecords;
  }, [sortedRecords, filterType, startMonth, startYear, endMonth, endYear]);

  const metrics = useMemo(() => {
    if (filteredRecords.length === 0) {
      return {
        bestMonth: null,
        worstMonth: null,
        totalRevenue: 0,
        totalExpenses: 0,
        totalProfit: 0,
        avgMargin: 0,
        totalRent: 0,
        totalPersonnel: 0,
        totalMarketing: 0,
        totalMaterial: 0,
        totalOther: 0,
        totalUncategorized: 0,
        summaryText: 'No financial records found in the selected filter range.',
      };
    }

    const profitOf = (r) =>
      r?.profit !== undefined && !Number.isNaN(Number(r.profit))
        ? Number(r.profit)
        : (Number(r?.revenue) || 0) - (Number(r?.expenses) || 0);

    const bestMonth = filteredRecords.reduce((max, r) => (profitOf(r) > profitOf(max) ? r : max), filteredRecords[0]);
    const worstMonth = filteredRecords.reduce((min, r) => (profitOf(r) < profitOf(min) ? r : min), filteredRecords[0]);

    const totalRevenue = filteredRecords.reduce((sum, r) => sum + (Number(r?.revenue) || 0), 0);
    const totalExpenses = filteredRecords.reduce((sum, r) => sum + (Number(r?.expenses) || 0), 0);
    const totalProfit = filteredRecords.reduce((sum, r) => sum + profitOf(r), 0);
    const avgMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

    // Honest sub-expense aggregation without synthetic percentage splits
    const totalRent = filteredRecords.reduce((sum, r) => sum + (Number(r?.rent_expense) || 0), 0);
    const totalPersonnel = filteredRecords.reduce((sum, r) => sum + (Number(r?.personnel_expense) || 0), 0);
    const totalMarketing = filteredRecords.reduce((sum, r) => sum + (Number(r?.marketing_expense) || 0), 0);
    const totalMaterial = filteredRecords.reduce((sum, r) => sum + (Number(r?.material_expense) || 0), 0);
    const totalOther = filteredRecords.reduce((sum, r) => sum + (Number(r?.other_expense) || 0), 0);
    const totalUncategorized = filteredRecords.reduce((sum, r) => sum + getUncategorized(r), 0);

    let summaryText = 'Trend analysis requires at least two periods of data.';
    if (filteredRecords.length >= 2) {
      const last = filteredRecords[filteredRecords.length - 1];
      const prev = filteredRecords[filteredRecords.length - 2];
      const lastRev = Number(last?.revenue) || 0;
      const prevRev = Number(prev?.revenue) || 0;
      const lastExp = Number(last?.expenses) || 0;
      const prevExp = Number(prev?.expenses) || 0;

      if (lastRev > prevRev && lastExp > prevExp) {
        summaryText = 'Revenue grew in the latest period alongside higher operating expenses. Tightening cost ratios will accelerate net profit expansion.';
      } else if (lastRev > prevRev && lastExp <= prevExp) {
        summaryText = 'Strong operating leverage: revenue increased while expenses remained flat or declined, expanding net profit margin.';
      } else if (lastRev < prevRev && lastExp > prevExp) {
        summaryText = 'Margin compression alert: revenue declined while operating expenses increased. Review fixed and variable costs immediately.';
      } else {
        summaryText = 'Both revenue and expenses contracted in the latest period. Focus on customer retention and demand generation.';
      }
    }

    return {
      bestMonth,
      worstMonth,
      totalRevenue,
      totalExpenses,
      totalProfit,
      avgMargin,
      totalRent,
      totalPersonnel,
      totalMarketing,
      totalMaterial,
      totalOther,
      totalUncategorized,
      summaryText,
    };
  }, [filteredRecords]);

  const exportToExcel = () => {
    if (filteredRecords.length === 0) return;
    const wb = XLSX.utils.book_new();

    // Sheet 1: Financial Summary
    const summaryRows = [
      [
        'Period',
        `Revenue (${currency})`,
        `Expenses (${currency})`,
        `Rent (${currency})`,
        `Personnel (${currency})`,
        `Marketing (${currency})`,
        `Materials (${currency})`,
        `Other (${currency})`,
        `Uncategorized (${currency})`,
        `Net Profit (${currency})`,
        'Profit Margin (%)',
      ],
    ];

    filteredRecords.forEach((record, index) => {
      const rowNum = index + 2;
      const rev = Number(record.revenue) || 0;
      const exp = Number(record.expenses) || 0;
      const prof = record.profit !== undefined ? Number(record.profit) : rev - exp;
      const margin = rev > 0 ? Number(((prof / rev) * 100).toFixed(1)) : 0;
      summaryRows.push([
        record.date,
        rev,
        exp,
        Number(record.rent_expense) || 0,
        Number(record.personnel_expense) || 0,
        Number(record.marketing_expense) || 0,
        Number(record.material_expense) || 0,
        Number(record.other_expense) || 0,
        getUncategorized(record),
        { t: 'n', f: `B${rowNum}-C${rowNum}` },
        margin,
      ]);
    });

    const totalRowNum = filteredRecords.length + 2;
    summaryRows.push([
      'Total / Average',
      metrics.totalRevenue,
      metrics.totalExpenses,
      metrics.totalRent,
      metrics.totalPersonnel,
      metrics.totalMarketing,
      metrics.totalMaterial,
      metrics.totalOther,
      metrics.totalUncategorized,
      { t: 'n', f: `B${totalRowNum}-C${totalRowNum}` },
      Number(metrics.avgMargin.toFixed(1)),
    ]);

    const ws1 = XLSX.utils.aoa_to_sheet(summaryRows);
    XLSX.utils.book_append_sheet(wb, ws1, 'Financial Summary');

    // Sheet 2: Personnel Details (fixed to use monthly_salary & overtime_rate)
    const personnelRows = [
      [
        'First Name',
        'Last Name',
        'Role',
        `Monthly Salary (${currency})`,
        `Overtime Rate (${currency}/hr)`,
        'Overtime Hours',
        `Overtime Expense (${currency})`,
        `Total Payroll Cost (${currency})`,
      ],
    ];
    (personnel || []).forEach((p, index) => {
      const rowNum = index + 2;
      const baseSalary = Number(p.monthly_salary) || 0;
      const otRate = Number(p.overtime_rate) || 0;
      const otHours = Number(p.overtime_hours) || 0;
      const otExpense =
        p.overtime_expense !== undefined && p.overtime_expense !== null
          ? Number(p.overtime_expense)
          : otRate * otHours;

      personnelRows.push([
        p.name || '',
        p.surname || '',
        p.role || '',
        baseSalary,
        otRate,
        otHours,
        otExpense,
        { t: 'n', f: `D${rowNum}+G${rowNum}` },
      ]);
    });
    const ws2 = XLSX.utils.aoa_to_sheet(personnelRows);
    XLSX.utils.book_append_sheet(wb, ws2, 'Personnel Payroll');

    // Sheet 3: Menu Analysis (for restaurant)
    if (businessType === 'restaurant') {
      const menuRows = [
        ['Item Name', 'Category', `Sale Price (${currency})`, `Portion Cost (${currency})`, 'Food Cost Ratio (%)'],
      ];
      (menu || []).forEach((item, index) => {
        const rowNum = index + 2;
        menuRows.push([
          item.item_name || '',
          item.category || '',
          Number(item.sale_price) || 0,
          Number(item.portion_cost) || 0,
          { t: 'n', f: `IF(C${rowNum}>0,ROUND(D${rowNum}/C${rowNum}*100,1),0)` },
        ]);
      });
      const ws3 = XLSX.utils.aoa_to_sheet(menuRows);
      XLSX.utils.book_append_sheet(wb, ws3, 'Menu Analysis');
    }

    const safeBiz = cleanAsciiForPdf(businessName || 'business').replace(/[^a-zA-Z0-9_-]+/g, '_');
    XLSX.writeFile(wb, `InsightAI_Financial_Report_${safeBiz}.xlsx`);
  };

  const exportToPDF = () => {
    if (filteredRecords.length === 0) return;
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pWidth = 210;
    const pHeight = 297;

    const fmtPdfCurrency = (val) => cleanAsciiForPdf(formatCurrency(val, currency));

    const drawPageDecoration = (pageNum, totalPages) => {
      pdf.setDrawColor(226, 232, 240);
      pdf.setLineWidth(0.5);
      pdf.rect(10, 10, pWidth - 20, pHeight - 20);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(148, 163, 184);
      pdf.text(`Page ${pageNum} / ${totalPages}`, pWidth / 2, pHeight - 14, { align: 'center' });
    };

    let periodText = 'All Time';
    if (filterType === '3months') periodText = 'Last 3 Months';
    else if (filterType === '6months') periodText = 'Last 6 Months';
    else if (filterType === 'custom') {
      periodText = `${startYear}-${String(startMonth).padStart(2, '0')} to ${endYear}-${String(endMonth).padStart(2, '0')}`;
    }

    // PAGE 1: COVER
    pdf.setFillColor(248, 250, 252);
    pdf.rect(11, 11, pWidth - 22, pHeight - 22, 'F');
    pdf.setFillColor(15, 23, 42);
    pdf.rect(11, 11, pWidth - 22, 15, 'F');
    pdf.rect(11, pHeight - 26, pWidth - 22, 15, 'F');

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(28);
    pdf.setTextColor(15, 23, 42);
    pdf.text('InsightAI', pWidth / 2, 75, { align: 'center' });

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(13);
    pdf.setTextColor(100, 116, 139);
    pdf.text('SME FINANCIAL PERFORMANCE REPORT', pWidth / 2, 85, { align: 'center' });

    pdf.setDrawColor(15, 23, 42);
    pdf.setLineWidth(1);
    pdf.line(40, 100, pWidth - 40, 100);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(22);
    pdf.setTextColor(15, 23, 42);
    pdf.text(cleanAsciiForPdf(businessName || 'My Business'), pWidth / 2, 130, { align: 'center' });

    pdf.setFillColor(255, 255, 255);
    pdf.setDrawColor(203, 213, 225);
    pdf.setLineWidth(0.5);
    pdf.rect(30, 155, pWidth - 60, 58, 'FD');

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.setTextColor(71, 85, 105);
    pdf.text('Report Metadata', 40, 168);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(100, 116, 139);
    pdf.text(`Reporting Period: ${periodText}`, 40, 178);
    pdf.text(`Currency: ${currency}`, 40, 186);
    pdf.text(
      `Sector: ${businessType === 'restaurant' ? 'Restaurant & Cafe' : businessType === 'ecommerce' ? 'E-Commerce' : businessType === 'b2b' ? 'B2B / SaaS' : 'General SME'}`,
      40,
      194
    );
    pdf.text(`Generated: ${new Date().toISOString().slice(0, 10)}`, 40, 202);

    drawPageDecoration(1, 3);

    // PAGE 2: EXECUTIVE SUMMARY
    pdf.addPage();
    drawPageDecoration(2, 3);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(18);
    pdf.setTextColor(15, 23, 42);
    pdf.text('Executive Summary', 20, 28);
    pdf.line(20, 31, 80, 31);

    pdf.setFillColor(248, 250, 252);
    pdf.setDrawColor(226, 232, 240);
    pdf.rect(20, 38, pWidth - 40, 44, 'FD');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.text('Trend Commentary', 26, 46);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(51, 65, 85);
    const summaryLines = pdf.splitTextToSize(cleanAsciiForPdf(metrics.summaryText), pWidth - 52);
    pdf.text(summaryLines, 26, 54);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(14);
    pdf.setTextColor(30, 41, 59);
    pdf.text('Aggregate Performance', 20, 96);

    const kpis = [
      { label: 'Total Revenue', val: fmtPdfCurrency(metrics.totalRevenue), color: [37, 99, 235] },
      { label: 'Total Expenses', val: fmtPdfCurrency(metrics.totalExpenses), color: [100, 116, 139] },
      { label: 'Net Profit / Avg Margin', val: `${fmtPdfCurrency(metrics.totalProfit)} (${metrics.avgMargin.toFixed(1)}%)`, color: [5, 150, 105] },
    ];
    kpis.forEach((k, idx) => {
      const y = 104 + idx * 28;
      pdf.setFillColor(255, 255, 255);
      pdf.setDrawColor(226, 232, 240);
      pdf.rect(20, y, pWidth - 40, 22, 'FD');
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(71, 85, 105);
      pdf.text(k.label, 26, y + 8);
      pdf.setFontSize(14);
      pdf.setTextColor(...k.color);
      pdf.text(k.val, 26, y + 17);
    });

    pdf.setFillColor(248, 250, 252);
    pdf.setDrawColor(226, 232, 240);
    pdf.rect(20, 196, pWidth - 40, 72, 'FD');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.setTextColor(15, 23, 42);
    pdf.text('Actual Recorded Expense Breakdown', 26, 206);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(71, 85, 105);
    pdf.text(`Rent: ${fmtPdfCurrency(metrics.totalRent)}`, 30, 217);
    pdf.text(`Personnel: ${fmtPdfCurrency(metrics.totalPersonnel)}`, 30, 225);
    pdf.text(`Marketing: ${fmtPdfCurrency(metrics.totalMarketing)}`, 30, 233);
    pdf.text(`Materials / COGS: ${fmtPdfCurrency(metrics.totalMaterial)}`, 30, 241);
    pdf.text(`Other Categorized: ${fmtPdfCurrency(metrics.totalOther)}`, 30, 249);
    pdf.text(`Uncategorized / General: ${fmtPdfCurrency(metrics.totalUncategorized)}`, 30, 257);

    // PAGE 3: LEDGER TABLE
    pdf.addPage();
    drawPageDecoration(3, 3);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(18);
    pdf.setTextColor(15, 23, 42);
    pdf.text('Period Breakdown Table', 20, 28);
    pdf.line(20, 31, 80, 31);

    const startY = 40;
    pdf.setFillColor(15, 23, 42);
    pdf.rect(20, startY, pWidth - 40, 10, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.setTextColor(255, 255, 255);
    pdf.text('Period', 24, startY + 6.5);
    pdf.text('Revenue', 60, startY + 6.5);
    pdf.text('Expenses', 98, startY + 6.5);
    pdf.text('Net Profit', 136, startY + 6.5);
    pdf.text('Margin', 174, startY + 6.5);

    let currentY = startY + 10;
    pdf.setFont('helvetica', 'normal');
    filteredRecords.forEach((record, index) => {
      if (currentY > 260) return;
      if (index % 2 === 1) {
        pdf.setFillColor(248, 250, 252);
        pdf.rect(20, currentY, pWidth - 40, 8, 'F');
      }
      const rev = Number(record.revenue) || 0;
      const exp = Number(record.expenses) || 0;
      const prof = record.profit !== undefined ? Number(record.profit) : rev - exp;
      const rowMargin = rev > 0 ? ((prof / rev) * 100).toFixed(1) : '0.0';

      pdf.setTextColor(51, 65, 85);
      pdf.text(cleanAsciiForPdf(formatPeriod(record.date, 'short')), 24, currentY + 5.5);
      pdf.text(fmtPdfCurrency(rev), 60, currentY + 5.5);
      pdf.text(fmtPdfCurrency(exp), 98, currentY + 5.5);
      pdf.setTextColor(prof >= 0 ? 5 : 220, prof >= 0 ? 150 : 38, prof >= 0 ? 105 : 38);
      pdf.text(fmtPdfCurrency(prof), 136, currentY + 5.5);
      pdf.setTextColor(51, 65, 85);
      pdf.text(`${rowMargin}%`, 174, currentY + 5.5);
      currentY += 8;
    });

    if (currentY <= 260) {
      pdf.setFillColor(241, 245, 249);
      pdf.rect(20, currentY, pWidth - 40, 10, 'F');
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(15, 23, 42);
      pdf.text('Total', 24, currentY + 6.5);
      pdf.text(fmtPdfCurrency(metrics.totalRevenue), 60, currentY + 6.5);
      pdf.text(fmtPdfCurrency(metrics.totalExpenses), 98, currentY + 6.5);
      pdf.text(fmtPdfCurrency(metrics.totalProfit), 136, currentY + 6.5);
      pdf.text(`${metrics.avgMargin.toFixed(1)}%`, 174, currentY + 6.5);
    }

    const safeBiz = cleanAsciiForPdf(businessName || 'business').replace(/[^a-zA-Z0-9_-]+/g, '_');
    pdf.save(`InsightAI_Financial_Report_${safeBiz}.pdf`);
  };

  if (isLoading || financialRecords === undefined) {
    return <ReportsSkeleton />;
  }

  const hasData = Array.isArray(financialRecords) && financialRecords.length > 0;
  if (!hasData) {
    return (
      <EmptyReportsState
        onLoadDemo={handleLoadDemo}
        isDemoLoading={isDemoLoading}
        onNavigateUpload={() => navigate('/app/upload')}
        actionError={actionError}
      />
    );
  }

  return (
    <div className="page-container">
      <div className="card" style={{ flexShrink: 0, padding: '1.5rem' }} id="report-to-export">
        {/* Header */}
        <div
          className="page-header"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.5rem',
            paddingBottom: '1.15rem',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          <div>
            <h1 className="page-title" style={{ margin: 0 }}>Financial Reports &amp; Ledger</h1>
            <p className="page-subtitle" style={{ margin: '0.3rem 0 0 0' }}>
              Chronological statements, honest cost breakdowns, and PDF / Excel exports in {currency}.
            </p>
          </div>

          {filteredRecords.length > 0 && (
            <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
              <button type="button" className="btn btn-primary" onClick={exportToPDF}>
                <FileText size={15} /> Download PDF
              </button>
              <button type="button" className="btn btn-outline" onClick={exportToExcel}>
                <FileSpreadsheet size={15} /> Download Excel
              </button>
            </div>
          )}
        </div>

        {/* Filter Bar */}
        <div
          style={{
            display: 'flex',
            gap: '1rem',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: 'var(--bg-main)',
            padding: '0.85rem 1.15rem',
            borderRadius: 'var(--border-radius-md)',
            border: '1px solid var(--border-color)',
            marginBottom: '1.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Filter Period
            </span>
            <div role="tablist" style={{ display: 'inline-flex', backgroundColor: 'var(--bg-surface)', padding: '3px', borderRadius: '8px', border: '1px solid var(--border-color)', gap: '3px' }}>
              {FILTER_TABS.map((tab) => {
                const isActive = filterType === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setFilterType(tab.id)}
                    className={`btn btn-sm ${isActive ? 'btn-primary' : 'btn-ghost'}`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filterType === 'custom' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>From:</span>
                <select value={startMonth} onChange={(e) => setStartMonth(Number(e.target.value))} className="select-input" style={{ width: 'auto' }}>
                  {months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
                <select value={startYear} onChange={(e) => setStartYear(Number(e.target.value))} className="select-input" style={{ width: 'auto' }}>
                  {years.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>To:</span>
                <select value={endMonth} onChange={(e) => setEndMonth(Number(e.target.value))} className="select-input" style={{ width: 'auto' }}>
                  {months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
                <select value={endYear} onChange={(e) => setEndYear(Number(e.target.value))} className="select-input" style={{ width: 'auto' }}>
                  {years.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </div>
          )}

          <div className="tabular-nums" style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            {filteredRecords.length} {filteredRecords.length === 1 ? 'period' : 'periods'}
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="empty-state" style={{ padding: '3rem 1.5rem', border: '1px dashed var(--border-color)', borderRadius: 'var(--border-radius-md)' }}>
            <AlertCircle size={30} style={{ color: 'var(--text-muted)', marginBottom: '0.6rem' }} />
            <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>
              No financial records match this date range
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Adjust the custom range or return to All Time.
            </p>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setFilterType('all')}>
              Show All Time
            </button>
          </div>
        ) : (
          <>
            {/* Executive Summary KPIs */}
            <div className="kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
              <div style={{ padding: '1.15rem', backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '10px', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-accent)' }}>
                  <TrendingUp size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 700, color: 'var(--text-muted)' }}>Total Revenue</div>
                  <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>
                    {formatCurrency(metrics.totalRevenue, currency)}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>Selected period</div>
                </div>
              </div>

              <div style={{ padding: '1.15rem', backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '10px', backgroundColor: 'var(--color-success-light)', color: 'var(--color-success)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Activity size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 700, color: 'var(--text-muted)' }}>Net Profit</div>
                  <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 800, color: metrics.totalProfit >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                    {formatCurrency(metrics.totalProfit, currency)}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>Net earnings</div>
                </div>
              </div>

              <div style={{ padding: '1.15rem', backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                <div style={{ width: '42px', height: '42px', borderRadius: '10px', backgroundColor: 'var(--color-warning-light)', color: 'var(--color-warning)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <BarChart2 size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 700, color: 'var(--text-muted)' }}>Average Margin</div>
                  <div className="tabular-nums" style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-main)' }}>
                    {formatPercent(metrics.avgMargin)}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>Operating ratio</div>
                </div>
              </div>
            </div>

            {/* Executive Summary Box */}
            <div style={{ padding: '1.15rem 1.35rem', backgroundColor: 'var(--bg-main)', borderRadius: 'var(--border-radius-md)', marginBottom: '1.5rem', border: '1px solid var(--border-color)', borderLeft: '4px solid var(--color-accent)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.45rem' }}>
                <Sparkles size={16} style={{ color: 'var(--color-accent)' }} />
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, margin: 0 }}>Executive Trend Review</h3>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.55, margin: 0 }}>
                {metrics.summaryText}
              </p>

              {metrics.bestMonth && metrics.worstMonth && filteredRecords.length >= 2 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.5rem', padding: '0.7rem 0.95rem', backgroundColor: 'var(--bg-surface)', borderRadius: 'var(--border-radius-sm)', border: '1px solid var(--border-color)', marginTop: '0.8rem', fontSize: '0.82rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Peak Period:</span>
                    <strong>{formatPeriod(metrics.bestMonth.date, 'short')}</strong>
                    <span className="tabular-nums" style={{ color: 'var(--color-success)', fontWeight: 700 }}>
                      {formatCurrency(metrics.bestMonth.profit ?? (metrics.bestMonth.revenue - metrics.bestMonth.expenses), currency, { signed: true })}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Lowest Period:</span>
                    <strong>{formatPeriod(metrics.worstMonth.date, 'short')}</strong>
                    <span className="tabular-nums" style={{ color: (metrics.worstMonth.profit ?? (metrics.worstMonth.revenue - metrics.worstMonth.expenses)) >= 0 ? 'var(--text-secondary)' : 'var(--color-danger)', fontWeight: 700 }}>
                      {formatCurrency(metrics.worstMonth.profit ?? (metrics.worstMonth.revenue - metrics.worstMonth.expenses), currency)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Trend Chart */}
            <div style={{ marginBottom: '1.5rem', backgroundColor: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: 'var(--border-radius-md)', padding: '1.15rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h3 style={{ fontSize: '0.95rem', margin: 0, fontWeight: 700 }}>
                  Financial Performance Trend
                </h3>
                <span className="badge badge-neutral tabular-nums">Currency: {currency}</span>
              </div>

              <div style={{ width: '100%', height: '300px' }}>
                {isReady ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={filteredRecords} margin={{ top: 10, right: 20, left: 6, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                      <XAxis
                        dataKey="date"
                        stroke="var(--text-muted)"
                        fontSize={11}
                        tickLine={false}
                        tickFormatter={(v) => formatPeriod(v, 'short')}
                      />
                      <YAxis
                        stroke="var(--text-muted)"
                        fontSize={11}
                        tickLine={false}
                        tickFormatter={(value) => formatCompactNumber(value, currency)}
                      />
                      <Tooltip
                        labelFormatter={(label) => formatPeriod(label, 'short')}
                        formatter={(value, name) => [formatCurrency(value, currency), name]}
                        contentStyle={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-color)',
                          borderRadius: '8px',
                          fontSize: '0.82rem',
                        }}
                      />
                      <Legend verticalAlign="top" align="right" height={34} />
                      <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#64748B" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 2 }} />
                      <Line type="monotone" dataKey="profit" name="Profit" stroke="#059669" strokeWidth={2.5} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="skeleton" style={{ width: '100%', height: '100%' }} />
                )}
              </div>
            </div>

            {/* Detailed Ledger Table */}
            <div className="table-wrapper" style={{ borderRadius: 'var(--border-radius-md)', border: '1px solid var(--border-color)', overflowX: 'auto' }}>
              <table className="data-table" style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Period</th>
                    <th style={{ textAlign: 'right' }}>Revenue</th>
                    <th style={{ textAlign: 'right' }}>Expenses</th>
                    <th style={{ textAlign: 'right' }}>Rent</th>
                    <th style={{ textAlign: 'right' }}>Personnel</th>
                    <th style={{ textAlign: 'right' }}>Marketing</th>
                    <th style={{ textAlign: 'right' }}>Materials</th>
                    <th style={{ textAlign: 'right' }}>Other</th>
                    <th style={{ textAlign: 'right' }}>Uncategorized</th>
                    <th style={{ textAlign: 'right' }}>Net Profit</th>
                    <th style={{ textAlign: 'right' }}>Margin</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((record, index) => {
                    const rev = Number(record.revenue) || 0;
                    const exp = Number(record.expenses) || 0;
                    const prof = record.profit !== undefined && !Number.isNaN(Number(record.profit)) ? Number(record.profit) : rev - exp;
                    const margin = rev > 0 ? (prof / rev) * 100 : 0;
                    const uncat = getUncategorized(record);

                    return (
                      <tr key={record.id || index}>
                        <td style={{ fontWeight: 600 }}>{formatPeriod(record.date, 'short')}</td>
                        <td className="tabular-nums" style={{ textAlign: 'right' }}>{formatCurrency(rev, currency)}</td>
                        <td className="tabular-nums" style={{ textAlign: 'right' }}>{formatCurrency(exp, currency)}</td>
                        <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--text-muted)' }}>{formatCurrency(record.rent_expense || 0, currency)}</td>
                        <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--text-muted)' }}>{formatCurrency(record.personnel_expense || 0, currency)}</td>
                        <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--text-muted)' }}>{formatCurrency(record.marketing_expense || 0, currency)}</td>
                        <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--text-muted)' }}>{formatCurrency(record.material_expense || 0, currency)}</td>
                        <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--text-muted)' }}>{formatCurrency(record.other_expense || 0, currency)}</td>
                        <td className="tabular-nums" style={{ textAlign: 'right', color: 'var(--text-muted)' }}>{formatCurrency(uncat, currency)}</td>
                        <td className="tabular-nums" style={{ textAlign: 'right', fontWeight: 700, color: prof >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                          {formatCurrency(prof, currency)}
                        </td>
                        <td className="tabular-nums" style={{ textAlign: 'right', fontWeight: 600 }}>
                          {formatPercent(margin)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr style={{ backgroundColor: 'var(--bg-secondary)', borderTop: '2px solid var(--border-color)', fontWeight: 700 }}>
                    <td>Total / Avg</td>
                    <td className="tabular-nums" style={{ textAlign: 'right' }}>{formatCurrency(metrics.totalRevenue, currency)}</td>
                    <td className="tabular-nums" style={{ textAlign: 'right' }}>{formatCurrency(metrics.totalExpenses, currency)}</td>
                    <td className="tabular-nums" style={{ textAlign: 'right' }}>{formatCurrency(metrics.totalRent, currency)}</td>
                    <td className="tabular-nums" style={{ textAlign: 'right' }}>{formatCurrency(metrics.totalPersonnel, currency)}</td>
                    <td className="tabular-nums" style={{ textAlign: 'right' }}>{formatCurrency(metrics.totalMarketing, currency)}</td>
                    <td className="tabular-nums" style={{ textAlign: 'right' }}>{formatCurrency(metrics.totalMaterial, currency)}</td>
                    <td className="tabular-nums" style={{ textAlign: 'right' }}>{formatCurrency(metrics.totalOther, currency)}</td>
                    <td className="tabular-nums" style={{ textAlign: 'right' }}>{formatCurrency(metrics.totalUncategorized, currency)}</td>
                    <td className="tabular-nums" style={{ textAlign: 'right', color: metrics.totalProfit >= 0 ? 'var(--color-success)' : 'var(--color-danger)' }}>
                      {formatCurrency(metrics.totalProfit, currency)}
                    </td>
                    <td className="tabular-nums" style={{ textAlign: 'right' }}>{formatPercent(metrics.avgMargin)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Reports;
