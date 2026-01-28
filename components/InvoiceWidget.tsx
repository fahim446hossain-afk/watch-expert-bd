
import React, { useState, useMemo } from 'react';
import { Sale, Customer } from '../types';
import { LogoIcon } from './LogoIcon';

interface InvoiceProps {
  sale: Sale;
  customer?: Customer;
  onClose: () => void;
  shopName: string;
  shopPhone: string;
  shopAddress?: string;
  customLogo?: string;
  shopTagline?: string;
  onStartExchange?: (sale: Sale) => void;
}

export default function InvoiceWidget({ 
  sale, 
  onClose, 
  shopName, 
  shopPhone, 
  shopAddress, 
  customLogo, 
  shopTagline = "WATCH SALES AND SERVICE",
  onStartExchange 
}: InvoiceProps) {
  const [format, setFormat] = useState<'thermal' | 'a5' | 'a4'>('a5');

  const subTotal = useMemo(() => sale.items.reduce((acc, i) => acc + (i.product.mrp * i.qty), 0), [sale.items]);
  const totalDiscount = useMemo(() => sale.items.reduce((acc, i) => acc + i.discount, 0), [sale.items]);
  const exchangeCredit = sale.exchangeCredit || 0;

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const itemsHtml = sale.items.map((item) => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #f1f5f9; font-size: 11px;">
          <div style="font-weight: 800; text-transform: uppercase;">${item.product.brand} ${item.product.model}</div>
          <div style="font-size: 9px; color: #64748b; margin-top: 2px;">WARRANTY: ${item.warranty}</div>
        </td>
        <td style="padding: 10px; border-bottom: 1px solid #f1f5f9; text-align: center; font-size: 11px; font-weight: 700;">${item.qty}</td>
        <td style="padding: 10px; border-bottom: 1px solid #f1f5f9; text-align: right; font-size: 11px; font-weight: 800;">৳${(item.product.mrp * item.qty).toLocaleString()}</td>
      </tr>
    `).join('');

    const returnedItemsHtml = sale.returnedItems?.map((item) => `
      <tr style="background: #fffbeb;">
        <td style="padding: 10px; border-bottom: 1px solid #fde68a; font-size: 10px; color: #92400e;">
          <div style="font-weight: 800; text-transform: uppercase;">RETURNED: ${item.product.brand} ${item.product.model}</div>
          <div style="font-size: 8px;">CONDITION: ${item.condition || 'VERIFIED'}</div>
        </td>
        <td style="padding: 10px; border-bottom: 1px solid #fde68a; text-align: center; font-size: 10px; font-weight: 700; color: #92400e;">${item.qty}</td>
        <td style="padding: 10px; border-bottom: 1px solid #fde68a; text-align: right; font-size: 10px; font-weight: 800; color: #92400e;">-৳${(item.product.mrp * item.qty - item.discount).toLocaleString()}</td>
      </tr>
    `).join('') || '';

    const isThermal = format === 'thermal';
    const pageSize = isThermal ? '80mm auto' : (format === 'a4' ? '210mm 297mm' : '148mm 210mm');
    
    // Logo HTML for print with small dimensions
    const logoHtml = customLogo ? `<img src="${customLogo}" style="max-height: 10mm; max-width: 35mm; object-fit: contain; margin-bottom: 2mm; display: block; margin-left: auto;" />` : '';

    printWindow.document.write(`
      <html>
        <head>
          <title>${sale.isExchange ? 'EXC' : 'INV'}_${sale.invoiceNumber}</title>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet">
          <style>
            @page { size: ${pageSize}; margin: 0; }
            body { font-family: 'Inter', sans-serif; margin: 0; padding: 0; color: #0f172a; background: #fff; }
            .wrapper { padding: ${isThermal ? '5mm' : '20mm'}; max-width: ${isThermal ? '70mm' : 'none'}; margin: auto; }
            .header { border-bottom: 2px solid #0f172a; padding-bottom: 15px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
            .title { font-size: 28px; font-weight: 900; text-transform: uppercase; color: ${sale.isExchange ? '#f59e0b' : '#0f172a'}; margin: 0; }
            .shop-name { font-size: 14px; font-weight: 900; text-transform: uppercase; margin: 0; line-height: 1; }
            .shop-details { font-size: 8px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-top: 4px; }
            .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; font-size: 10px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            th { text-align: left; font-size: 9px; text-transform: uppercase; padding: 8px; border-bottom: 2px solid #0f172a; color: #64748b; }
            .summary { margin-left: auto; width: 220px; border-top: 2px solid #0f172a; padding-top: 10px; }
            .summary-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 10px; font-weight: 700; }
            .total-row { background: #0f172a; color: #fff; padding: 10px; margin-top: 10px; border-radius: 4px; font-size: 13px; }
            .footer { margin-top: 40px; text-align: center; font-size: 8px; color: #94a3b8; text-transform: uppercase; }
            .signature { margin-top: 20px; border-top: 1.5px solid #000; width: 50mm; text-align: center; padding-top: 2mm; font-size: 10px; font-weight: 900; text-transform: uppercase; margin-left: auto; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <div class="wrapper">
            <div class="header">
              <div>
                <h1 class="title">${sale.isExchange ? 'Exchange Note' : 'Tax Invoice'}</h1>
                <div style="font-weight: 900; font-size: 11px;">REGISTRY: ${sale.invoiceNumber}</div>
              </div>
              <div style="text-align: right">
                ${logoHtml}
                <p class="shop-name">${shopName}</p>
                <p class="shop-details">${shopTagline}</p>
                <p class="shop-details" style="font-weight: 500; font-size: 7px; max-width: 120px; margin-left: auto;">${shopAddress || ''}</p>
                <p style="font-size: 8px; font-weight: 800; color: #0f172a; margin-top: 2px;">MOB: ${shopPhone}</p>
              </div>
            </div>

            <div class="meta">
              <div><p style="color: #94a3b8; text-transform: uppercase; font-size: 8px; font-weight: 900;">Billed To:</p><p style="font-weight: 800; font-size: 11px;">${sale.customerName}</p></div>
              <div style="text-align: right"><p style="color: #94a3b8; text-transform: uppercase; font-size: 8px; font-weight: 900;">Date:</p><p style="font-weight: 800; font-size: 11px;">${sale.date}</p></div>
            </div>

            <table>
              <thead>
                <tr><th>Description</th><th style="text-align:center">Qty</th><th style="text-align:right">Total</th></tr>
              </thead>
              <tbody>
                ${itemsHtml}
                ${returnedItemsHtml}
              </tbody>
            </table>

            <div class="summary">
              <div class="summary-row"><span>Gross Valuation:</span><span>৳${subTotal.toLocaleString()}</span></div>
              ${sale.isExchange ? `<div class="summary-row" style="color: #f59e0b;"><span>Exchange Credit:</span><span>-৳${exchangeCredit.toLocaleString()}</span></div>` : ''}
              <div class="summary-row total-row"><span>Net Settlement</span><span>৳${sale.grandTotal.toLocaleString()}</span></div>
            </div>

            <div class="signature">
              ${sale.salespersonName || 'Administrator'}<br/>
              <span style="font-size: 7px; font-weight: 800; color: #666;">${sale.salespersonRole || 'AUTHORITY'}</span>
            </div>

            <div class="footer">
              Official Timepiece Audit Registry • ID: ${sale.id.slice(0, 10).toUpperCase()}
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/95 backdrop-blur-xl z-[500] overflow-y-auto no-print animate-fade-in pb-32" onClick={(e) => e.target === e.currentTarget && onClose()}>
      {/* Controls Bar */}
      <div className="sticky top-0 z-[510] w-full bg-white px-4 md:px-10 py-5 flex flex-col md:flex-row justify-between items-center shadow-xl border-b border-slate-200 gap-6">
        <div className="flex items-center space-x-6">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-xl overflow-hidden ${sale.isExchange ? 'bg-amber-500 text-white' : 'bg-slate-900 text-amber-500'}`}>
             {customLogo ? <img src={customLogo} className="w-full h-full object-contain p-2" /> : <i className={`fas ${sale.isExchange ? 'fa-sync-alt' : 'fa-file-invoice'} text-2xl`}></i>}
          </div>
          <div>
            <h3 className="text-slate-900 font-black text-xl uppercase tracking-tighter leading-none mb-1">{sale.invoiceNumber}</h3>
            <p className={`text-[10px] font-black uppercase tracking-widest ${sale.isExchange ? 'text-amber-600' : 'text-slate-400'}`}>
              {sale.isExchange ? 'Certified Exchange Record' : 'Verified Sales Registry'}
            </p>
          </div>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200 min-w-[240px]">
          {(['a5', 'thermal'] as const).map((f) => (
            <button key={f} onClick={() => setFormat(f)} className={`flex-1 py-3 px-6 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${format === f ? 'bg-white shadow-md text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}>{f}</button>
          ))}
        </div>

        <div className="flex items-center space-x-4">
          <button onClick={handlePrint} className="bg-slate-900 text-white px-8 py-4 rounded-xl text-[11px] font-black uppercase shadow-2xl active-tap flex items-center hover:bg-slate-800 tracking-widest">
            <i className="fas fa-print mr-3 text-amber-500"></i> PRINT RECEIPT
          </button>
          <button onClick={onClose} className="w-14 h-14 rounded-xl bg-rose-50 flex items-center justify-center text-rose-500 hover:bg-rose-500 hover:text-white transition-all active-tap border border-rose-100"><i className="fas fa-times text-xl"></i></button>
        </div>
      </div>

      {/* Invoice Content */}
      <div className="flex min-h-full items-center justify-center p-6 md:p-12">
        <div className={`mx-auto bg-white shadow-2xl relative transition-all duration-700 overflow-hidden ${format === 'thermal' ? 'w-full max-w-[80mm]' : 'w-full max-w-[148mm]'} p-8 md:p-12 border-t-[12px] ${sale.isExchange ? 'border-amber-500' : 'border-slate-900'}`}>
          
          <div className="flex justify-between items-start mb-10">
            <h1 className={`text-4xl font-black uppercase tracking-tighter leading-none ${sale.isExchange ? 'text-amber-600' : 'text-slate-900'}`}>
              {sale.isExchange ? 'Exchange' : 'Invoice'}
            </h1>
            <div className="text-right space-y-1">
              <p className="text-sm font-black uppercase text-slate-900 leading-tight">{shopName}</p>
              <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest leading-none">{shopTagline}</p>
              <p className="text-[9px] font-bold text-slate-400 uppercase leading-tight max-w-[160px] ml-auto">{shopAddress}</p>
              <p className="text-[10px] font-black text-slate-900 uppercase">MOB: {shopPhone}</p>
            </div>
          </div>

          <div className="flex justify-between mb-8 border-t border-slate-100 pt-6">
            <div className="space-y-1">
              <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Client Name:</p>
              <p className="text-lg font-black uppercase text-slate-900 leading-none">{sale.customerName}</p>
              <p className="text-xs font-bold text-slate-500">{sale.customerPhone || 'N/A'}</p>
            </div>
            <div className="text-right space-y-1">
              <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Document Registry:</p>
              <p className="text-xs font-black text-slate-900">{sale.date}</p>
              <p className="text-[10px] font-bold text-slate-400">{sale.time || ''}</p>
            </div>
          </div>

          {/* Outbound Items Table */}
          <div className="mb-8">
            <div className="bg-slate-900 text-white px-4 py-2 text-[9px] font-black uppercase tracking-[0.2em] rounded-t-lg">
              Outbound (New Assets)
            </div>
            <table className="w-full text-left border-x border-b border-slate-100 rounded-b-lg overflow-hidden">
              <tbody className="divide-y divide-slate-100">
                {sale.items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="p-4">
                      <p className="text-[12px] font-black uppercase text-slate-900">{item.product.brand} {item.product.model}</p>
                      <p className="text-[9px] text-slate-400 font-bold uppercase mt-1">Warranty Period: {item.warranty}</p>
                    </td>
                    <td className="p-4 text-center text-xs font-black w-12">{item.qty}</td>
                    <td className="p-4 text-right text-xs font-black text-slate-900 w-24">৳{(item.product.mrp * item.qty).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Inbound Items Table (Returned Items Declaration) */}
          {sale.isExchange && sale.returnedItems && sale.returnedItems.length > 0 && (
            <div className="mb-8">
              <div className="bg-amber-500 text-white px-4 py-2 text-[9px] font-black uppercase tracking-[0.2em] rounded-t-lg">
                Inbound (Returned Assets)
              </div>
              <table className="w-full text-left border-x border-b border-amber-100 bg-amber-50/30 rounded-b-lg overflow-hidden">
                <tbody className="divide-y divide-amber-100">
                  {sale.returnedItems.map((item, idx) => (
                    <tr key={idx}>
                      <td className="p-4">
                        <p className="text-[12px] font-black uppercase text-amber-700">{item.product.brand} {item.product.model}</p>
                        <p className="text-[9px] text-amber-500 font-bold uppercase mt-1">Status: {item.condition || 'Verified Return'}</p>
                      </td>
                      <td className="p-4 text-center text-xs font-black text-amber-700 w-12">{item.qty}</td>
                      <td className="p-4 text-right text-xs font-black text-amber-700 w-24">-৳{(item.product.mrp * item.qty - item.discount).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Final Ledger Summary */}
          <div className="flex flex-col items-end space-y-2 pt-4 border-t-2 border-slate-900">
            <div className="flex justify-between w-full max-w-[220px] text-[11px] font-bold text-slate-500">
               <span>New Purchase Gross:</span>
               <span>৳{subTotal.toLocaleString()}</span>
            </div>
            {totalDiscount > 0 && (
              <div className="flex justify-between w-full max-w-[220px] text-[11px] font-bold text-rose-500">
                 <span>Applied Discounts:</span>
                 <span>-৳{totalDiscount.toLocaleString()}</span>
              </div>
            )}
            {sale.isExchange && (
              <div className="flex justify-between w-full max-w-[220px] text-[11px] font-black text-amber-600 bg-amber-50 px-2 py-1.5 rounded-lg border border-amber-100 mt-1">
                 <span>Exchange Credit:</span>
                 <span>-৳{exchangeCredit.toLocaleString()}</span>
              </div>
            )}
            <div className={`flex justify-between w-full max-w-[220px] px-4 py-4 rounded-xl mt-4 ${sale.isExchange ? 'bg-amber-500 text-white' : 'bg-slate-900 text-white shadow-xl'}`}>
               <span className="text-[10px] font-black uppercase tracking-widest">Net Payable</span>
               <span className="text-xl font-black">৳{sale.grandTotal.toLocaleString()}</span>
            </div>
          </div>

          {/* Verification & Footer */}
          <div className="mt-12 space-y-6">
             <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100">
                <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest mb-3 border-b border-slate-200 pb-2 flex justify-between">
                  <span>Settlement Info</span>
                  <span>{sale.paymentMethod}</span>
                </p>
                <div className="flex items-center justify-between">
                   <div className="flex items-center space-x-2">
                     <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                     <p className="text-[10px] font-black uppercase text-slate-700">Payment Secured</p>
                   </div>
                   <p className="text-[9px] font-bold text-slate-400 uppercase">{sale.date} • {sale.time}</p>
                </div>
             </div>
             
             <div className="text-center pt-8">
               <div className="h-px bg-slate-100 mb-6"></div>
               <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.4em]">Official Chronos Registry Document</p>
               <p className="text-[8px] font-bold text-slate-200 uppercase mt-2">{sale.salespersonName || 'Administrator'} (${sale.salespersonRole || 'Administrator'})</p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
