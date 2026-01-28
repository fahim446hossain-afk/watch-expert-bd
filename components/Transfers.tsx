
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Product, Shop, Transfer, AuthUser } from '../types';
import { getSystemDate, exportToCSV } from '../utils/formatters';

declare const Html5Qrcode: any;

interface TransfersProps {
  transfers: Transfer[];
  products: Product[];
  shops: Shop[];
  onAddTransfer: (transfer: Omit<Transfer, 'id' | 'transferNumber'>) => void;
  shopName: string;
  shopAddress?: string;
  shopPhone?: string;
  customLogo?: string;
  shopTagline?: string;
  authUser?: AuthUser | null;
}

export default function Transfers({ 
  transfers, products, shops, onAddTransfer, shopName, shopAddress, shopPhone, customLogo, shopTagline = "WATCH SALES AND SERVICE", authUser
}: TransfersProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [destSearch, setDestSearch] = useState('');
  const [showDestResults, setShowDestResults] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isScannerInitializing, setIsScannerInitializing] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [showProductResults, setShowProductResults] = useState(false);
  const [printFormat, setPrintFormat] = useState<'a4' | 'a5'>('a4');
  
  const html5QrCodeRef = useRef<any>(null);

  const [draft, setDraft] = useState<{ sourceShopId: string; destinationShopId: string; items: { product: Product, qty: number }[]; authorizedBy: string; }>({
    sourceShopId: 's1', destinationShopId: '', items: [], authorizedBy: authUser?.name || 'Habib Ullah'
  });

  const handlePrintTransfer = (trf: Transfer) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const isA5 = printFormat === 'a5';
    const pageWidth = isA5 ? '148mm' : '210mm';
    const pageHeight = isA5 ? '210mm' : '297mm';

    // Find the actual source shop object to get details
    const sourceShop = shops.find(s => s.id === trf.sourceShopId);
    const sourceName = sourceShop?.name || shopName;
    const sourceAddr = sourceShop?.fullAddress || shopAddress || 'Main Hub Registry';
    const sourcePh = sourceShop?.contact || shopPhone || 'N/A';

    const logoHtml = customLogo ? `<img src="${customLogo}" style="max-height: 10mm; max-width: 30mm; object-fit: contain; margin-bottom: 2mm; display: block; margin-left: auto;" />` : '';

    const rowsHtml = trf.items.map(item => `
      <tr style="border-bottom: 1px solid #000;">
        <td style="padding: 10px; font-size: ${isA5 ? '10px' : '12px'};">
           <div style="font-weight: 900; text-transform: uppercase; color: #000;">${item.product.brand} ${item.product.model}</div>
           <div style="font-size: 8px; color: #666; margin-top: 2px; font-weight: 700;">SKU: ${item.product.barcode}</div>
        </td>
        <td style="padding: 10px; text-align: center; font-weight: 900; font-size: ${isA5 ? '11px' : '13px'}; color: #000;">${item.qty}</td>
        <td style="padding: 10px; text-align: right; font-weight: 800; font-size: ${isA5 ? '11px' : '13px'}; color: #000;">৳${item.mrpAtTransfer.toLocaleString()}</td>
      </tr>
    `).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Movement Registry - ${trf.transferNumber}</title>
          <style>
            @page { size: ${printFormat} portrait; margin: 0; }
            body { font-family: 'Inter', sans-serif; margin: 0; padding: 0; width: ${pageWidth}; height: ${pageHeight}; overflow: hidden; color: #000; background: #fff; }
            .page { padding: 12mm; height: calc(${pageHeight} - 24mm); display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box; background: white; }
            .header { border-bottom: 6px solid #000; padding-bottom: 4mm; margin-bottom: 6mm; display: flex; justify-content: space-between; align-items: flex-end; }
            table { width: 100%; border-collapse: collapse; }
            th { text-align: left; font-size: 8px; text-transform: uppercase; color: #000; padding: 10px; border-bottom: 3px solid #000; font-weight: 900; }
            .loc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15mm; margin-bottom: 8mm; }
            .loc-box { border-left: 4px solid #000; padding-left: 4mm; }
            .loc-label { font-size: 8px; font-weight: 900; color: #666; text-transform: uppercase; margin-bottom: 2mm; letter-spacing: 1px; }
            .loc-name { font-size: 14px; font-weight: 900; margin: 0; text-transform: uppercase; color: #000; line-height: 1.1; }
            .loc-detail { font-size: 9px; font-weight: 700; margin: 1mm 0 0 0; color: #000; text-transform: uppercase; line-height: 1.3; }
            .loc-ph { font-size: 10px; font-weight: 900; margin-top: 2mm; color: #000; }
            .footer-strip { background: #000; color: #fff; padding: 10px 15px; border-radius: 1mm; display: flex; justify-content: space-between; align-items: center; margin-top: 5mm; }
            .signature-box { display: flex; justify-content: space-between; align-items: flex-end; padding-top: 15mm; }
            .sign-line { border-top: 2.5px solid #000; width: 50mm; text-align: center; padding-top: 2mm; font-size: 10px; font-weight: 900; text-transform: uppercase; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <div class="page">
            <div style="flex-grow: 1;">
              <div class="header">
                <div>
                  <h1 style="font-size: ${isA5 ? '32px' : '42px'}; font-weight: 900; margin: 0; letter-spacing: -2px;">MOVEMENT</h1>
                  <p style="font-size: 10px; font-weight: 900; color: #f59e0b; margin: 0; letter-spacing: 2px;">LOG REF: ${trf.transferNumber}</p>
                </div>
                <div style="text-align: right;">
                  ${logoHtml}
                  <p style="font-size: 12px; font-weight: 900; margin: 0;">${shopName.toUpperCase()}</p>
                  <p style="font-size: 8px; font-weight: 800; color: #666;">AUTHENTICATED DISPATCH</p>
                </div>
              </div>

              <div class="loc-grid">
                <div class="loc-box">
                  <p class="loc-label">ORIGIN (FROM)</p>
                  <p class="loc-name">${sourceName}</p>
                  <p class="loc-detail">${sourceAddr}</p>
                  <p class="loc-ph">CONTACT: ${sourcePh}</p>
                </div>
                <div class="loc-box">
                  <p class="loc-label">DESTINATION (TO)</p>
                  <p class="loc-name">${trf.destinationShopName}</p>
                  <p class="loc-detail">${trf.destinationAddress}</p>
                  <p class="loc-ph">CONTACT: ${trf.destinationPhone}</p>
                </div>
              </div>

              <p style="font-size: 9px; font-weight: 900; text-transform: uppercase; color: #000; margin-bottom: 5px; margin-left: 2px;">Itemized Shipment Registry:</p>
              <table>
                <thead><tr><th>Asset Description & SKU</th><th style="text-align: center; width: 15mm;">Qty</th><th style="text-align: right; width: 30mm;">Valuation</th></tr></thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>

            <div>
              <div class="footer-strip">
                 <span style="font-size: 9px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px;">Global Units Transferred</span>
                 <span style="font-size: 18px; font-weight: 900;">${trf.items.reduce((acc, curr) => acc + curr.qty, 0)} UNITS</span>
              </div>
              <div class="signature-box">
                <div class="sign-line">
                   <p style="margin: 0;">${trf.authorizedBy}</p>
                   <p style="margin: 0; font-size: 7px; color: #666;">Authorized Dispatch</p>
                </div>
                <div class="sign-line">
                   <p style="margin: 0;">${trf.destinationManager || 'Recipient'}</p>
                   <p style="margin: 0; font-size: 7px; color: #666;">Received By Registry</p>
                </div>
              </div>
              <p style="text-align: center; font-size: 7px; color: #ccc; font-weight: 800; text-transform: uppercase; letter-spacing: 3px; margin-top: 8mm; border-top: 1px solid #eee; padding-top: 3mm;">CHRONOS REGISTRY SYSTEM • DATA EXTRACT • ${trf.date}</p>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleExportTransfers = () => {
    const data = transfers.map(t => ({
      Number: t.transferNumber,
      Date: t.date,
      Origin: shops.find(s => s.id === t.sourceShopId)?.name || 'Main',
      Destination: t.destinationShopName,
      Items_Count: t.items.length,
      Status: t.status,
      Authorized_By: t.authorizedBy
    }));
    exportToCSV('Transfer_Ledger', data);
  };

  useEffect(() => {
    const cleanSearch = destSearch.toUpperCase().trim();
    const matched = shops.find(s => s.name.toUpperCase().trim() === cleanSearch);
    if (matched) setDraft(prev => ({ ...prev, destinationShopId: matched.id }));
    else if (draft.destinationShopId !== '') setDraft(prev => ({ ...prev, destinationShopId: '' }));
  }, [destSearch, shops]);

  const stopScanner = async () => {
    if (html5QrCodeRef.current) {
      try {
        if (html5QrCodeRef.current.isScanning) await html5QrCodeRef.current.stop();
        await html5QrCodeRef.current.clear();
      } catch (e) { console.warn(e); } finally {
        html5QrCodeRef.current = null;
        setIsScannerInitializing(false);
      }
    }
  };

  const startScanner = async () => {
    if (typeof Html5Qrcode === 'undefined') return;
    setScanError(null);
    setIsScannerInitializing(true);
    await stopScanner();
    try {
      const scanner = new Html5Qrcode("transfer-barcode-reader");
      html5QrCodeRef.current = scanner;
      await scanner.start(
        { facingMode: "environment" },
        { fps: 20, qrbox: 250, aspectRatio: 1.0 },
        (decodedText: string) => {
          const found = products.find(p => p.barcode === decodedText);
          if (found) { addItemToTransfer(found); playBeep(); }
        },
        () => {}
      );
      setIsScannerInitializing(false);
    } catch (e: any) {
      setIsScannerInitializing(false);
      setScanError("Hardware Error.");
      setIsScanning(false);
    }
  };

  const playBeep = () => {
    const beep = document.getElementById('scan-beep') as HTMLAudioElement;
    if (beep) { beep.currentTime = 0; beep.play().catch(() => {}); }
  };

  useEffect(() => {
    if (isScanning && isModalOpen) startScanner();
    else stopScanner();
    return () => { stopScanner(); };
  }, [isScanning, isModalOpen]);

  const addItemToTransfer = (product: Product) => {
    setDraft(prev => {
      const exists = prev.items.find(i => i.product.id === product.id);
      if (exists) return { ...prev, items: prev.items.map(i => i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i) };
      return { ...prev, items: [...prev.items, { product, qty: 1 }] };
    });
    setProductSearch('');
    setShowProductResults(false);
  };

  const handleCreateTransfer = () => {
    const destShop = shops.find(s => s.id === draft.destinationShopId);
    if (!destShop || draft.items.length === 0) return;
    onAddTransfer({ date: getSystemDate(), sourceShopId: draft.sourceShopId, destinationShopId: draft.destinationShopId, destinationShopName: destShop.name, destinationManager: destShop.manager, destinationPhone: destShop.contact, destinationAddress: destShop.fullAddress, items: draft.items.map(i => ({ product: i.product, qty: i.qty, costAtTransfer: i.product.cost, mrpAtTransfer: i.product.mrp })), status: 'Pending', authorizedBy: draft.authorizedBy });
    setIsModalOpen(false);
    setDraft({ sourceShopId: 's1', destinationShopId: '', items: [], authorizedBy: authUser?.name || 'Habib Ullah' });
    setDestSearch('');
  };

  const filteredProducts = useMemo(() => {
    const q = productSearch.toLowerCase().trim();
    if (!q) return [];
    return products.filter(p => p.brand.toLowerCase().includes(q) || p.model.toLowerCase().includes(q) || p.barcode.toLowerCase().includes(q)).slice(0, 5);
  }, [products, productSearch]);

  const filteredShops = useMemo(() => {
    const q = destSearch.toLowerCase().trim();
    if (!q) return shops;
    return shops.filter(s => s.name.toLowerCase().includes(q) || s.location.toLowerCase().includes(q));
  }, [shops, destSearch]);

  return (
    <div className="space-y-10 animate-fade-in no-print">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center px-2 gap-6">
        <div>
          <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight font-heading">TRANSFER HUB</h2>
          <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.4em] mt-1">Registry Protocol 4.2</p>
        </div>
        
        <div className="flex items-center gap-4 w-full md:w-auto">
           <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-inner">
             <button onClick={() => setPrintFormat('a5')} className={`px-5 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${printFormat === 'a5' ? 'bg-white shadow-md text-slate-900' : 'text-slate-400'}`}>A5</button>
             <button onClick={() => setPrintFormat('a4')} className={`px-5 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${printFormat === 'a4' ? 'bg-white shadow-md text-slate-900' : 'text-slate-400'}`}>A4</button>
           </div>
           <button onClick={handleExportTransfers} className="bg-white border border-slate-200 text-slate-900 px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.1em] active-tap flex items-center">
             <i className="fas fa-file-excel mr-2 text-emerald-600"></i> EXPORT
           </button>
           <button onClick={() => setIsModalOpen(true)} className="bg-slate-900 text-white px-8 py-4 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] shadow-2xl active-tap transition-all shrink-0">
             <i className="fas fa-plus mr-3 text-amber-500"></i> NEW
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {transfers.map(trf => (
          <div key={trf.id} className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm relative overflow-hidden group">
            <div className={`absolute top-0 right-0 w-1.5 h-full ${trf.status === 'Completed' ? 'bg-emerald-500' : 'bg-amber-500'}`}></div>
            <div className="flex justify-between items-start mb-6">
               <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">{trf.transferNumber}</span>
               <div className="flex items-center space-x-2">
                  <button onClick={() => handlePrintTransfer(trf)} className="w-8 h-8 rounded-lg bg-slate-50 text-slate-400 hover:text-slate-900 flex items-center justify-center transition-colors"><i className="fas fa-print text-xs"></i></button>
                  <span className="px-2 py-0.5 bg-slate-100 rounded text-[8px] font-black uppercase tracking-widest">{trf.status}</span>
               </div>
            </div>
            <h3 className="text-lg font-black text-slate-900 uppercase mb-1 truncate">{trf.destinationShopName}</h3>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6">{trf.items.length} Registry Items</p>
            <div className="pt-6 border-t border-slate-50 flex justify-between items-center shrink-0">
               <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{trf.date}</p>
               <i className="fas fa-chevron-right text-slate-200"></i>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[600] flex items-end md:items-center justify-center p-0 md:p-6 overflow-hidden">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md animate-fade-in" onClick={() => setIsModalOpen(false)}></div>
          <div className="bg-white rounded-t-[3.5rem] md:rounded-[3.5rem] w-full max-w-4xl z-10 animate-slide-up relative h-[94vh] flex flex-col shadow-2xl overflow-hidden">
            
            <div className="p-8 md:p-14 pb-4 flex justify-between items-center shrink-0">
              <h3 className="text-3xl font-black text-slate-900 uppercase">New Stock Movement</h3>
              <button onClick={() => setIsModalOpen(false)} className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400"><i className="fas fa-times"></i></button>
            </div>

            <div className="flex-1 min-h-0 perfect-scroll scrollbar-premium p-8 md:p-14 pt-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                <div className="space-y-8">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Destination Branch</label>
                    <div className="relative">
                      <input type="text" className={`w-full p-5 bg-slate-50 border-2 rounded-2xl text-sm font-black uppercase outline-none transition-all text-slate-900 ${draft.destinationShopId ? 'border-emerald-200 bg-emerald-50/20' : 'border-slate-100 focus:border-indigo-500 shadow-inner'}`} value={destSearch} onChange={e => { setDestSearch(e.target.value); setShowDestResults(true); }} placeholder="TYPE BRANCH..." />
                      {showDestResults && filteredShops.length > 0 && (
                         <div className="absolute top-full left-0 right-0 z-[100] mt-2 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden max-h-60 perfect-scroll scrollbar-premium">
                            {filteredShops.map(s => (
                              <div key={s.id} onClick={() => { setDraft({...draft, destinationShopId: s.id}); setDestSearch(s.name); setShowDestResults(false); }} className="p-4 hover:bg-indigo-50 cursor-pointer border-b border-slate-50 last:border-none flex justify-between items-center group">
                                <div><p className="text-xs font-black uppercase text-slate-900">{s.name}</p><p className="text-[9px] font-bold text-slate-400">{s.location}</p></div>
                                <i className="fas fa-chevron-right text-[10px] text-slate-200"></i>
                              </div>
                            ))}
                         </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-4">
                     <div className="flex gap-4">
                        <div className="relative flex-1">
                          <input type="text" className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl text-sm font-black uppercase outline-none text-slate-900 focus:border-amber-500 shadow-inner" placeholder="SEARCH SKU..." value={productSearch} onChange={e => { setProductSearch(e.target.value); setShowProductResults(true); }} />
                          {showProductResults && filteredProducts.length > 0 && (
                            <div className="absolute top-full left-0 right-0 z-[100] mt-2 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden perfect-scroll scrollbar-premium">
                               {filteredProducts.map(p => (
                                 <div key={p.id} onClick={() => addItemToTransfer(p)} className="p-4 hover:bg-amber-50 cursor-pointer border-b border-slate-50 last:border-none">
                                    <p className="text-xs font-black uppercase text-slate-900">{p.brand} {p.model}</p>
                                    <p className="text-[9px] font-bold text-slate-400">STOCK: {p.stock}</p>
                                 </div>
                               ))}
                            </div>
                          )}
                        </div>
                        <button onClick={() => setIsScanning(!isScanning)} className={`w-16 h-16 rounded-2xl border-2 flex items-center justify-center transition-all ${isScanning ? 'bg-amber-500 border-amber-400 text-white shadow-lg' : 'bg-white border-slate-100 text-slate-400 shadow-sm'}`}><i className={`fas ${isScanning ? 'fa-times' : 'fa-barcode'}`}></i></button>
                     </div>
                     {(isScanning || scanError) && (
                        <div className="relative bg-slate-900 rounded-[2.5rem] border-4 border-slate-800 aspect-square md:aspect-video shadow-2xl overflow-hidden min-h-[300px]">
                           <div id="transfer-barcode-reader" className="w-full h-full"></div>
                        </div>
                     )}
                  </div>
                </div>

                <div className="space-y-6">
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Shipment Cart</h4>
                  <div className="space-y-3">
                     {draft.items.map((item, idx) => (
                        <div key={idx} className="p-5 bg-slate-50 rounded-[1.8rem] flex justify-between items-center border border-slate-100">
                           <div className="flex-1 mr-2 overflow-hidden"><p className="text-xs font-black uppercase text-slate-900 truncate">{item.product.brand} {item.product.model}</p></div>
                           <div className="flex items-center space-x-3 shrink-0">
                              <button onClick={() => { const it = [...draft.items]; if (it[idx].qty > 1) it[idx].qty -= 1; setDraft({...draft, items: it}); }} className="w-6 h-6 rounded-lg bg-white border border-slate-100 text-slate-400"><i className="fas fa-minus text-[8px]"></i></button>
                              <span className="w-6 text-center font-black text-xs text-slate-900">{item.qty}</span>
                              <button onClick={() => { const it = [...draft.items]; it[idx].qty += 1; setDraft({...draft, items: it}); }} className="w-6 h-6 rounded-lg bg-white border border-slate-100 text-slate-400"><i className="fas fa-plus text-[8px]"></i></button>
                              <button onClick={() => setDraft({...draft, items: draft.items.filter((_, i) => i !== idx)})} className="text-rose-400 ml-2"><i className="fas fa-trash-alt"></i></button>
                           </div>
                        </div>
                     ))}
                     {draft.items.length === 0 && <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest italic py-8 text-center border-2 border-dashed border-slate-100 rounded-3xl">Cart is empty</p>}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-8 md:p-14 pt-4 border-t border-slate-50 bg-white shrink-0">
              <button onClick={handleCreateTransfer} disabled={!draft.destinationShopId || draft.items.length === 0} className={`w-full py-6 rounded-[2rem] font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl transition-all flex items-center justify-center ${draft.destinationShopId && draft.items.length > 0 ? 'bg-slate-900 text-white active-tap' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}>
                {draft.destinationShopId ? 'AUTHORIZE SHIPMENT' : 'SELECT VALID DESTINATION'} <i className={`fas ${draft.destinationShopId ? 'fa-truck' : 'fa-lock'} ml-2 text-amber-500`}></i>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
