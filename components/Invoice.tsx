import React, { useState } from 'react';
import { Sale, Customer } from '../types';
import { LogoIcon } from './LogoIcon';

interface InvoiceProps {
  sale: Sale;
  customer?: Customer;
  onClose: () => void;
  shopName: string;
  shopPhone: string;
  shopAddress: string;
  shopTagline: string;
  adminName?: string;
  customLogo?: string;
}

const Invoice: React.FC<InvoiceProps> = ({ 
  sale, 
  onClose, 
  shopName, 
  shopPhone, 
  shopAddress, 
  shopTagline,
  adminName = "Administrator", 
  customLogo 
}) => {
  const [format, setFormat] = useState<'a5' | 'a4'>('a5');
  
  const subTotal = sale.items.reduce((acc, i) => acc + (i.product.mrp * i.qty), 0);
  const totalDiscount = sale.items.reduce((acc, i) => acc + (i.discount || 0), 0);
  const exchangeCredit = sale.exchangeCredit || 0;

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const isA5 = format === 'a5';
    const pageWidth = isA5 ? '148mm' : '210mm';
    const pageHeight = isA5 ? '210mm' : '297mm';

    const itemsHtml = sale.items.map(item => `
      <tr>
        <td style="padding: 10px; border: 1px solid #000; position: relative; z-index: 10;">
          <div style="font-weight: 900; text-transform: uppercase; color: #000;">${item.product.brand} ${item.product.model}</div>
          <div style="font-size: 8px; font-weight: 800; color: #000; margin-top: 4px; display: flex; align-items: center;">
             <span style="background: #000; color: #fff; padding: 1px 4px; border-radius: 2px; margin-right: 5px;">WARRANTY</span>
             ${item.warranty} (${item.warrantyType})
          </div>
        </td>
        <td style="padding: 10px; text-align: center; font-weight: 900; border: 1px solid #000; color: #000;">${item.qty}</td>
        <td style="padding: 10px; text-align: center; font-weight: 900; border: 1px solid #000; color: #000;">৳${item.product.mrp.toLocaleString()}</td>
        <td style="padding: 10px; text-align: right; font-weight: 900; border: 1px solid #000; color: #000;">৳${(item.product.mrp * item.qty).toLocaleString()}</td>
      </tr>
    `).join('');

    const returnsHtml = sale.isExchange && sale.returnedItems ? sale.returnedItems.map(item => `
      <tr style="background: #f8f8f8;">
        <td style="padding: 8px 10px; border: 1px solid #000; position: relative; z-index: 10;">
          <div style="font-weight: 900; text-transform: uppercase; color: #000;">RETURN: ${item.product.brand} ${item.product.model}</div>
          <div style="font-size: 7px; font-weight: 700; color: #000;">CONDITION: ${item.condition || 'VERIFIED'}</div>
        </td>
        <td style="padding: 8px 10px; text-align: center; font-weight: 900; border: 1px solid #000; color: #000;">${item.qty}</td>
        <td style="padding: 8px 10px; text-align: center; font-weight: 900; border: 1px solid #000; color: #000;">VALUATION</td>
        <td style="padding: 8px 10px; text-align: right; font-weight: 900; border: 1px solid #000; color: #000;">-৳${(item.product.mrp * item.qty - item.discount).toLocaleString()}</td>
      </tr>
    `).join('') : '';

    const logoHtml = customLogo ? `<img src="${customLogo}" style="max-height: 8mm; max-width: 30mm; object-fit: contain; margin-bottom: 2mm; display: block; margin-left: auto;" />` : '';

    printWindow.document.write(`
      <html>
        <head>
          <title>${sale.invoiceNumber}</title>
          <style>
            @page { size: ${format} portrait; margin: 0; }
            body { font-family: 'Inter', sans-serif; margin: 0; padding: 0; width: ${pageWidth}; height: ${pageHeight}; overflow: hidden; color: #000; background: #fff; }
            .page { padding: 12mm; height: calc(${pageHeight} - 24mm); display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box; position: relative; }
            
            .watermark {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%) rotate(-45deg);
                font-size: 150px;
                font-weight: 900;
                color: rgba(16, 185, 129, 0.08);
                pointer-events: none;
                z-index: 0;
                border: 20px solid rgba(16, 185, 129, 0.08);
                padding: 20px 60px;
                border-radius: 40px;
                text-transform: uppercase;
                letter-spacing: 20px;
            }

            .content-layer { position: relative; z-index: 10; width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between; }
            
            .header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 8mm; border-bottom: 6px solid #000; padding-bottom: 6mm; }
            .invoice-label { font-size: 64px; font-weight: 900; letter-spacing: -4px; text-transform: uppercase; margin: 0; line-height: 0.7; color: #000; }
            .shop-info { text-align: right; color: #000; }
            .shop-name { font-size: 20px; font-weight: 900; margin: 0; text-transform: uppercase; letter-spacing: -0.5px; }
            .shop-tag { font-size: 10px; font-weight: 700; margin: 0; text-transform: uppercase; color: #000; }
            .shop-meta { font-size: 10px; font-weight: 600; margin: 1.5mm 0 0 0; text-transform: uppercase; color: #000; }
            
            .meta-row { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 6mm; }
            .billing-info { font-size: 11px; color: #000; }
            .billing-label { font-weight: 900; text-transform: uppercase; font-size: 9px; border-bottom: 2px solid #000; display: inline-block; margin-bottom: 6px; }
            .summary-block { text-align: right; color: #000; }
            .total-due-val { font-size: 38px; font-weight: 900; margin: 0; letter-spacing: -1.5px; line-height: 1; }

            table { width: 100%; border-collapse: collapse; margin-top: 3mm; color: #000; position: relative; z-index: 10; }
            th { border: 2.5px solid #000; padding: 10px; font-size: 10px; text-transform: uppercase; font-weight: 900; background: #eee; color: #000; }
            
            .ledger-section { display: flex; justify-content: space-between; margin-top: 6mm; }
            .policies { font-size: 10px; width: 50%; color: #000; }
            .ledger-totals { width: 45%; color: #000; }
            .ledger-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 12px; font-weight: 800; }
            .grand-total-row { border-top: 4px solid #000; border-bottom: 4px solid #000; margin-top: 6px; padding: 10px 0; font-size: 22px; font-weight: 900; background: #000; color: #fff; padding-left: 8px; padding-right: 8px; }
            
            .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 12mm; color: #000; }
            .signature { border-top: 2.5px solid #000; width: 55mm; text-align: center; padding-top: 3mm; font-size: 11px; font-weight: 900; text-transform: uppercase; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <div class="page">
            <div class="watermark">PAID</div>
            <div class="content-layer">
                <div>
                  <div class="header">
                    <h1 class="invoice-label">${sale.isExchange ? 'EXCHANGE' : 'INVOICE'}</h1>
                    <div class="shop-info">
                      ${logoHtml}
                      <p class="shop-name">${shopName}</p>
                      <p class="shop-tag">${shopTagline}</p>
                      <p class="shop-meta">MOB: ${shopPhone}</p>
                      <p class="shop-meta" style="font-size: 8px; max-width: 65mm; margin-left: auto;">${shopAddress}</p>
                    </div>
                  </div>

                  <div class="meta-row">
                    <div class="billing-info">
                      <span class="billing-label">INVOICE TO :</span>
                      <p style="font-weight: 900; margin: 2px 0; font-size: 16px;">${sale.customerName}</p>
                      <p style="margin: 0; font-weight: 700;">TEL: ${sale.customerPhone || 'N/A'}</p>
                      <p style="margin: 0; font-weight: 600; font-size: 10px; max-width: 80mm;">${sale.customerAddress || ''}</p>
                    </div>
                    <div class="summary-block">
                      <p style="font-size: 9px; font-weight: 900;">NET SETTLEMENT</p>
                      <p class="total-due-val">৳${sale.grandTotal.toLocaleString()}</p>
                      <div style="font-size: 10px; font-weight: 900; margin-top: 5px;">
                        NO: ${sale.invoiceNumber} | DATE: ${sale.date}
                      </div>
                    </div>
                  </div>

                  <table>
                    <thead>
                      <tr>
                        <th style="text-align: left;">DESCRIPTION & WARRANTY</th>
                        <th style="width: 15mm;">QTY</th>
                        <th style="width: 30mm;">RATE</th>
                        <th style="width: 35mm; text-align: right;">TOTAL</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${itemsHtml}
                      ${returnsHtml}
                    </tbody>
                  </table>

                  <div class="ledger-section">
                    <div class="policies">
                      <p style="font-weight: 900; text-decoration: underline; margin-bottom: 6px;">OFFICIAL TERMS:</p>
                      <p style="margin: 0; line-height: 1.5; font-weight: 700;">
                        1. Warranty claims require this original document.<br/>
                        2. Warranty covers Movement only as per brand terms.<br/>
                        3. No cash refund after dispatch authorization.
                      </p>
                      <div style="margin-top: 12px; display: inline-block; border: 3px solid #10b981; color: #10b981; padding: 6px 14px; border-radius: 4px; font-weight: 900; font-size: 14px;">
                         STATUS: PAID VIA ${sale.paymentMethod.toUpperCase()}
                      </div>
                    </div>
                    <div class="ledger-totals">
                      <div class="ledger-row"><span>Gross Valuation</span><span>৳${subTotal.toLocaleString()}</span></div>
                      <div class="ledger-row"><span>Global Discount</span><span>-৳${totalDiscount.toLocaleString()}</span></div>
                      ${sale.isExchange ? `<div class="ledger-row" style="color: #000; font-weight: 900;"><span>Exchange Credit</span><span>-৳${exchangeCredit.toLocaleString()}</span></div>` : ''}
                      <div class="grand-total-row"><span>NET PAYABLE</span><span>৳${sale.grandTotal.toLocaleString()}</span></div>
                    </div>
                  </div>
                </div>

                <div class="footer">
                  <div style="font-size: 16px; font-weight: 900; max-width: 50mm;">THANK YOU FOR SHOPPING!</div>
                  <div class="signature">
                    ${sale.salespersonName || adminName}<br/>
                    <span style="font-size: 9px; font-weight: 900; color: #000;">${sale.salespersonRole || 'OFFICIAL SIGNATORY'}</span>
                  </div>
                </div>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/98 backdrop-blur-3xl z-[500] flex flex-col items-center overflow-y-auto animate-fade-in no-print py-8">
      <div className="w-full max-w-4xl bg-white border-b border-slate-200 px-8 py-6 flex flex-col md:flex-row justify-between items-center sticky top-0 z-[510] shadow-2xl rounded-t-[2.5rem] gap-6">
         <div className="flex items-center space-x-6 w-full md:w-auto">
            <button onClick={onClose} className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 hover:text-rose-500 transition-all active-tap shadow-inner">
              <i className="fas fa-times text-xl"></i>
            </button>
            <div>
              <h3 className="text-slate-950 font-black text-sm uppercase tracking-tighter leading-none">{sale.invoiceNumber}</h3>
              <p className="text-[10px] font-black text-amber-600 uppercase tracking-[0.4em] mt-2">Authenticated Preview</p>
            </div>
         </div>
         
         <div className="flex items-center gap-6">
            <div className="flex bg-slate-100 p-1.5 rounded-[1.5rem] border border-slate-200 shadow-inner">
               <button onClick={() => setFormat('a5')} className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ${format === 'a5' ? 'bg-white shadow-xl text-slate-950' : 'text-slate-400'}`}>A5 Note</button>
               <button onClick={() => setFormat('a4')} className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all ${format === 'a4' ? 'bg-white shadow-xl text-slate-950' : 'text-slate-400'}`}>A4 Ledger</button>
            </div>
            <button onClick={handlePrint} className="bg-slate-950 text-white px-10 py-4 rounded-[1.5rem] font-black text-[12px] uppercase tracking-[0.2em] shadow-2xl active-tap flex items-center hover:bg-slate-800 border border-white/10 transition-all">
               <i className="fas fa-print mr-3 text-amber-500"></i> PRINT NOW
            </button>
         </div>
      </div>

      <div className="w-full flex justify-center p-8 overflow-x-auto">
        <div 
          className="bg-white shadow-2xl relative shrink-0 border border-slate-100 overflow-hidden"
          style={{ 
            width: format === 'a5' ? '148mm' : '210mm',
            height: format === 'a5' ? '210mm' : '297mm',
            transformOrigin: 'top center',
            scale: typeof window !== 'undefined' && window.innerWidth < 800 ? (window.innerWidth - 64) / (format === 'a5' ? 600 : 800) : 1
          }}
        >
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.05] z-0">
             <div className="border-[20px] border-emerald-500 text-emerald-600 font-black text-[120px] rotate-[-35deg] px-20 py-10 rounded-[60px] tracking-[20px] uppercase">
               PAID
             </div>
          </div>

          <div className="p-10 h-full flex flex-col justify-between box-border font-sans text-slate-950 relative z-10">
            <div>
              <div className="flex justify-between items-start mb-12 border-b-8 border-slate-950 pb-10">
                <h1 className="text-7xl font-black tracking-tighter leading-[0.7] self-end uppercase">INVOICE</h1>
                <div className="text-right flex flex-col items-end">
                  {customLogo ? (
                    <img src={customLogo} className="max-h-8 max-w-[30mm] mb-6 object-contain" alt="Shop Logo" />
                  ) : (
                    <div className="mb-6 w-16 h-16 bg-slate-950 text-white flex items-center justify-center rounded-2xl">
                      <LogoIcon className="w-10 h-10" />
                    </div>
                  )}
                  <div className="space-y-1">
                    <p className="text-2xl font-black uppercase leading-none">{shopName}</p>
                    <p className="text-[11px] font-black text-amber-600 uppercase tracking-widest">{shopTagline}</p>
                    <p className="text-[11px] font-black text-slate-900 uppercase">MOB: {shopPhone}</p>
                    <p className="text-[10px] font-bold text-slate-500 uppercase max-w-[70mm] leading-tight">{shopAddress}</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-end mb-10">
                <div className="space-y-1">
                  <span className="text-[11px] font-black uppercase border-b-2 border-slate-950 pb-0.5">Billed To :</span>
                  <p className="text-3xl font-black uppercase mt-3">{sale.customerName}</p>
                  <p className="text-base font-bold text-slate-800 tracking-tight">TEL: {sale.customerPhone || 'N/A'}</p>
                </div>
                <div className="text-right">
                   <p className="text-[11px] font-black text-slate-500 uppercase tracking-widest mb-1">TOTAL DUE</p>
                   <p className="text-6xl font-black tracking-tighter">৳{sale.grandTotal.toLocaleString()}</p>
                   <p className="text-[11px] font-black text-slate-600 uppercase mt-3">NO: {sale.invoiceNumber} • {sale.date}</p>
                </div>
              </div>

              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="p-5 border-2 border-slate-950 text-left text-[12px] font-black uppercase">Asset & Warranty Details</th>
                    <th className="p-5 border-2 border-slate-950 text-center text-[12px] font-black uppercase w-20">Qty</th>
                    <th className="p-5 border-2 border-slate-950 text-center text-[12px] font-black uppercase w-36">Rate</th>
                    <th className="p-5 border-2 border-slate-950 text-right text-[12px] font-black uppercase w-40">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y-2 divide-slate-950">
                  {sale.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="p-5 border-x-2 border-slate-950">
                        <p className="text-base font-black uppercase">{item.product.brand} {item.product.model}</p>
                        <div className="flex items-center gap-2 mt-2">
                           <span className="bg-slate-900 text-white text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest">Coverage</span>
                           <p className="text-[11px] font-black text-slate-700 uppercase">{item.warranty} (${item.warrantyType})</p>
                        </div>
                      </td>
                      <td className="p-5 border-x-2 border-slate-950 text-center font-black text-base">{item.qty}</td>
                      <td className="p-5 border-x-2 border-slate-950 text-center font-black text-base">৳{item.product.mrp.toLocaleString()}</td>
                      <td className="p-5 border-x-2 border-slate-950 text-right font-black text-base">৳{(item.product.mrp * item.qty).toLocaleString()}</td>
                    </tr>
                  ))}
                  {sale.returnedItems?.map((item, idx) => (
                    <tr key={`ret-${idx}`} className="bg-slate-50 italic">
                      <td className="p-5 border-x-2 border-slate-950">
                        <p className="text-base font-black uppercase">RETURN: {item.product.brand} {item.product.model}</p>
                        <p className="text-[11px] font-bold text-slate-600 uppercase">CONDITION: {item.condition}</p>
                      </td>
                      <td className="p-5 border-x-2 border-slate-950 text-center font-black text-base">{item.qty}</td>
                      <td className="p-5 border-x-2 border-slate-950 text-center font-black text-base">CREDIT</td>
                      <td className="p-5 border-x-2 border-slate-950 text-right font-black text-base">-৳{(item.product.mrp * item.qty - item.discount).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-between mt-10 border-t-4 border-slate-950 pt-8">
                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <p className="text-[12px] font-black underline uppercase">Official Coverage:</p>
                    <p className="text-[12px] font-bold">• Certified Movement Warranty Applied</p>
                  </div>
                  <div className="inline-block border-4 border-emerald-500 text-emerald-600 px-8 py-3 rounded-2xl font-black text-2xl rotate-[-5deg]">
                    PAID
                  </div>
                  <p className="text-[14px] font-black uppercase">Channel: {sale.paymentMethod}</p>
                </div>
                <div className="w-80 space-y-3">
                  <div className="flex justify-between text-base font-black">
                    <span>Valuation Gross:</span>
                    <span>৳{subTotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-base font-black text-rose-700">
                    <span>Registry Discount:</span>
                    <span>-৳{totalDiscount.toLocaleString()}</span>
                  </div>
                  {sale.isExchange && (
                    <div className="flex justify-between text-base font-black text-amber-800 bg-amber-50 px-3 py-2 rounded-lg border border-amber-100 mt-2">
                       <span>Exchange Credit:</span>
                       <span>-৳{exchangeCredit.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-3xl font-black bg-slate-950 text-white p-5 mt-6 shadow-xl">
                    <span>NET PAY:</span>
                    <span>৳{sale.grandTotal.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-end mt-16">
               <p className="text-3xl font-black w-48 leading-tight uppercase">Authenticated Dispatch</p>
               <div className="w-72 text-center">
                 <div className="h-0.5 bg-slate-950 w-full mb-4"></div>
                 <p className="text-lg font-black uppercase">{sale.salespersonName || adminName}</p>
                 <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em]">{sale.salespersonRole || 'AUTHORIZED SIGNATORY'}</p>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Invoice;