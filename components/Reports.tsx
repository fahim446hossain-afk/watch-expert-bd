import React, { useState, useMemo } from 'react';
import { Sale, Expense, Product, StockLog, Customer, ServiceRecord } from '../types';
import { getSystemDate, formatCurrency, standardizeDate, exportToCSV } from '../utils/formatters';
import { LogoIcon } from './LogoIcon';

interface ReportsProps {
  sales: Sale[];
  expenses: Expense[];
  products: Product[];
  stockLogs: StockLog[];
  customers: Customer[];
  services?: ServiceRecord[];
  onGenerateInvoice: (sale: Sale) => void;
  customLogo?: string;
  shopName: string;
}

type PeriodType = 'Daily' | 'Monthly' | 'Yearly';
type ReportType = 'Sales' | 'Stock' | 'Expenses' | 'Client Audit';
type ClientRegistrySubTab = 'Sales Clients' | 'Service Clients';

const Reports: React.FC<ReportsProps> = ({ sales, expenses, products, stockLogs, customers, services = [], onGenerateInvoice, customLogo, shopName }) => {
  const [period, setPeriod] = useState<PeriodType>('Daily');
  const [type, setType] = useState<ReportType>('Sales');
  const [clientSubTab, setClientSubTab] = useState<ClientRegistrySubTab>('Sales Clients');
  const [selectedDate, setSelectedDate] = useState(getSystemDate());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [printFormat, setPrintFormat] = useState<'a4' | 'a5'>('a4');

  const isDateInPeriod = (dateStr: string) => {
    if (!dateStr) return false;
    const std = standardizeDate(dateStr); 
    const [m, d, y] = std.split('/').map(Number);
    if (period === 'Daily') return std === standardizeDate(selectedDate);
    if (period === 'Monthly') return m === selectedMonth && y === selectedYear;
    return y === selectedYear;
  };

  const filteredSales = useMemo(() => (sales || []).filter(s => isDateInPeriod(s.date)), [sales, period, selectedDate, selectedMonth, selectedYear]);
  const filteredExpenses = useMemo(() => (expenses || []).filter(e => isDateInPeriod(e.date)), [expenses, period, selectedDate, selectedMonth, selectedYear]);
  const filteredServices = useMemo(() => (services || []).filter(s => isDateInPeriod(s.date)), [services, period, selectedDate, selectedMonth, selectedYear]);

  const itemizedSales = useMemo(() => {
    return filteredSales.flatMap(s => s.items.map(item => ({
        invoiceNumber: s.invoiceNumber, 
        date: s.date, 
        customer: s.customerName,
        brand: item.product.brand,
        model: item.product.model,
        cost: item.product.cost * item.qty,
        final_price: (item.product.mrp * item.qty) - item.discount,
        profit: ((item.product.mrp - item.product.cost) * item.qty) - item.discount
      })));
  }, [filteredSales]);

  // FIXED: Period-Specific Client Audit (Not lifetime)
  const salesClientsData = useMemo(() => {
    const clientMap: Record<string, { name: string, phone: string, count: number, spend: number }> = {};
    
    filteredSales.forEach(sale => {
      const key = sale.customerId || sale.customerPhone || sale.customerName;
      if (!clientMap[key]) {
        clientMap[key] = { 
          name: sale.customerName, 
          phone: sale.customerPhone || 'GUEST', 
          count: 0, 
          spend: 0 
        };
      }
      clientMap[key].count += 1;
      clientMap[key].spend += sale.grandTotal;
    });

    return Object.values(clientMap).sort((a, b) => b.spend - a.spend);
  }, [filteredSales]);

  const serviceClientsData = useMemo(() => {
    const clientMap: Record<string, { name: string, phone: string, count: number, spend: number }> = {};
    
    filteredServices.forEach(svc => {
      const key = svc.customerId || svc.customerPhone || svc.customerName;
      if (!clientMap[key]) {
        clientMap[key] = { 
          name: svc.customerName, 
          phone: svc.customerPhone || 'GUEST', 
          count: 0, 
          spend: 0 
        };
      }
      clientMap[key].count += 1;
      clientMap[key].spend += svc.amountReceived;
    });

    return Object.values(clientMap).sort((a, b) => b.spend - a.spend);
  }, [filteredServices]);

  // FIXED: Total Net Profit includes (Sales Profit + Service Revenue) - Expenses
  const metrics = useMemo(() => {
    const sRev = filteredSales.reduce((acc, s) => acc + (s.grandTotal || 0), 0);
    const svcRev = filteredServices.reduce((acc, s) => acc + (s.amountReceived || 0), 0);
    const grossRevenue = sRev + svcRev;
    
    const sProf = filteredSales.reduce((acc, s) => acc + (s.totalProfit || 0), 0);
    // Services are assumed 100% labor margin for this business model
    const grossProfit = sProf + svcRev;
    
    const ex = filteredExpenses.reduce((acc, e) => acc + (e.amount || 0), 0);
    const netProfit = grossProfit - ex;

    return { 
      revenue: grossRevenue, 
      serviceRevenue: svcRev,
      profit: netProfit, 
      expenses: ex,
      salesProfit: sProf
    };
  }, [filteredSales, filteredExpenses, filteredServices]);

  const handlePrintRegistry = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const isA5 = printFormat === 'a5';
    const pageWidth = isA5 ? '148mm' : '210mm';
    const pageHeight = isA5 ? '210mm' : '297mm';
    const logoHtml = customLogo ? `<img src="${customLogo}" style="max-height: 10mm; max-width: 35mm; object-fit: contain; margin-bottom: 2mm; display: block; margin-left: auto;" />` : '';

    let rowsHtml = '';
    let tableHeaders = '';
    const reportTitle = type === 'Client Audit' ? `${clientSubTab.toUpperCase()} AUDIT` : `${period.toUpperCase()} ${type.toUpperCase()} AUDIT`;
    const maxRecords = isA5 ? 20 : 28;

    if (type === 'Sales') {
      tableHeaders = '<th>DATE</th><th>INVOICE</th><th>ASSET</th><th style="text-align:right">COST</th><th style="text-align:right">PRICE</th><th style="text-align:right">PROFIT</th>';
      rowsHtml = itemizedSales.slice(0, maxRecords).map(s => `
        <tr style="border-bottom: 1px solid #f1f5f9;">
          <td style="padding: 6px; font-size: 8px;">${s.date}</td>
          <td style="padding: 6px; font-weight: 800; font-size: 8px; color: #4f46e5;">${s.invoiceNumber}</td>
          <td style="padding: 6px; font-size: 8px; font-weight: 700; text-transform: uppercase;">${s.brand} ${s.model.slice(0,12)}</td>
          <td style="padding: 6px; text-align: right; font-size: 8px;">৳${s.cost.toLocaleString()}</td>
          <td style="padding: 6px; text-align: right; font-weight: 800; font-size: 8px;">৳${s.final_price.toLocaleString()}</td>
          <td style="padding: 6px; text-align: right; font-weight: 800; color: #10b981; font-size: 8px;">৳${s.profit.toLocaleString()}</td>
        </tr>
      `).join('');
    } else if (type === 'Client Audit') {
        const clientSource = clientSubTab === 'Sales Clients' ? salesClientsData : serviceClientsData;
        tableHeaders = '<th>NAME</th><th>CONTACT</th><th style="text-align:center">RECORDS</th><th style="text-align:right">PERIOD VAL</th>';
        rowsHtml = clientSource.slice(0, maxRecords).map((c) => `
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px 5px; font-weight: 900; font-size: 9px;">${c.name}</td>
            <td style="padding: 8px 5px; font-size: 9px;">${c.phone}</td>
            <td style="padding: 8px 5px; text-align: center; font-weight: 800; font-size: 9px;">${c.count} ${clientSubTab === 'Sales Clients' ? 'TXN' : 'JOBS'}</td>
            <td style="padding: 8px 5px; text-align: right; font-weight: 900; font-size: 10px; color: #10b981;">৳${c.spend.toLocaleString()}</td>
          </tr>
        `).join('');
    } else if (type === 'Expenses') {
      tableHeaders = '<th>DATE</th><th>PURPOSE</th><th style="text-align:right">AMOUNT</th>';
      rowsHtml = filteredExpenses.slice(0, maxRecords).map(e => `
        <tr style="border-bottom: 1px solid #f1f5f9;">
          <td style="padding: 8px; font-size: 9px;">${e.date}</td>
          <td style="padding: 8px; font-weight: 800; text-transform: uppercase; font-size: 9px;">${e.purpose}</td>
          <td style="padding: 8px; text-align: right; font-weight: 800; font-size: 10px;">৳${e.amount.toLocaleString()}</td>
        </tr>
      `).join('');
    } else if (type === 'Stock') {
        tableHeaders = '<th>BRAND</th><th>MODEL</th><th style="text-align:center">STOCK</th><th style="text-align:right">MRP</th>';
        rowsHtml = products.slice(0, maxRecords).map(p => `
          <tr style="border-bottom: 1px solid #f1f5f9;">
            <td style="padding: 8px; font-weight: 900; font-size: 8px;">${p.brand}</td>
            <td style="padding: 8px; font-size: 8px;">${p.model}</td>
            <td style="padding: 8px; text-align: center; font-weight: 800; font-size: 8px;">${p.stock}</td>
            <td style="padding: 8px; text-align: right; font-weight: 800; font-size: 8px;">৳${p.mrp.toLocaleString()}</td>
          </tr>
        `).join('');
    }

    printWindow.document.write(`
      <html>
        <head>
          <title>${type} Audit Registry</title>
          <style>
            @page { size: ${printFormat} portrait; margin: 0; }
            body { font-family: 'Inter', sans-serif; margin: 0; padding: 0; color: #0f172a; width: ${pageWidth}; height: ${pageHeight}; overflow: hidden; background: #fff; }
            .page { padding: 10mm; height: calc(${pageHeight} - 20mm); display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box; }
            .header { border-bottom: 3px solid #000; padding-bottom: 3mm; margin-bottom: 3mm; display: flex; justify-content: space-between; align-items: flex-end; }
            h1 { font-size: ${isA5 ? '18px' : '24px'}; font-weight: 900; margin: 0; text-transform: uppercase; }
            table { width: 100%; border-collapse: collapse; }
            th { text-align: left; font-size: 7px; font-weight: 900; color: #94a3b8; padding: 5px; border-bottom: 1px solid #000; text-transform: uppercase; }
            .summary-card { background: #f8fafc; padding: 10px; border-radius: 2mm; border: 2.5px solid #000; margin-top: 3mm; }
            .summary-row { display: flex; justify-content: space-between; font-size: 10px; font-weight: 900; padding: 3px 0; text-transform: uppercase; }
            .footer { text-align: center; border-top: 1px solid #f1f5f9; padding-top: 3mm; font-size: 6px; color: #cbd5e1; text-transform: uppercase; letter-spacing: 2px; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <div class="page">
            <div style="flex-grow: 1;">
              <div class="header">
                <div>
                  <h1>${reportTitle}</h1>
                  <p style="font-size: 8px; font-weight: 800; color: #f59e0b; margin: 0;">AUTHENTICATED AUDIT EXTRACT</p>
                </div>
                <div style="text-align: right;">
                  ${logoHtml}
                  <p style="font-size: 11px; font-weight: 900; margin: 0;">${shopName.toUpperCase()}</p>
                </div>
              </div>
              <table>
                <thead><tr>${tableHeaders}</tr></thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
            <div>
              <div class="summary-card">
                <div class="summary-row"><span>Gross Period Revenue</span><span>৳${metrics.revenue.toLocaleString()}</span></div>
                <div class="summary-row" style="color: #ef4444;"><span>Operating Overheads</span><span>-৳${metrics.expenses.toLocaleString()}</span></div>
                <div class="summary-row" style="border-top: 1px solid #000; padding-top: 5px; margin-top: 5px; font-size: 15px; color: #10b981;"><span>NET AUDIT PROFIT</span><span>৳${metrics.profit.toLocaleString()}</span></div>
              </div>
              <div class="footer">CHRONOS REGISTRY SYSTEM • SECURE Hub</div>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleExportExcel = () => {
    let data: any[] = [];
    if (type === 'Sales') data = itemizedSales;
    else if (type === 'Expenses') data = filteredExpenses;
    else if (type === 'Stock') data = products.map(p => ({ Brand: p.brand, Model: p.model, SKU: p.barcode, Stock: p.stock, Cost: p.cost, MRP: p.mrp }));
    else if (type === 'Client Audit') {
      const source = clientSubTab === 'Sales Clients' ? salesClientsData : serviceClientsData;
      data = source.map(c => ({ Name: c.name, Contact: c.phone, Records: c.count, Period_Val: c.spend }));
    }
    exportToCSV(`${type}_Audit_Log`, data);
  };

  return (
    <div className="space-y-8 pb-32">
      <div className="bg-white p-8 lg:p-12 rounded-[3rem] border border-slate-100 shadow-sm relative overflow-hidden flex justify-between items-center no-print">
         <div className="relative z-10">
            <h3 className="text-2xl font-black text-slate-900 tracking-tight uppercase leading-none">ANALYSIS Hub</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">Registry Intelligence • {shopName}</p>
         </div>
         <div className="relative z-10 shrink-0">
            {customLogo ? (
              <img src={customLogo} className="max-h-16 max-w-40 object-contain" alt="Shop Logo" />
            ) : (
              <LogoIcon className="w-12 h-12 text-slate-200" />
            )}
         </div>
         <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <LogoIcon className="w-48 h-48" />
         </div>
      </div>

      <div className="bg-white p-2.5 rounded-[3rem] border border-slate-100 shadow-sm flex shrink-0 no-print">
        {(['Daily', 'Monthly', 'Yearly'] as PeriodType[]).map(p => (
          <button key={p} onClick={() => setPeriod(p)} className={`flex-1 py-4 rounded-[2.2rem] text-[11px] font-black uppercase tracking-widest transition-all ${period === p ? 'bg-slate-900 text-white shadow-2xl scale-[1.02]' : 'text-slate-400 hover:text-slate-600'}`}>{p}</button>
        ))}
      </div>

      <div className="scroll-x flex pb-4 -mx-1 px-1 snap-x no-print">
        {(['Sales', 'Client Audit', 'Stock', 'Expenses'] as ReportType[]).map(t => (
          <button key={t} onClick={() => setType(t)} className={`flex-1 min-w-[140px] p-8 rounded-[3rem] border-2 transition-all active-tap flex flex-col items-center justify-center space-y-3 snap-start mx-2 ${type === t ? 'bg-amber-500 border-amber-400 text-white shadow-xl scale-105' : 'bg-white border-slate-100 text-slate-400 shadow-sm'}`}>
            <span className="text-[11px] font-black uppercase tracking-[0.2em] whitespace-nowrap">{t} Registry</span>
          </button>
        ))}
      </div>

      {type === 'Client Audit' && (
        <div className="bg-white p-2 rounded-2xl border border-slate-100 shadow-sm flex max-w-md mx-auto no-print">
          {(['Sales Clients', 'Service Clients'] as ClientRegistrySubTab[]).map(tab => (
            <button key={tab} onClick={() => setClientSubTab(tab)} className={`flex-1 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${clientSubTab === tab ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400'}`}>
              {tab}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 bg-white rounded-[4rem] border border-slate-100 shadow-xl overflow-hidden flex flex-col no-print">
          <div className="p-8 border-b border-slate-50 flex flex-col sm:flex-row justify-between items-center bg-slate-50/30 gap-6">
            <div>
              <h3 className="text-[12px] font-black text-slate-900 uppercase tracking-[0.3em]">Ledger Audit</h3>
              <p className="text-[9px] font-bold text-slate-400 uppercase mt-1 tracking-widest">
                {type === 'Client Audit' ? `${clientSubTab} Profile` : `${type} Breakdown • ${period} Registry`}
              </p>
            </div>
            <div className="flex items-center gap-4">
               <div className="flex bg-slate-200/50 p-1 rounded-xl border border-slate-200">
                  <button onClick={() => setPrintFormat('a5')} className={`px-4 py-2 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${printFormat === 'a5' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400'}`}>A5</button>
                  <button onClick={() => setPrintFormat('a4')} className={`px-4 py-2 rounded-lg text-[8px] font-black uppercase tracking-widest transition-all ${printFormat === 'a4' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400'}`}>A4</button>
               </div>
               <button onClick={handleExportExcel} className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center active-tap border border-emerald-100"><i className="fas fa-file-csv"></i></button>
               <button onClick={handlePrintRegistry} className="bg-slate-900 text-amber-500 px-6 h-12 rounded-xl flex items-center justify-center active-tap shadow-lg uppercase text-[10px] font-black tracking-widest"><i className="fas fa-print mr-2"></i> PRINT</button>
            </div>
          </div>
          <div className="flex-1 overflow-x-auto perfect-scroll scrollbar-premium">
            <table className="w-full text-left min-w-[850px]">
              <thead className="bg-slate-50/80 sticky top-0 z-10">
                <tr>
                   {type === 'Sales' && (
                     <>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest">Date</th>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest">Invoice Ref</th>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest">Asset Details</th>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest text-right">Cost Basis</th>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest text-right">Settled Price</th>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest text-right">Net Profit</th>
                     </>
                   )}
                   {type === 'Client Audit' && (
                     <>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest">Client Identity</th>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest">Contact</th>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest text-center">Period Frequency</th>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest text-right">Period Contribution</th>
                     </>
                   )}
                   {type === 'Expenses' && (
                      <>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest">Date</th>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest">Allocation Purpose</th>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest">Channel</th>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest text-right">Debit Amount</th>
                      </>
                   )}
                   {type === 'Stock' && (
                      <>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest">Brand/Model</th>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest">SKU</th>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest text-center">Available Stock</th>
                        <th className="p-8 text-[9px] font-black uppercase text-slate-400 tracking-widest text-right">Unit MRP</th>
                      </>
                   )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                 {type === 'Sales' && (itemizedSales.length > 0 ? itemizedSales.map((s, idx) => (
                   <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="px-8 py-6 text-[11px] font-bold text-slate-400 uppercase">{s.date}</td>
                      <td className="px-8 py-6 text-[11px] font-black text-indigo-600 tracking-tighter">{s.invoiceNumber}</td>
                      <td className="px-8 py-6">
                        <p className="text-[12px] font-black uppercase text-slate-900 leading-none">{s.brand}</p>
                        <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase truncate max-w-[120px]">{s.model}</p>
                      </td>
                      <td className="px-8 py-6 text-[11px] font-black text-slate-400 text-right">৳{s.cost.toLocaleString()}</td>
                      <td className="px-8 py-6 text-[11px] font-black text-slate-900 text-right">৳{s.final_price.toLocaleString()}</td>
                      <td className="px-8 py-6 text-[12px] font-black text-emerald-600 text-right">৳{s.profit.toLocaleString()}</td>
                   </tr>
                 )) : type === 'Sales' && (
                    <tr><td colSpan={6} className="p-20 text-center text-slate-300 font-bold uppercase text-[10px]">No sales recorded for this timeframe</td></tr>
                 ))}

                 {type === 'Client Audit' && ((clientSubTab === 'Sales Clients' ? salesClientsData : serviceClientsData).length > 0 ? (clientSubTab === 'Sales Clients' ? salesClientsData : serviceClientsData).map((c, idx) => (
                   <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="px-8 py-6 text-[12px] font-black text-slate-900 uppercase">{c.name}</td>
                      <td className="px-8 py-6 text-[11px] font-bold text-slate-400 uppercase">{c.phone}</td>
                      <td className="px-8 py-6 text-center">
                        <span className="px-4 py-1.5 bg-slate-100 rounded-full text-[9px] font-black uppercase text-slate-500 tracking-widest">
                          {c.count} {clientSubTab === 'Sales Clients' ? 'TRANSACTIONS' : 'SERVICE JOBS'}
                        </span>
                      </td>
                      <td className="px-8 py-6 text-right text-[14px] font-black text-emerald-600 tracking-tight">৳{c.spend.toLocaleString()}</td>
                   </tr>
                 )) : (
                    <tr><td colSpan={4} className="p-20 text-center text-slate-300 font-bold uppercase text-[10px]">No active clients found in this period</td></tr>
                 ))}

                 {type === 'Expenses' && (filteredExpenses.length > 0 ? filteredExpenses.map((e, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                       <td className="px-8 py-6 text-[11px] font-bold text-slate-400 uppercase">{e.date}</td>
                       <td className="px-8 py-6 text-[12px] font-black text-slate-900 uppercase">{e.purpose}</td>
                       <td className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase">{e.paymentMethod}</td>
                       <td className="px-8 py-6 text-right text-[12px] font-black text-rose-600">৳{e.amount.toLocaleString()}</td>
                    </tr>
                 )) : type === 'Expenses' && (
                    <tr><td colSpan={4} className="p-20 text-center text-slate-300 font-bold uppercase text-[10px]">No expenses registered for this period</td></tr>
                 ))}

                 {type === 'Stock' && products.map((p, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                       <td className="px-8 py-6">
                          <p className="text-[12px] font-black uppercase text-slate-900 leading-none">{p.brand}</p>
                          <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">{p.model}</p>
                       </td>
                       <td className="px-8 py-6 text-[11px] font-black text-indigo-600">{p.barcode}</td>
                       <td className="px-8 py-6 text-center text-[11px] font-black text-slate-900">{p.stock}</td>
                       <td className="px-8 py-6 text-right text-[12px] font-black text-slate-900">৳{p.mrp.toLocaleString()}</td>
                    </tr>
                 ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6 no-print">
           <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-xl space-y-10 flex flex-col items-end relative overflow-hidden">
              <div className="absolute top-0 left-0 w-24 h-24 bg-slate-50 rounded-full -ml-12 -mt-12 opacity-50"></div>
              
              <div className="text-right w-full relative z-10">
                 <p className="text-[11px] font-black text-slate-300 uppercase tracking-[0.4em] mb-3">Gross Audited Rev</p>
                 <h2 className="text-5xl font-black text-slate-900 tracking-tighter">৳{metrics.revenue.toLocaleString()}</h2>
                 {metrics.serviceRevenue > 0 && (
                   <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest mt-2">
                     Incl. ৳{metrics.serviceRevenue.toLocaleString()} Service Revenue
                   </p>
                 )}
              </div>
              
              <div className="w-full h-px bg-slate-100"></div>

              <div className="bg-slate-900 p-10 rounded-[2.5rem] w-full text-right shadow-2xl relative overflow-hidden group border border-white/10 animate-fade-in">
                 <div className="absolute top-0 left-0 w-3 h-full bg-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.5)]"></div>
                 <p className="text-[11px] font-black text-slate-500 uppercase tracking-[0.4em] mb-4">Net Business Profit</p>
                 <h2 className="text-4xl font-black text-amber-500 tracking-tighter">৳{metrics.profit.toLocaleString()}</h2>
                 <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mt-4">
                   (Margin + Services) - Overhead
                 </p>
              </div>

              <div className="w-full space-y-4">
                <div className="flex justify-between items-center text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">
                  <span>Operating Overheads</span>
                  <span className="text-rose-500">৳{metrics.expenses.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center text-[10px] font-black uppercase text-slate-400 tracking-widest px-2">
                  <span>Inventory Margins</span>
                  <span className="text-emerald-500">৳{metrics.salesProfit.toLocaleString()}</span>
                </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;