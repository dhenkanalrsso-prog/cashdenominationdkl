import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Banknote,
  Coins,
  Plus,
  Minus,
  RefreshCw,
  FileSpreadsheet,
  History,
  User,
  Calendar,
  MapPin,
  Bookmark,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Sparkles,
  HelpCircle,
  Briefcase,
  Trash2,
  Settings,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  FileText,
  Search,
  Check,
  Sun,
  Moon
} from 'lucide-react';
import { SavedAudit, DenominationItem, ScheduleItem } from './types';

// --- INDIAN NUMBER TO WORDS CONVERTER ---
function convertNumberToWords(num: number): string {
  if (num === 0) return 'Zero Rupees Only';
  
  const a = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function g(n: number): string {
    if (n < 20) return a[n];
    const digit = n % 10;
    return b[Math.floor(n / 10)] + (digit ? ' ' + a[digit] : '');
  }

  function h(n: number): string {
    if (n === 0) return '';
    let str = '';
    if (n >= 100) {
      str += a[Math.floor(n / 100)] + ' Hundred';
      n %= 100;
      if (n > 0) str += ' and ';
    }
    str += g(n);
    return str.trim();
  }

  let temp = Math.floor(num);
  let words = '';
  
  // Crores (1,00,00,000)
  if (temp >= 10000000) {
    const crores = Math.floor(temp / 10000000);
    words += h(crores) + ' Crore ';
    temp %= 10000000;
  }
  
  // Lakhs (1,00,000)
  if (temp >= 100000) {
    const lakhs = Math.floor(temp / 100000);
    words += h(lakhs) + ' Lakh ';
    temp %= 100000;
  }
  
  // Thousands (1,000)
  if (temp >= 1000) {
    const thousands = Math.floor(temp / 1000);
    words += h(thousands) + ' Thousand ';
    temp %= 1000;
  }
  
  // Hundreds/Tens/Ones
  if (temp > 0) {
    words += h(temp);
  }
  
  let result = words.trim() + ' Rupees';
  
  // Paisa
  const paisa = Math.round((num - Math.floor(num)) * 100);
  if (paisa > 0) {
    result += ' and ' + h(paisa) + ' Paisa';
  }
  
  return result + ' Only';
}

export default function App() {
  // --- STATE ---
  const [postOfficeName, setPostOfficeName] = useState('Dhenkanal RS SO');
  const [operatorName, setOperatorName] = useState('');
  const [auditDate, setAuditDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [remarks, setRemarks] = useState('');

  // Navigation view state (matcher vs day-end cash counter)
  const [currentView, setCurrentView] = useState<'matcher' | 'counting'>('matcher');

  // Mobile Tab state for tabbed navigation on smaller mobile screens
  const [mobileTab, setMobileTab] = useState<'cash' | 'schedules'>('cash');

  // Detect if running inside iframe sandbox
  const [isInIframe, setIsInIframe] = useState(false);
  useEffect(() => {
    setIsInIframe(window.self !== window.top);
  }, []);

  // Dark mode state with local storage persistence
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('indiapost_dark_mode');
    return saved === 'true';
  });

  useEffect(() => {
    localStorage.setItem('indiapost_dark_mode', String(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Default denominations from the user request
  const defaultDenoms = [500, 200, 100, 50, 20, 10];
  
  // We also support auxiliary denominations (like coins or higher banknotes)
  const auxDenoms = [5, 2, 1];

  // Selected state of active denominations
  const [showAux, setShowAux] = useState(false);

  // Cash counts for Master worksheet
  const [denomCounts, setDenomCounts] = useState<Record<number, number | ''>>({
    500: '',
    200: '',
    100: '',
    50: '',
    20: '',
    10: '',
    5: '',
    2: '',
    1: '',
  });

  // Decoupled Cash counts for Day-End Cash Denomination page
  const [dayEndDenomCounts, setDayEndDenomCounts] = useState<Record<number, number | ''>>({
    500: '',
    200: '',
    100: '',
    50: '',
    20: '',
    10: '',
    5: '',
    2: '',
    1: '',
  });

  // Schedule list (starts with 10 rows as requested)
  const [schedules, setSchedules] = useState<ScheduleItem[]>(() => 
    Array.from({ length: 10 }, (_, i) => ({
      id: i + 1,
      label: `Schedule ${i + 1}`,
      amount: '',
    }))
  );

  // Saved audits history
  const [history, setHistory] = useState<SavedAudit[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [searchHistory, setSearchHistory] = useState('');

  // Active inputs reference for arrow key navigation
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Success state for toast/alerts
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'info'; text: string } | null>(null);

  // --- LOCAL STORAGE & INIT ---
  useEffect(() => {
    // Load historical sessions
    const savedHistory = localStorage.getItem('indiapost_audit_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error('Error loading history from localStorage', e);
      }
    }

    // Load active session state
    const savedActiveState = localStorage.getItem('indiapost_active_session');
    if (savedActiveState) {
      try {
        const parsed = JSON.parse(savedActiveState);
        if (parsed.postOfficeName) setPostOfficeName(parsed.postOfficeName);
        if (parsed.operatorName) setOperatorName(parsed.operatorName);
        if (parsed.denomCounts) setDenomCounts(parsed.denomCounts);
        if (parsed.dayEndDenomCounts) setDayEndDenomCounts(parsed.dayEndDenomCounts);
        if (parsed.schedules) setSchedules(parsed.schedules);
        if (parsed.remarks) setRemarks(parsed.remarks);
        if (parsed.showAux !== undefined) setShowAux(parsed.showAux);
      } catch (e) {
        console.error('Error loading active session state', e);
      }
    }
  }, []);

  // Save active session state dynamically
  useEffect(() => {
    const stateToSave = {
      postOfficeName,
      operatorName,
      denomCounts,
      dayEndDenomCounts,
      schedules,
      remarks,
      showAux,
    };
    localStorage.setItem('indiapost_active_session', JSON.stringify(stateToSave));
  }, [postOfficeName, operatorName, denomCounts, dayEndDenomCounts, schedules, remarks, showAux]);

  // Show auto-dismiss toast helper
  const showToast = (text: string, type: 'success' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // --- ARROW KEY NAVIGATION SYSTEM ---
  const handleKeyDown = (e: React.KeyboardEvent, currentId: string) => {
    const keys = Object.keys(inputRefs.current).filter(k => inputRefs.current[k] !== null);
    const currentIndex = keys.indexOf(currentId);

    if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      const nextId = keys[currentIndex + 1];
      if (nextId && inputRefs.current[nextId]) {
        inputRefs.current[nextId]?.focus();
        inputRefs.current[nextId]?.select();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prevId = keys[currentIndex - 1];
      if (prevId && inputRefs.current[prevId]) {
        inputRefs.current[prevId]?.focus();
        inputRefs.current[prevId]?.select();
      }
    }
  };

  // --- CORE COMPUTATIONS ---
  // Format to standard Indian format (e.g. 10,00,000.00)
  const formatINR = (val: number): string => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
    }).format(val);
  };

  // List of active denominations (either all or only the default 6)
  const activeDenominations = showAux 
    ? [500, 200, 100, 50, 20, 10, 5, 2, 1] 
    : defaultDenoms;

  // Calculate cash subtotal for Master Matcher
  let totalCashValue = 0;
  let totalCashPieces = 0;
  let estimatedWeightGrams = 0; // standard notes weight is approx 0.9g, coins weigh more
  
  activeDenominations.forEach((val) => {
    const qty = denomCounts[val] || 0;
    totalCashValue += val * Number(qty);
    totalCashPieces += Number(qty);

    // Approximate weight estimation
    if (val >= 10) {
      estimatedWeightGrams += Number(qty) * 0.9; // paper note
    } else {
      estimatedWeightGrams += Number(qty) * 6.0; // standard Indian coins are around 5-8 grams
    }
  });

  // Calculate day-end cash subtotal (Decoupled completely)
  let dayEndTotalCashValue = 0;
  let dayEndTotalCashPieces = 0;
  let dayEndEstimatedWeightGrams = 0;
  
  [500, 200, 100, 50, 20, 10, 5, 2, 1].forEach((val) => {
    const qty = dayEndDenomCounts[val] || 0;
    dayEndTotalCashValue += val * Number(qty);
    dayEndTotalCashPieces += Number(qty);

    // Approximate weight estimation
    if (val >= 10) {
      dayEndEstimatedWeightGrams += Number(qty) * 0.9; // paper note
    } else {
      dayEndEstimatedWeightGrams += Number(qty) * 6.0; // coin
    }
  });

  // Calculate schedule subtotal
  const totalSchedulesValue = schedules.reduce((sum, item) => {
    const val = item.amount === '' ? 0 : Number(item.amount);
    return sum + val;
  }, 0);

  const differenceValue = totalCashValue - totalSchedulesValue;
  const isMatched = Math.abs(differenceValue) < 0.01;
  const isSurplus = differenceValue > 0;

  // --- ACTIONS ---
  const handleQtyChange = (val: number, newQty: number | '') => {
    if (newQty !== '' && newQty < 0) return;
    setDenomCounts(prev => ({
      ...prev,
      [val]: newQty,
    }));
  };

  const handleDayEndQtyChange = (val: number, newQty: number | '') => {
    if (newQty !== '' && newQty < 0) return;
    setDayEndDenomCounts(prev => ({
      ...prev,
      [val]: newQty,
    }));
  };

  const handleScheduleChange = (id: number, amountStr: string) => {
    const updated = schedules.map(item => {
      if (item.id === id) {
        if (amountStr === '') {
          return { ...item, amount: '' as const };
        }
        const numeric = parseFloat(amountStr);
        return { ...item, amount: isNaN(numeric) ? item.amount : numeric };
      }
      return item;
    });
    setSchedules(updated);
  };

  const handleScheduleLabelChange = (id: number, newLabel: string) => {
    const updated = schedules.map(item => {
      if (item.id === id) {
        return { ...item, label: newLabel };
      }
      return item;
    });
    setSchedules(updated);
  };

  const handleAddScheduleRow = () => {
    const nextId = schedules.length > 0 ? Math.max(...schedules.map(s => s.id)) + 1 : 1;
    setSchedules(prev => [
      ...prev,
      {
        id: nextId,
        label: `Schedule ${nextId}`,
        amount: '',
      }
    ]);
    showToast('New Agent Schedule Row Added', 'info');
  };

  const handleRemoveScheduleRow = (id: number) => {
    const idx = schedules.findIndex(item => item.id === id);
    if (idx !== -1 && idx < 10) {
      showToast('The first 10 schedule rows are locked and cannot be deleted.', 'info');
      return;
    }
    setSchedules(prev => prev.filter(item => item.id !== id));
    showToast('Agent Schedule Row Deleted', 'info');
  };

  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to reset the entire worksheet? All denomination counts and schedule amounts will be deleted.')) {
      // Clear denomination counts
      const resetCounts = { ...denomCounts };
      Object.keys(resetCounts).forEach(k => {
        resetCounts[Number(k)] = '';
      });
      setDenomCounts(resetCounts);

      // Clear schedules
      const resetSchedules = schedules.map(s => ({ ...s, amount: '' as const }));
      setSchedules(resetSchedules);

      setRemarks('');
      showToast('Worksheet reset completed');
    }
  };

  const handleSaveAuditToHistory = () => {
    if (totalCashValue === 0 && totalSchedulesValue === 0) {
      alert('Cannot save an empty sheet. Please enter some denominations or schedules.');
      return;
    }

    const title = `${postOfficeName} - ${operatorName || 'Auditor'} (${formatINR(totalCashValue)})`;
    const newAudit: SavedAudit = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      title,
      denominations: activeDenominations.reduce((acc, val) => {
        acc[val] = Number(denomCounts[val] || 0);
        return acc;
      }, {} as Record<number, number>),
      schedules: schedules.map(s => ({
        id: s.id,
        label: s.label,
        amount: s.amount === '' ? 0 : Number(s.amount),
      })),
      totalCash: totalCashValue,
      totalSchedules: totalSchedulesValue,
      difference: differenceValue,
      notes: remarks,
    };

    const updatedHistory = [newAudit, ...history];
    setHistory(updatedHistory);
    localStorage.setItem('indiapost_audit_history', JSON.stringify(updatedHistory));
    showToast('Audit report saved to local history');
  };

  const handleLoadAudit = (audit: SavedAudit) => {
    if (window.confirm(`Load audit for "${audit.title}"? This will overwrite your current screen inputs.`)) {
      // Update denomination counts
      const newCounts = { ...denomCounts };
      // Clear current first
      Object.keys(newCounts).forEach(k => {
        newCounts[Number(k)] = '';
      });
      // Populate saved
      Object.entries(audit.denominations).forEach(([val, qty]) => {
        newCounts[Number(val)] = qty === 0 ? '' : qty;
      });
      setDenomCounts(newCounts);

      // Enable auxiliary denoms if any saved denomination falls outside standard default
      const hasAuxValues = Object.entries(audit.denominations).some(([val, qty]) => {
        return qty > 0 && auxDenoms.includes(Number(val));
      });
      if (hasAuxValues) {
        setShowAux(true);
      }

      // Populate schedules
      setSchedules(
        audit.schedules.map(s => ({
          id: s.id,
          label: s.label,
          amount: s.amount === 0 ? '' : s.amount,
        }))
      );

      if (audit.notes) setRemarks(audit.notes);
      
      showToast('Audit report loaded successfully');
    }
  };

  const handleDeleteAudit = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm('Delete this audit log permanently?')) {
      const updated = history.filter(item => item.id !== id);
      setHistory(updated);
      localStorage.setItem('indiapost_audit_history', JSON.stringify(updated));
      showToast('Audit log removed');
    }
  };

  // --- EXPORT TO EXCEL GENERATOR (HTML METHOD WITH INJECTED STYLING) AND CLIPBOARD TSV FALLBACK ---
  const handleExportExcel = () => {
    const today = new Date().toLocaleDateString('en-IN');
    const isMatchedStr = isMatched ? 'BALANCED' : (isSurplus ? 'EXCESS CASH (SURPLUS)' : 'SHORT CASH (DEFICIT)');
    const varianceColor = isMatched ? '#16a34a' : (isSurplus ? '#eab308' : '#dc2626');

    // 1. Generate and Copy to Clipboard (TSV Format)
    let tsv = `भारतीय डाक / INDIA POST - DENOMINATION & AGENT SCHEDULE MATCHING REPORT\r\n`;
    tsv += `Post Office:\t${postOfficeName}\tOperator/Auditor:\t${operatorName || 'N/A'}\tDate:\t${auditDate}\r\n\r\n`;
    tsv += `PHYSICAL CASH BREAKDOWN\t\t\tAGENT PAPER SCHEDULES\t\r\n`;
    tsv += `Denomination\tQuantity\tValue\tAgent/Schedule Description\tSchedule Value\r\n`;
    
    const maxLength = Math.max(activeDenominations.length, schedules.length);
    for (let i = 0; i < maxLength; i++) {
      // Cash columns
      if (i < activeDenominations.length) {
        const val = activeDenominations[i];
        const qty = denomCounts[val] || 0;
        const subtotal = val * Number(qty);
        tsv += `Rs. ${val}\t${qty}\tRs. ${subtotal.toFixed(2)}`;
      } else {
        tsv += `\t\t`;
      }
      
      tsv += `\t`;
      
      // Schedule columns
      if (i < schedules.length) {
        const item = schedules[i];
        const amt = item.amount === '' ? 0 : Number(item.amount);
        tsv += `${item.label}\tRs. ${amt.toFixed(2)}`;
      } else {
        tsv += `\t`;
      }
      tsv += `\r\n`;
    }
    
    tsv += `\r\n`;
    tsv += `TOTALS & VARIANCE\r\n`;
    tsv += `Total Physical Cash (A):\t${totalCashPieces} pcs\tRs. ${totalCashValue.toFixed(2)}\tTotal Scheduled Value (B):\tRs. ${totalSchedulesValue.toFixed(2)}\r\n`;
    tsv += `Variance (A - B):\tRs. ${differenceValue.toFixed(2)}\tResult:\t${isMatchedStr}\r\n`;
    
    if (remarks.trim()) {
      tsv += `Remarks:\t${remarks}\r\n`;
    }

    try {
      navigator.clipboard.writeText(tsv);
    } catch (err) {
      console.error('Failed to copy to clipboard', err);
    }

    // 2. HTML Excel Method for Native Download
    let excelData = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; }
        .header { background-color: #d9232d; color: white; text-align: center; font-size: 16pt; font-weight: bold; height: 40px; }
        .subheader { background-color: #ffdf00; color: #1e293b; text-align: center; font-size: 11pt; font-weight: bold; height: 24px; }
        .section-title { font-size: 12pt; font-weight: bold; background-color: #f1f5f9; color: #1e293b; padding: 6px; }
        .col-header { background-color: #e2e8f0; font-weight: bold; text-align: center; }
        .number { text-align: right; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .qty { text-align: center; }
        .total-row { font-weight: bold; background-color: #f8fafc; }
        .status-box { font-weight: bold; color: white; text-align: center; }
      </style>
    </head>
    <body>
      <table border="1" cellpadding="5" cellspacing="0">
        <!-- India Post Brand Header -->
        <tr>
          <th colspan="5" class="header">भारतीय डाक / INDIA POST</th>
        </tr>
        <tr>
          <th colspan="5" class="subheader">DENOMINATION & AGENT SCHEDULE MATCHING REPORT</th>
        </tr>
        
        <!-- Metadata -->
        <tr>
          <td colspan="2"><b>Post Office Name:</b></td>
          <td colspan="3">${postOfficeName}</td>
        </tr>
        <tr>
          <td colspan="2"><b>Operator / Auditor:</b></td>
          <td colspan="3">${operatorName || 'N/A'}</td>
        </tr>
        <tr>
          <td colspan="2"><b>Verification Date:</b></td>
          <td colspan="3">${auditDate}</td>
        </tr>
        <tr>
          <td colspan="5" style="height: 15px;"></td>
        </tr>

        <!-- Split Headings -->
        <tr>
          <th colspan="3" class="section-title">💵 PHYSICAL CASH BREAKDOWN</th>
          <th colspan="2" class="section-title">📋 AGENT PAPER SCHEDULES</th>
        </tr>

        <tr>
          <!-- Cash Headers -->
          <td class="col-header">Denomination</td>
          <td class="col-header">Quantity</td>
          <td class="col-header">Total Value</td>
          <!-- Schedule Headers -->
          <td class="col-header">Agent/Schedule Description</td>
          <td class="col-header">Schedule Value</td>
        </tr>
    `;

    for (let i = 0; i < maxLength; i++) {
      excelData += `<tr>`;

      // Cash Column Data
      if (i < activeDenominations.length) {
        const val = activeDenominations[i];
        const qty = denomCounts[val] || 0;
        const subtotal = val * Number(qty);
        excelData += `
          <td>Rs. ${val}</td>
          <td class="qty">${qty || 0}</td>
          <td class="number">Rs. ${subtotal.toFixed(2)}</td>
        `;
      } else {
        excelData += `<td></td><td></td><td></td>`;
      }

      // Schedule Column Data
      if (i < schedules.length) {
        const item = schedules[i];
        const amt = item.amount === '' ? 0 : Number(item.amount);
        excelData += `
          <td>${item.label}</td>
          <td class="number">Rs. ${amt.toFixed(2)}</td>
        `;
      } else {
        excelData += `<td></td><td></td>`;
      }

      excelData += `</tr>`;
    }

    // Totals Rows
    excelData += `
      <tr class="total-row">
        <td><b>Total Physical Cash (A)</b></td>
        <td class="qty"><b>${totalCashPieces} pcs</b></td>
        <td class="number"><b>Rs. ${totalCashValue.toFixed(2)}</b></td>
        <td><b>Total Scheduled Value (B)</b></td>
        <td class="number"><b>Rs. ${totalSchedulesValue.toFixed(2)}</b></td>
      </tr>
      <tr>
        <td colspan="5" style="height: 20px;"></td>
      </tr>

      <!-- Verification Audit Status Section -->
      <tr>
        <th colspan="5" class="section-title">VERIFICATION STATUS SUMMARY</th>
      </tr>
      <tr>
        <td colspan="3"><b>Total Cash Assets (A):</b></td>
        <td colspan="2" class="number" style="font-weight: bold;">Rs. ${totalCashValue.toFixed(2)}</td>
      </tr>
      <tr>
        <td colspan="3"><b>Total Scheduled Liabilities (B):</b></td>
        <td colspan="2" class="number" style="font-weight: bold;">Rs. ${totalSchedulesValue.toFixed(2)}</td>
      </tr>
      <tr>
        <td colspan="3"><b>Variance (A - B):</b></td>
        <td colspan="2" class="number" style="font-weight: bold; color: ${varianceColor};">
          ${differenceValue >= 0 ? '+' : ''}Rs. ${differenceValue.toFixed(2)}
        </td>
      </tr>
      <tr>
        <td colspan="3"><b>Result:</b></td>
        <td colspan="2" style="background-color: ${varianceColor}; color: white; text-align: center; font-weight: bold;">
          ${isMatchedStr}
        </td>
      </tr>
    `;

    if (remarks.trim()) {
      excelData += `
        <tr>
          <td colspan="5" style="height: 10px;"></td>
        </tr>
        <tr>
          <td colspan="1" valign="top"><b>Office Remarks:</b></td>
          <td colspan="4">${remarks}</td>
        </tr>
      `;
    }

    excelData += `
      </table>
    </body>
    </html>
    `;

    const blob = new Blob([excelData], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `IndiaPost_Cash_Audit_${postOfficeName.replace(/\s+/g, '_')}_${today}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Excel downloaded & copied to clipboard! Paste directly (Ctrl+V) in Excel.');
  };

  const handlePrint = () => {
    window.print();
    showToast('Print command sent. If blocked by sandbox, open app in a new tab!', 'info');
  };

  const handleDownloadDenomExcel = () => {
    const today = new Date().toISOString().split('T')[0];
    
    let excelData = `
    <html xmlns:o="urn:schemas-microsoft-excel:office:office" xmlns:x="urn:schemas-microsoft-excel:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; }
        .header { background-color: #d9232d; color: white; text-align: center; font-size: 16pt; font-weight: bold; height: 40px; }
        .subheader { background-color: #ffdf00; color: #1e293b; text-align: center; font-size: 11pt; font-weight: bold; height: 24px; }
        .section-title { font-size: 12pt; font-weight: bold; background-color: #f1f5f9; color: #1e293b; padding: 6px; }
        .col-header { background-color: #e2e8f0; font-weight: bold; text-align: center; }
        .number { text-align: right; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .qty { text-align: center; }
        .total-row { font-weight: bold; background-color: #f8fafc; }
      </style>
    </head>
    <body>
      <table border="1" cellpadding="5" cellspacing="0">
        <!-- India Post Brand Header -->
        <tr>
          <th colspan="3" class="header">भारतीय डाक / INDIA POST</th>
        </tr>
        <tr>
          <th colspan="3" class="subheader">DAILY CASH DENOMINATION & VAULT SHEET</th>
        </tr>
        
        <!-- Metadata -->
        <tr>
          <td><b>Post Office Name:</b></td>
          <td colspan="2">${postOfficeName}</td>
        </tr>
        <tr>
          <td><b>Treasurer / Operator:</b></td>
          <td colspan="2">${operatorName || 'Treasurer'}</td>
        </tr>
        <tr>
          <td><b>Counting Date:</b></td>
          <td colspan="2">${auditDate}</td>
        </tr>
        <tr>
          <td colspan="3" style="height: 15px;"></td>
        </tr>

        <!-- Table Headers -->
        <tr>
          <td class="col-header">Denomination</td>
          <td class="col-header">Quantity / Pieces</td>
          <td class="col-header">Total Value</td>
        </tr>
    `;

    const denoms = [500, 200, 100, 50, 20, 10, 5, 2, 1];
    denoms.forEach((val) => {
      const qty = dayEndDenomCounts[val] || 0;
      const subtotal = val * Number(qty);
      excelData += `
        <tr>
          <td>Rs. ${val}</td>
          <td class="qty">${qty || 0}</td>
          <td class="number">Rs. ${subtotal.toFixed(2)}</td>
        </tr>
      `;
    });

    excelData += `
      <!-- Total Row -->
      <tr class="total-row">
        <td><b>TOTAL CASH</b></td>
        <td class="qty"><b>${dayEndTotalCashPieces} pcs</b></td>
        <td class="number"><b>Rs. ${dayEndTotalCashValue.toFixed(2)}</b></td>
      </tr>
      <tr>
        <td colspan="3" style="height: 15px;"></td>
      </tr>

      <!-- Amount in Words -->
      <tr>
        <td><b>Amount in Words:</b></td>
        <td colspan="2" style="font-style: italic;">${convertNumberToWords(dayEndTotalCashValue)}</td>
      </tr>
    `;

    if (remarks.trim()) {
      excelData += `
        <tr>
          <td><b>Remarks:</b></td>
          <td colspan="2">${remarks}</td>
        </tr>
      `;
    }

    excelData += `
        <tr>
          <td colspan="3" style="height: 30px;"></td>
        </tr>
        <!-- Signatures -->
        <tr>
          <td style="border: none;"><b>Treasurer Signature</b></td>
          <td style="border: none;"></td>
          <td style="border: none; text-align: right;"><b>Supervisor Signature</b></td>
        </tr>
      </table>
    </body>
    </html>
    `;

    const blob = new Blob([excelData], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `IndiaPost_Cash_Denomination_${postOfficeName.replace(/\s+/g, '_')}_${auditDate}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Excel Sheet downloaded successfully!', 'success');
  };

  // Filter historical items based on search query
  const filteredHistory = history.filter(item => 
    item.title.toLowerCase().includes(searchHistory.toLowerCase()) ||
    (item.notes && item.notes.toLowerCase().includes(searchHistory.toLowerCase()))
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200 flex flex-col font-sans selection:bg-rose-100 dark:selection:bg-slate-800 selection:text-rose-900 dark:selection:text-slate-100">
      
      {/* Dynamic Toast Message */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center space-x-3 border border-slate-700/80"
          >
            {toastMessage.type === 'success' ? (
              <div className="bg-emerald-500 p-1 rounded-full text-white">
                <Check className="h-4 w-4" />
              </div>
            ) : (
              <div className="bg-blue-500 p-1 rounded-full text-white">
                <Sparkles className="h-4 w-4" />
              </div>
            )}
            <span className="text-sm font-semibold tracking-wide font-sans">
              {toastMessage.text}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Decorative India Post Top Accent */}
      <div className="h-1.5 w-full bg-gradient-to-r from-ip-red via-ip-yellow to-ip-red no-print" />

      {/* BRAND HEADER (OFFICIAL RED & YELLOW BAND) */}
      <header className="bg-ip-red text-white text-center py-5 px-4 shadow-lg border-b-4 border-ip-yellow relative overflow-hidden no-print">
        {/* Subtle decorative background watermarks */}
        <div className="absolute top-0 right-0 -mr-12 -mt-12 w-48 h-48 bg-white/5 rounded-full pointer-events-none blur-xl" />
        <div className="absolute bottom-0 left-0 -ml-12 -mb-12 w-48 h-48 bg-ip-yellow/10 rounded-full pointer-events-none blur-xl" />

        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 relative z-10">
          <div className="flex items-center space-x-4">
            <div className="bg-ip-yellow text-ip-red p-2.5 rounded-2xl shadow-inner font-black text-2xl tracking-tighter flex items-center justify-center border-2 border-white/20">
              📯
            </div>
            <div className="text-left">
              <h1 className="text-xl sm:text-2xl font-black tracking-wider uppercase font-sans flex items-center gap-2">
                <span>भारतीय डाक / India Post</span>
              </h1>
              <p className="text-xs sm:text-sm font-semibold text-ip-yellow flex items-center gap-1.5 uppercase tracking-widest mt-0.5">
                <span>Denomination & Schedule Matcher</span>
                <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded text-white lowercase">pro</span>
              </p>
            </div>
          </div>

          {/* Quick Date Display & System Metadata */}
          <div className="flex flex-wrap items-center gap-3 no-print">
            <div className="bg-black/20 px-3 py-1.5 rounded-lg border border-white/10 text-xs font-mono text-ip-yellow flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              <span>{new Date().toLocaleDateString('en-IN', { dateStyle: 'medium' })}</span>
            </div>

            {/* View History Button */}
            <button
              onClick={() => setCurrentView(currentView === 'matcher' ? 'counting' : 'matcher')}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-all select-none touch-manipulation active:scale-95 ${
                currentView === 'counting'
                  ? 'bg-ip-yellow text-slate-900 border-ip-yellow'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
              }`}
            >
              <Banknote className="h-3.5 w-3.5" />
              <span>{currentView === 'counting' ? '📊 Matcher Worksheet' : '💵 Cash Denomination'}</span>
            </button>

            {/* View History Button */}
            <button
              onClick={() => setShowHistory(!showHistory)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-all ${
                showHistory 
                  ? 'bg-ip-yellow text-ip-red border-ip-yellow' 
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              <span>Saved Logs ({history.length})</span>
            </button>

            {/* Dark Mode Toggle Button */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="px-3 py-1.5 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 transition-all select-none touch-manipulation active:scale-95"
              title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            >
              {darkMode ? <Sun className="h-3.5 w-3.5 text-ip-yellow" /> : <Moon className="h-3.5 w-3.5 text-slate-200" />}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT */}
      <main className="flex-grow py-6 pb-28 md:pb-8 px-4 sm:px-6 max-w-[100%] mx-auto w-full">
        
        {/* IFRAME WARNING BANNER */}
        {isInIframe && (
          <div className="mb-6 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-2xl p-4 text-amber-800 dark:text-amber-200 text-xs sm:text-sm font-medium flex flex-col md:flex-row items-center justify-between gap-4 no-print shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-3.5 w-3.5 relative shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-amber-500"></span>
              </span>
              <span>
                <strong>Browser Preview Notice:</strong> Since the application is running inside a secure development frame, direct PDF downloads and Excel exporting might be restricted by your browser's sandboxing rules. Open the application in a new tab for native printing and downloads!
              </span>
            </div>
            <a
              href={window.location.href}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-ip-red hover:bg-red-700 text-white font-bold px-4 py-2 rounded-xl shadow-md transition-all flex items-center gap-2 text-xs uppercase tracking-wider shrink-0"
            >
              <span>Open in New Tab</span>
              <Sparkles className="h-3.5 w-3.5 text-ip-yellow" />
            </a>
          </div>
        )}

        {/* PRINT ONLY COGNIZABLE BRAND HEADER */}
        <div className="hidden print-only mb-6 border-b-2 border-slate-900 pb-4">
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-wider uppercase text-slate-900">भारतीय डाक / INDIA POST</h1>
            <h2 className="text-sm uppercase tracking-widest text-slate-500">
              {currentView === 'counting' ? 'Official Day-End Cash Denomination & Vault Balance Sheet' : 'Official Cash Verification & Agent Reconciliation'}
            </h2>
          </div>
          <div className="grid grid-cols-3 gap-4 mt-6 text-xs">
            <div><strong>Office:</strong> {postOfficeName}</div>
            <div><strong>Officer / Operator:</strong> {operatorName || 'System Verified'}</div>
            <div><strong>Verification Date:</strong> {new Date(auditDate).toLocaleDateString('en-IN', { dateStyle: 'long' })}</div>
            <div className="col-span-3 border-t border-slate-200 pt-1.5 font-bold text-slate-800">
              Prepared by: Kalandi Charan Sahoo, PA, Dhenkanal RS SO
            </div>
          </div>
        </div>

        {/* HISTORICAL SESSIONS PANEL (DRAWER) */}
        <AnimatePresence>
          {showHistory && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-850 shadow-md p-5 rounded-2xl mb-6 overflow-hidden no-print"
            >
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
                <div className="flex items-center space-x-2">
                  <History className="h-5 w-5 text-ip-red" />
                  <h3 className="font-sans font-bold text-slate-800 dark:text-slate-100 text-base">
                    Local Audit Archives & Logs
                  </h3>
                  <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-mono text-xs px-2.5 py-0.5 rounded-full">
                    {history.length} Saved Records
                  </span>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search history logs..."
                    value={searchHistory}
                    onChange={(e) => setSearchHistory(e.target.value)}
                    className="w-full pl-9 pr-4 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-lg text-xs focus:bg-white dark:focus:bg-slate-850 outline-none transition-all"
                  />
                </div>
              </div>

              {filteredHistory.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[300px] overflow-y-auto pr-1">
                  {filteredHistory.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleLoadAudit(item)}
                      className="group cursor-pointer p-4 border border-slate-150 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-ip-red/40 dark:hover:border-ip-red/40 transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex justify-between items-start gap-2">
                          <h4 className="font-bold text-slate-800 dark:text-slate-200 text-sm group-hover:text-ip-red dark:group-hover:text-red-400 transition-all truncate max-w-[80%]">
                            {item.title}
                          </h4>
                          <span className="text-[9px] uppercase font-mono bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-2 py-0.5 rounded text-slate-500 dark:text-slate-450">
                            ₹
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1 font-mono">
                          {new Date(item.timestamp).toLocaleString('en-IN')}
                        </p>
                        {item.notes && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 italic mt-2 line-clamp-2 border-l-2 border-slate-200 dark:border-slate-700 pl-2">
                            {item.notes}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                        <div>
                          <span className="text-[9px] uppercase text-slate-400 font-semibold block tracking-wider">
                            Cash Total
                          </span>
                          <span className="font-mono text-sm font-bold text-slate-800 dark:text-white">
                            {formatINR(item.totalCash)}
                          </span>
                        </div>

                        <div className="flex items-center space-x-1.5 opacity-80 group-hover:opacity-100">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full font-mono ${
                            Math.abs(item.difference) < 0.01
                              ? 'bg-emerald-50 dark:bg-emerald-950/45 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/50'
                              : item.difference > 0
                              ? 'bg-amber-50 dark:bg-amber-950/45 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50'
                              : 'bg-rose-50 dark:bg-rose-950/45 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50'
                          }`}>
                            {Math.abs(item.difference) < 0.01 
                              ? 'Balanced' 
                              : item.difference > 0 
                              ? `+${item.difference.toFixed(0)}` 
                              : `${item.difference.toFixed(0)}`}
                          </span>
                          <button
                            onClick={(e) => handleDeleteAudit(e, item.id)}
                            className="p-1 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded text-slate-400 dark:text-slate-500 hover:text-rose-500 dark:hover:text-rose-400 transition-colors"
                            title="Delete this record"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-400">
                  <Briefcase className="h-8 w-8 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
                  <p className="text-xs">No matching historical logs found in local cache.</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {currentView === 'matcher' ? (
          <>
            {/* MOBILE TABS (only shown on mobile screens) */}
        <div className="flex md:hidden bg-slate-200/60 dark:bg-slate-900/60 p-1.5 rounded-2xl mb-5 no-print gap-1 border border-slate-250 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setMobileTab('cash')}
            className={`flex-1 py-3 text-center rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${
              mobileTab === 'cash'
                ? 'bg-white dark:bg-slate-850 text-slate-950 dark:text-white shadow-md scale-[1.02]'
                : 'text-slate-500 dark:text-slate-400 active:bg-slate-300/40 dark:active:bg-slate-800/40 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Banknote className="h-4 w-4 text-ip-red" />
            <span>Cash Drawer</span>
            {totalCashValue > 0 && (
              <span className="bg-ip-red/10 text-ip-red text-[10px] px-2 py-0.5 rounded-full font-mono font-bold">
                {formatINR(totalCashValue)}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('schedules')}
            className={`flex-1 py-3 text-center rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${
              mobileTab === 'schedules'
                ? 'bg-white dark:bg-slate-850 text-slate-950 dark:text-white shadow-md scale-[1.02]'
                : 'text-slate-500 dark:text-slate-400 active:bg-slate-300/40 dark:active:bg-slate-800/40 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="h-4 w-4 text-agent-purple" />
            <span>Schedules</span>
            {totalSchedulesValue > 0 && (
              <span className="bg-agent-purple/10 text-agent-purple text-[10px] px-2 py-0.5 rounded-full font-mono font-bold">
                {formatINR(totalSchedulesValue)}
              </span>
            )}
          </button>
        </div>

        {/* SUB-HEADER INFO INPUT CARDS (NO PRINT) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 p-5 rounded-2xl shadow-sm no-print mb-6">
          <div className="space-y-1 hidden md:block">
            <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-ip-red" />
              <span>Post Office Name</span>
            </label>
            <input
              type="text"
              value={postOfficeName}
              onChange={(e) => setPostOfficeName(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-sm text-slate-855 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-850 focus:border-ip-red focus:ring-2 focus:ring-ip-red/20 outline-none transition-all"
            />
          </div>
          <div className="space-y-1 hidden md:block">
            <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-ip-red" />
              <span>Treasurer / Operator</span>
            </label>
            <input
              type="text"
              placeholder="Enter operator name"
              value={operatorName}
              onChange={(e) => setOperatorName(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-sm text-slate-855 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-850 focus:border-ip-red focus:ring-2 focus:ring-ip-red/20 outline-none transition-all"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-ip-red" />
              <span>Audit / Counting Date</span>
            </label>
            <input
              type="date"
              value={auditDate}
              onChange={(e) => setAuditDate(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-bold text-sm text-slate-855 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-850 focus:border-ip-red focus:ring-2 focus:ring-ip-red/20 outline-none transition-all"
            />
          </div>
        </div>

        {/* COMPACT MAIN TWO-COLUMN SPLIT GRID */}
        <div className="desktop-split-grid flex flex-col md:flex-row gap-6">
          
          {/* LEFT COLUMN: CASH DENOMINATIONS */}
          <div className={`left-panel flex-1 w-full md:w-1/2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden ${
            mobileTab === 'cash' ? 'block' : 'hidden md:block'
          }`}>
            
            {/* Header Section */}
            <div className="bg-gradient-to-r from-slate-50 to-white dark:from-slate-850 dark:to-slate-900 px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="section-title !mb-0 !pb-0 !border-none flex flex-col sm:flex-row sm:items-center gap-2">
                <span className="text-base font-bold text-slate-800 dark:text-white">💵 Cash Drawer</span>
                <button
                  type="button"
                  onClick={() => setShowAux(!showAux)}
                  className={`text-[10px] px-2.5 py-1 rounded-lg border font-bold transition-all uppercase tracking-wider text-center cursor-pointer select-none touch-manipulation active:scale-95 ${
                    showAux 
                      ? 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300' 
                      : 'bg-ip-red/5 dark:bg-ip-red/10 border-ip-red/20 text-ip-red hover:bg-ip-red/10 dark:hover:bg-ip-red/20'
                  }`}
                >
                  {showAux ? 'Hide Aux/Coins' : 'Show All Coins'}
                </button>
              </div>

              <div className="text-right no-print">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Cash Subtotal (A)
                </span>
                <span className="font-mono text-lg font-black text-slate-900 dark:text-white">
                  {formatINR(totalCashValue)}
                </span>
              </div>
            </div>

            {/* Core Denomination Table list */}
            <div className="card-content !p-0">
              
              {/* Header Titles row */}
              <div className="table-header bg-slate-50 dark:bg-slate-850 px-3 sm:px-5 py-3 text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center border-b border-slate-200 dark:border-slate-800">
                <span className="w-1/4">Denom</span>
                <span className="w-12 text-center text-slate-300 dark:text-slate-700"></span>
                <span className="flex-grow text-center">Quantity (No. of notes)</span>
                <span className="w-1/3 text-right">Subtotal Value</span>
              </div>

              {/* Rows */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800/60 max-h-[640px] overflow-y-auto">
                {activeDenominations.map((val) => {
                  const qty = denomCounts[val];
                  const subTotal = val * Number(qty || 0);
                  const isCore = defaultDenoms.includes(val);

                  return (
                    <div
                      key={val}
                      className={`px-3 sm:px-5 py-3 flex items-center gap-1.5 sm:gap-4 hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors ${
                        !isCore ? 'bg-slate-50/20 dark:bg-slate-900/40' : ''
                      }`}
                    >
                      {/* Denomination Value Label */}
                      <div className="w-1/4 flex items-center space-x-1.5 sm:space-x-2.5">
                        <div className={`p-1.5 rounded-lg ${
                          val >= 100 
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400' 
                            : 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
                        }`}>
                          {val >= 10 ? (
                            <Banknote className="h-4.5 w-4.5" />
                          ) : (
                            <Coins className="h-4.5 w-4.5" />
                          )}
                        </div>
                        <div>
                          <span className="font-mono font-bold text-slate-800 dark:text-slate-200 text-sm sm:text-base">
                            ₹{val}
                          </span>
                        </div>
                      </div>

                      {/* Multiply sign */}
                      <span className="w-12 text-center text-slate-300 dark:text-slate-700 font-bold">×</span>

                      {/* Quantity Input Field */}
                      <div className="flex-grow flex items-center justify-center max-w-[120px] mx-auto no-print">
                        <input
                          type="number"
                          ref={(el) => (inputRefs.current[`qty-${val}`] = el)}
                          value={qty}
                          placeholder="0"
                          min="0"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          className="input-qty w-full text-center font-mono font-bold text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-850 focus:border-ip-red focus:ring-2 focus:ring-ip-red/20 focus:outline-none rounded-xl py-2.5 text-base md:text-sm transition-all"
                          onChange={(e) => {
                            const valStr = e.target.value;
                            if (valStr === '') {
                              handleQtyChange(val, '');
                            } else {
                              const parsed = parseInt(valStr, 10);
                              handleQtyChange(val, isNaN(parsed) ? '' : parsed);
                            }
                          }}
                          onKeyDown={(e) => handleKeyDown(e, `qty-${val}`)}
                        />
                      </div>

                      {/* Display for Print Mode */}
                      <span className="hidden print-only flex-grow text-center font-mono font-semibold text-slate-700">
                        {qty || 0}
                      </span>

                      {/* Total Value column */}
                      <div className="w-1/3 text-right">
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-100 text-sm sm:text-base">
                          {formatINR(subTotal)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Subtotal metrics footer inside panel */}
              <div className="bg-slate-50 dark:bg-slate-850/40 border-t border-slate-200 dark:border-slate-800 px-5 py-3 flex justify-between items-center text-xs text-slate-500 dark:text-slate-400 font-medium">
                <span className="flex items-center gap-1.5">
                  <Coins className="h-3.5 w-3.5 text-slate-400" />
                  <span>Pieces Counted: <strong className="font-mono text-slate-700 dark:text-slate-300">{totalCashPieces} pcs</strong></span>
                </span>
                <span>Estimated Weight: <strong className="font-mono text-slate-700 dark:text-slate-300">{estimatedWeightGrams.toFixed(1)}g</strong></span>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: AGENT SCHEDULES */}
          <div className={`right-panel flex-1 w-full md:w-1/2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden ${
            mobileTab === 'schedules' ? 'block' : 'hidden md:block'
          }`}>
            
            {/* Header Section */}
            <div className="bg-gradient-to-r from-slate-50 to-white dark:from-slate-850 dark:to-slate-900 px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="section-title !mb-0 !pb-0 !border-none flex items-center gap-2">
                <span className="text-base text-agent-purple dark:text-purple-400 font-bold">📋 Agent Schedules List</span>
              </div>

              <div className="text-right no-print">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Schedules Subtotal (B)
                </span>
                <span className="font-mono text-lg font-black text-slate-900 dark:text-white">
                  {formatINR(totalSchedulesValue)}
                </span>
              </div>
            </div>

            {/* Schedules Table list */}
            <div className="card-content !p-0">
              
              {/* Header titles */}
              <div className="table-header bg-slate-50 dark:bg-slate-850 px-3 sm:px-5 py-3 text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center border-b border-slate-200 dark:border-slate-800">
                <span className="w-8 sm:w-12 text-center text-slate-400">#</span>
                <span className="w-1/2">Agent / Schedule Description</span>
                <span className="flex-grow text-right">Expected Paper Value</span>
              </div>

              {/* Rows container */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800/60 max-h-[640px] overflow-y-auto">
                {schedules.map((item, index) => (
                  <div
                    key={item.id}
                    className="px-3 sm:px-5 py-2.5 flex items-center gap-1.5 sm:gap-4 hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    {/* Index */}
                    <span className="w-8 sm:w-12 text-center text-slate-400 dark:text-slate-500 font-mono text-xs">
                      {index + 1}
                    </span>

                    {/* Schedule Label/Name */}
                    <div className="w-1/2 flex items-center">
                      <span className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">
                        {item.label}
                      </span>
                    </div>

                    {/* Amount Input */}
                    <div className="flex-grow flex items-center gap-2">
                      <div className="popup-input-wrapper no-print flex-grow relative">
                        <span className="popup-currency absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 font-mono text-xs select-none">₹</span>
                        <input
                          type="number"
                          step="any"
                          inputMode="decimal"
                          ref={(el) => (inputRefs.current[`schedule-${item.id}`] = el)}
                          value={item.amount}
                          onChange={(e) => handleScheduleChange(item.id, e.target.value)}
                          onKeyDown={(e) => handleKeyDown(e, `schedule-${item.id}`)}
                          className="popup-input agent-amount-field w-full py-2 pl-6 pr-3.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-750 focus:bg-white dark:focus:bg-slate-850 focus:border-agent-purple focus:ring-2 focus:ring-agent-purple/20 outline-none rounded-xl text-base md:text-sm font-mono text-right text-slate-900 dark:text-white transition-all"
                          placeholder="0.00"
                        />
                      </div>

                      {/* Display for Print Mode */}
                      <span className="hidden print-only flex-grow text-right font-mono text-xs font-bold text-slate-800 pr-4">
                        {item.amount !== '' ? formatINR(Number(item.amount)) : '₹0.00'}
                      </span>

                      {/* Quick delete button only for rows after 10 (index >= 10) */}
                      {index >= 10 && (
                        <button
                          onClick={() => handleRemoveScheduleRow(item.id)}
                          className="p-2 text-slate-400 dark:text-slate-500 hover:text-rose-500 dark:hover:text-rose-450 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-750 hover:bg-rose-50/50 dark:hover:bg-rose-950/30 hover:border-rose-200 dark:hover:border-rose-900/40 active:scale-95 transition-all no-print touch-manipulation shrink-0"
                          title="Delete this row"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Subtotal footer widget */}
              <div className="bg-slate-50 dark:bg-slate-850/40 border-t border-slate-200 dark:border-slate-800 px-5 py-3 flex justify-between items-center no-print">
                <button
                  onClick={handleAddScheduleRow}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-750 bg-white dark:bg-slate-900 text-xs font-bold text-agent-purple dark:text-purple-400 hover:bg-agent-purple/5 dark:hover:bg-purple-950/20 hover:border-agent-purple/20 dark:hover:border-purple-900/30 transition-all flex items-center gap-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Schedule Row</span>
                </button>

                <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  Total Schedule Rows: <strong className="font-mono text-slate-700 dark:text-slate-350">{schedules.length}</strong>
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* BOTTOM METRICS RECONCILIATION SUMMARY ROW */}
        <div className="bottom-summary-section flex flex-col md:flex-row gap-6 mt-6">
          
          {/* Summary Display Box Column */}
          <div className="summary-column-group flex-1 flex flex-col gap-4">
            
            {/* Total Cash Box */}
            <div className="summary-display-box cash-total-box bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex justify-between items-center">
              <div>
                <span className="box-label block text-xs font-bold uppercase text-slate-400 tracking-wider">
                  Total Physical Cash (A)
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Sum of all notes & coins in drawer
                </span>
              </div>
              <span className="box-amount text-xl sm:text-2xl font-mono font-black text-slate-900 dark:text-white">
                {formatINR(totalCashValue)}
              </span>
            </div>

            {/* Total Schedule Box */}
            <div className="summary-display-box agent-total-box bg-violet-50/40 dark:bg-violet-950/20 border border-dashed border-agent-purple/30 dark:border-purple-900/30 rounded-xl p-4 flex justify-between items-center">
              <div>
                <span className="box-label block text-xs font-bold uppercase text-agent-purple dark:text-purple-400 tracking-wider">
                  Total Schedule List (B)
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Sum of expected agent paper books
                </span>
              </div>
              <span className="box-amount text-xl sm:text-2xl font-mono font-black text-agent-purple dark:text-purple-400">
                {formatINR(totalSchedulesValue)}
              </span>
            </div>
          </div>

          {/* VERIFICATION AUDIT STATUS PANEL */}
          <div
            id="audit-status-panel"
            className={`verification-status-box flex-1 border-2 rounded-2xl p-6 text-center flex flex-col justify-center items-center shadow-md transition-all ${
              totalCashValue === 0 && totalSchedulesValue === 0
                ? 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                : isMatched
                ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-500 dark:border-emerald-600 text-emerald-800 dark:text-emerald-200'
                : isSurplus
                ? 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-500 dark:border-amber-600 text-amber-800 dark:text-amber-200'
                : 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-500 dark:border-rose-600 text-rose-800 dark:text-rose-200'
            }`}
          >
            <span className="status-title block text-xs uppercase font-extrabold tracking-widest text-slate-400 mb-1">
              Cash Verification Status
            </span>

            <div className="flex items-center gap-2 mb-2">
              {totalCashValue === 0 && totalSchedulesValue === 0 ? (
                <HelpCircle className="h-6 w-6 text-slate-400" />
              ) : isMatched ? (
                <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertTriangle className={`h-6 w-6 ${isSurplus ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'}`} />
              )}
              
              <h3 className="status-message text-lg sm:text-xl font-extrabold tracking-tight">
                {totalCashValue === 0 && totalSchedulesValue === 0 ? (
                  <span>Enter Cash &amp; Schedules</span>
                ) : isMatched ? (
                  <span>Accounts Match Perfect</span>
                ) : isSurplus ? (
                  <span>Excess Cash (Surplus)</span>
                ) : (
                  <span>Short Cash (Deficit)</span>
                )}
              </h3>
            </div>

            {/* Sub-text calculations detail */}
            {(totalCashValue > 0 || totalSchedulesValue > 0) && (
              <p className="text-xs font-mono font-bold tracking-wide">
                {isMatched ? (
                  <span className="text-emerald-700 dark:text-emerald-400">Audit is fully balanced: {formatINR(totalCashValue)}</span>
                ) : isSurplus ? (
                  <span className="text-amber-700 dark:text-amber-400">Surplus: +{formatINR(differenceValue)}</span>
                ) : (
                  <span className="text-rose-700 dark:text-rose-400">Deficit: -{formatINR(Math.abs(differenceValue))}</span>
                )}
              </p>
            )}
          </div>

        </div>

        {/* PRINT ONLY AUDIT NOTES SECTION */}
        {remarks.trim() && (
          <div className="hidden print-only mt-8 border border-slate-300 p-4 rounded-lg bg-slate-50 text-xs">
            <h4 className="font-bold uppercase text-slate-800 mb-1">Official Remarks & Observations:</h4>
            <p className="text-slate-700 leading-relaxed">{remarks}</p>
          </div>
        )}

        {/* PRINT ONLY SIGNATURE BLOCKS */}
        <div className="hidden print-only mt-16 grid grid-cols-2 gap-12 text-xs">
          <div className="border-t border-slate-400 pt-3 text-center">
            <p className="font-bold">Officer / Auditor Signature</p>
            <p className="text-[10px] text-slate-700 font-bold mt-1">Prepared by Kalandi Charan Sahoo, PA, Dhenkanal RS SO</p>
            <p className="text-[10px] text-slate-500 mt-0.5">Designation: ____________________</p>
          </div>
          <div className="border-t border-slate-400 pt-3 text-center">
            <p className="font-bold">Postmaster / Supervisor Seal & Signature</p>
            <p className="text-[10px] text-slate-500 mt-0.5">Time: ____________________</p>
          </div>
        </div>



        {/* EXPORT & ACTION CLUSTER BUTTONS */}
        <div className="export-cluster flex flex-col sm:flex-row gap-4 mt-6 no-print">
          <button
            onClick={handleExportExcel}
            className="small-export-btn xl-type text-emerald-800 dark:text-emerald-400 bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-700 py-3 rounded-xl font-bold flex-1 flex items-center justify-center gap-2 shadow-sm transition-all text-sm uppercase tracking-wider"
          >
            <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
            <span>Export to Excel (.xls)</span>
          </button>

          <button
            onClick={handlePrint}
            className="small-export-btn pdf-type text-orange-800 dark:text-orange-400 bg-white dark:bg-slate-900 hover:bg-orange-50 dark:hover:bg-orange-950/20 border border-slate-200 dark:border-slate-800 hover:border-orange-500 dark:hover:border-orange-700 py-3 rounded-xl font-bold flex-1 flex items-center justify-center gap-2 shadow-sm transition-all text-sm uppercase tracking-wider"
          >
            <Printer className="h-5 w-5 text-orange-600" />
            <span>Download PDF / Print</span>
          </button>

          <button
            onClick={handleSaveAuditToHistory}
            className="px-4 py-3 bg-ip-red hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-700 text-white rounded-xl font-bold flex-1 flex items-center justify-center gap-2 shadow-md hover:shadow-red-700/15 transition-all text-sm uppercase tracking-wider"
          >
            <Bookmark className="h-5 w-5 text-ip-yellow" />
            <span>Save Audit to History</span>
          </button>
        </div>

        <p className="text-center text-[11px] text-slate-400 dark:text-slate-500 mt-2.5 no-print font-medium">
          💡 <strong>Tip for PDF:</strong> Select <strong>"Save as PDF"</strong> as the destination printer in the print window to download the file.
        </p>

        {/* RESET & QUICK UTILITIES */}
        <div className="clear-btn-container mt-4 no-print flex flex-col sm:flex-row gap-4">
          <button
            onClick={handleClearAll}
            className="clear-btn w-full py-3 bg-slate-600 dark:bg-slate-800 hover:bg-slate-700 dark:hover:bg-slate-750 text-white rounded-xl font-bold text-sm uppercase tracking-wider shadow-md transition-all flex items-center justify-center gap-2"
          >
            <RefreshCw className="h-4.5 w-4.5" />
            <span>Reset Entire Worksheet</span>
          </button>
        </div>
      </>
    ) : (
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -15 }}
        transition={{ duration: 0.25 }}
        className="space-y-6"
      >
        {/* COUNTING CORE GRID */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          
          {/* LEFT COMPARTMENT: ALL DENOMINATIONS */}
          <div className="w-full lg:w-3/5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden no-print">
            <div className="bg-gradient-to-r from-slate-50 to-white dark:from-slate-850 dark:to-slate-900 px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2 text-xs uppercase tracking-wider font-sans">
                <span>💵 Day-End Physical Counting Drawer</span>
              </h3>
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-mono bg-emerald-50 dark:bg-emerald-950/30 px-3 py-1 rounded-full border border-emerald-100 dark:border-emerald-900/50">
                {formatINR(dayEndTotalCashValue)}
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {[500, 200, 100, 50, 20, 10, 5, 2, 1].map((val) => {
                const qty = dayEndDenomCounts[val];
                const subtotal = val * Number(qty || 0);

                return (
                  <div
                    key={val}
                    className="px-3 sm:px-5 py-3 sm:py-4 flex items-center justify-between gap-2 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors"
                  >
                    {/* Value Label */}
                    <div className="flex items-center space-x-2 sm:space-x-3 w-1/3 sm:w-32 shrink-0">
                      <div className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl shrink-0 ${
                        val >= 100 
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400' 
                          : 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400'
                      }`}>
                        {val >= 10 ? <Banknote className="h-4 w-4 sm:h-5 sm:w-5" /> : <Coins className="h-4 w-4 sm:h-5 sm:w-5" />}
                      </div>
                      <span className="font-mono font-black text-slate-850 dark:text-slate-100 text-sm sm:text-lg">
                        ₹{val}
                      </span>
                    </div>

                    {/* Quantity Input only (No plus/minus signs or buttons) */}
                    <div className="flex items-center justify-center gap-1.5 sm:gap-2 flex-grow max-w-[120px] sm:max-w-xs">
                      <input
                        type="number"
                        value={qty}
                        placeholder="0"
                        min="0"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        className="h-9 sm:h-10 w-16 sm:w-28 text-center font-mono font-bold text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:bg-white dark:focus:bg-slate-850 focus:border-ip-red focus:ring-2 focus:ring-ip-red/20 outline-none rounded-lg sm:rounded-xl text-xs sm:text-sm transition-all"
                        onChange={(e) => {
                          const valStr = e.target.value;
                          if (valStr === '') {
                            handleDayEndQtyChange(val, '');
                          } else {
                            const parsed = parseInt(valStr);
                            if (!isNaN(parsed)) handleDayEndQtyChange(val, parsed);
                          }
                        }}
                      />

                      {/* Clear / Zero Button */}
                      {qty !== '' && Number(qty) > 0 && (
                        <button
                          type="button"
                          onClick={() => handleDayEndQtyChange(val, '')}
                          className="h-8 w-8 sm:h-9 sm:w-9 bg-slate-50 dark:bg-slate-855 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg flex items-center justify-center transition-colors cursor-pointer active:scale-95 border-0 shrink-0"
                          title="Clear count"
                        >
                          <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                      )}
                    </div>

                    {/* Subtotal */}
                    <div className="text-right w-1/3 sm:w-36 shrink-0">
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200 text-xs sm:text-base">
                        {formatINR(subtotal)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT COMPARTMENT: SIDEBAR SUMMARY */}
          <div className="w-full lg:w-2/5 space-y-6 no-print">
            {/* GRAND SUMMARY CARD */}
            <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-xl border border-slate-800 space-y-6 relative overflow-hidden">
              {/* Accent decoration */}
              <div className="absolute top-0 right-0 -mr-12 -mt-12 w-40 h-40 bg-ip-yellow/5 rounded-full pointer-events-none blur-xl" />
              
              <div className="space-y-1">
                <span className="text-[10px] bg-ip-yellow/10 border border-ip-yellow/20 px-2.5 py-0.5 rounded text-ip-yellow font-bold uppercase tracking-widest font-mono">
                  Total Day End Balance
                </span>
                <div className="text-3xl sm:text-4xl font-black text-ip-yellow font-mono tracking-tight pt-1">
                  {formatINR(dayEndTotalCashValue)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-slate-800 pt-4 text-xs font-mono">
                <div>
                  <span className="text-slate-500 block">Total Pieces</span>
                  <span className="text-sm font-bold text-slate-200">{dayEndTotalCashPieces} pcs</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Est. Vault Weight</span>
                  <span className="text-sm font-bold text-slate-200">
                    {dayEndEstimatedWeightGrams >= 1000 
                      ? `${(dayEndEstimatedWeightGrams / 1000).toFixed(2)} kg` 
                      : `${dayEndEstimatedWeightGrams.toFixed(0)} g`}
                  </span>
                </div>
              </div>

              {/* Words Block */}
              <div className="border-t border-slate-800 pt-4 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-500 block tracking-wider">
                  Amount In Words
                </span>
                <p className="text-xs font-bold text-slate-300 italic leading-relaxed">
                  {convertNumberToWords(dayEndTotalCashValue)}
                </p>
              </div>
            </div>

            {/* ACTIONS BOARD */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
              <h4 className="font-bold text-slate-800 dark:text-slate-100 text-xs uppercase tracking-wider border-b border-slate-100 dark:border-slate-850 pb-2 flex items-center gap-1.5">
                <Settings className="h-3.5 w-3.5 text-ip-red" />
                <span>Treasury Actions</span>
              </h4>

              {/* Return to Matcher worksheet */}
              <button
                onClick={() => {
                  setCurrentView('matcher');
                }}
                className="w-full py-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-300 font-bold rounded-xl shadow-sm transition-all text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer border-0"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Return to Matcher Sheet</span>
              </button>

              {/* Excel download */}
              <button
                onClick={handleDownloadDenomExcel}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md hover:shadow-emerald-600/10 transition-all text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer border-0"
              >
                <FileSpreadsheet className="h-4.5 w-4.5 text-emerald-200" />
                <span>Download Excel Sheet</span>
              </button>

              {/* Print day end sheet */}
              <button
                onClick={handlePrint}
                className="w-full py-3 bg-white dark:bg-slate-800 hover:bg-orange-50 dark:hover:bg-orange-950/10 text-orange-800 dark:text-orange-400 border border-slate-200 dark:border-slate-700 hover:border-orange-400 font-bold rounded-xl shadow-sm transition-all text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer className="h-4.5 w-4.5 text-orange-500" />
                <span>Download PDF / Print</span>
              </button>

              <p className="text-center text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                💡 <strong>Tip for PDF:</strong> Select <strong>"Save as PDF"</strong> as the destination printer in the print window to download the file.
              </p>

              {/* Reset Counts */}
              <button
                onClick={() => {
                  if (window.confirm('Are you sure you want to clear all physical cash counts?')) {
                    const resetCounts = { ...dayEndDenomCounts };
                    [500, 200, 100, 50, 20, 10, 5, 2, 1].forEach((v) => {
                      resetCounts[v] = '';
                    });
                    setDayEndDenomCounts(resetCounts);
                    showToast('All physical cash counts cleared.');
                  }
                }}
                className="w-full py-2.5 bg-slate-50 hover:bg-rose-50 dark:bg-slate-855 dark:hover:bg-rose-950/20 text-slate-500 hover:text-rose-600 border border-slate-200 dark:border-slate-800 hover:border-rose-300 font-bold rounded-xl transition-all text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                <span>Reset Counter Drawer</span>
              </button>
            </div>
          </div>
        </div>

        {/* PRINT ONLY CASH DENOMINATION SHEET */}
        <div className="hidden print-only w-full mt-6">
          <div className="border border-slate-300 rounded-xl overflow-hidden bg-white">
            <div className="bg-slate-100 px-4 py-2.5 font-bold text-xs uppercase tracking-wider text-slate-700 border-b border-slate-300 grid grid-cols-3">
              <span>Denomination</span>
              <span className="text-center font-bold">Quantity / Pieces</span>
              <span className="text-right font-bold">Total Value</span>
            </div>
            <div className="divide-y divide-slate-200 text-xs">
              {[500, 200, 100, 50, 20, 10, 5, 2, 1].map((val) => {
                const qty = dayEndDenomCounts[val] || 0;
                const subtotal = val * Number(qty);
                if (!qty) return null; // Only print active denominations to save space and look neat!
                return (
                  <div key={val} className="px-4 py-2 grid grid-cols-3">
                    <span className="font-bold">₹{val}</span>
                    <span className="text-center font-mono">{qty} pcs</span>
                    <span className="text-right font-mono">₹{subtotal.toFixed(2)}</span>
                  </div>
                );
              })}
            </div>
            <div className="bg-slate-50 p-4 border-t border-slate-300 text-xs flex justify-between items-center font-bold">
              <span>TOTAL DAY-END CASH (A)</span>
              <span className="font-mono">{dayEndTotalCashPieces} pieces</span>
              <span className="font-mono text-sm">₹{dayEndTotalCashValue.toFixed(2)}</span>
            </div>
          </div>
          
          {/* In Words print box */}
          <div className="mt-4 p-3 border border-slate-300 rounded-lg bg-slate-50/50 text-xs">
            <span className="font-bold text-slate-500 block uppercase text-[9px] tracking-wider mb-1">Amount in Words</span>
            <span className="font-bold text-slate-850 italic">{convertNumberToWords(dayEndTotalCashValue)}</span>
          </div>
        </div>

        {/* PRINT ONLY AUDIT NOTES FOR DAY END */}
        {remarks.trim() && (
          <div className="hidden print-only mt-8 border border-slate-300 p-4 rounded-lg bg-slate-50 text-xs">
            <h4 className="font-bold uppercase text-slate-800 mb-1">Treasury Remarks & Audit Commentary:</h4>
            <p className="text-slate-700 leading-relaxed">{remarks}</p>
          </div>
        )}

        {/* PRINT ONLY SIGNATURE BLOCKS FOR DAY END */}
        <div className="hidden print-only mt-16 grid grid-cols-2 gap-12 text-xs">
          <div className="border-t border-slate-400 pt-3 text-center">
            <p className="font-bold">Treasurer / Operator Signature</p>
            <p className="text-[10px] text-slate-700 font-bold mt-1">Prepared by Kalandi Charan Sahoo, PA, Dhenkanal RS SO</p>
            <p className="text-[10px] text-slate-500 mt-0.5">Time of Count: ____________________</p>
          </div>
          <div className="border-t border-slate-400 pt-3 text-center">
            <p className="font-bold">Sub Postmaster / Supervisor Seal & Signature</p>
            <p className="text-[10px] text-slate-500 mt-0.5">Verification Time: ____________________</p>
          </div>
        </div>
      </motion.div>
    )}

      </main>

      {/* FOOTER */}
      <footer className="bg-slate-900 text-slate-400 py-8 text-center text-xs border-t border-slate-800 mt-12 no-print">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-left">
            <p className="font-semibold text-slate-300">
              भारतीय डाक / India Post Denomination Matcher
            </p>
            <p className="text-slate-500 mt-0.5">
              Secure Local Cash Audit Sandbox. All calculations are handled locally in your browser.
            </p>
            <p className="text-emerald-400 font-bold mt-1.5 flex items-center gap-1">
              <span>Prepared by:</span>
              <span className="text-slate-200">Kalandi Charan Sahoo, PA, Dhenkanal RS SO</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="text-[10px] bg-slate-800 border border-slate-700/80 px-2.5 py-1 rounded text-slate-300 font-mono">
              Offline Compliant
            </span>
            <span className="text-[10px] bg-slate-800 border border-slate-700/80 px-2.5 py-1 rounded text-slate-300 font-mono">
              No Data Shares
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
