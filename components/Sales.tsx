import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Sale, Product, Customer, PaymentMethod, SaleItem, ItemCondition } from '../types';
import { getSystemDate } from '../utils/formatters';

declare const Html5Qrcode: any;

interface SalesProps {
  sales: Sale[];
  products: Product[];
  customers: Customer[];
  onAddSale: (sale: Omit<Sale, 'id' | 'invoiceNumber'>, returnedItems?: SaleItem[]) => void;
  onGenerateInvoice: (sale: Sale) => void;
  onVoidSale: (id: string) => void;
  onStartExchange: (sale: Sale) => void;
}

const Sales: React.FC<SalesProps> = ({ sales, products, customers, onAddSale, onGenerateInvoice, onStartExchange, onVoidSale }) => {
  const [isDrafting, setIsDrafting] = useState(false);
  const [draftStep, setDraftStep] = useState<1 | 2 | 3>(1);
  const [isLocking, setIsLocking] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [hasTorch, setHasTorch] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [scanMode, setScanMode] = useState<'PURCHASE' | 'RETURN'>('PURCHASE');
  const [salesSearch, setSalesSearch] = useState('');
  const [lastScannedItem, setLastScannedItem] = useState<Product | null>(null);

  const [availableAgents] = useState([
    { id: 'owner', name: 'Habib Ullah', role: 'Owner' },
    { id: 'manager', name: 'Md. Fahim Hossain', role: 'Store Manager' },
    { id: 'support', name: 'Sales Associate', role: 'Sales Lead' }
  ]);

  const paymentMethods: PaymentMethod[] = [
    'Cash', 'Bkash', 'Nagad', 'Rocket', 'Upay', 
    'Card - VISA', 'Card - Master', 'Card - AMEX', 
    'Bank Transfer', 'Due'
  ];

  const [draft, setDraft] = useState<{
    customerId: string;
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    salespersonName: string;
    salespersonRole: string;
    items: SaleItem[];
    returnedItems: SaleItem[];
    paymentMethod: PaymentMethod;
  }>({
    customerId: '', customerName: '', customerPhone: '', customerAddress: '', salespersonName: '', salespersonRole: '', items: [], returnedItems: [], paymentMethod: 'Cash'
  });

  const [customerSearch, setCustomerSearch] = useState('');
  const [phoneSearch, setPhoneSearch] = useState('');
  const [showCustomerResults, setShowCustomerResults] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [showResults, setShowResults] = useState(false);

  const html5QrCodeRef = useRef<any>(null);

  const stopScanner = async () => {
    if (html5QrCodeRef.current) {
      try {
        if (html5QrCodeRef.current.isScanning) {
          await html5QrCodeRef.current.stop();
        }
        await html5QrCodeRef.current.clear();
      } catch (e) {
        console.warn("Scanner shutdown info:", e);
      } finally { 
        html5QrCodeRef.current = null;
        setTorchOn(false);
        setHasTorch(false);
      }
    }
  };

  const startScanner = async () => {
    if (typeof Html5Qrcode === 'undefined') return;
    setScanError(null);
    await stopScanner();

    setTimeout(async () => {
      try {
        const containerId = "sales-barcode-reader";
        const container = document.getElementById(containerId);
        if (!container) return;

        const scanner = new Html5Qrcode(containerId);
        html5QrCodeRef.current = scanner;
        
        await scanner.start(
          { facingMode: "environment" },
          { fps: 30, qrbox: { width: 260, height: 260 }, aspectRatio: 1.0 },
          (decodedText: string) => {
            const found = products.find(p => p.barcode === decodedText);
            if (found) {
              setLastScannedItem(found);
              setTimeout(() => setLastScannedItem(null), 1500);

              if (scanMode === 'PURCHASE') {
                if (found.stock > 0) { 
                  addItemToDraft(found); 
                  playBeep(); 
                } else {
                  alert(`OUT OF STOCK: ${found.brand} ${found.model}`);
                }
              } else { 
                addReturnToDraft(found); 
                playBeep(); 
              }
            }
          }, 
          () => {} 
        );

        const capabilities = scanner.getRunningTrackCapabilities();
        if (capabilities.torch) setHasTorch(true);

      } catch (e: any) {
        setScanError("Camera unavailable. Please check permissions.");
        setIsScanning(false);
      }
    }, 450);
  };

  const toggleTorch = async () => {
    if (html5QrCodeRef.current && hasTorch) {
      try {
        const nextState = !torchOn;
        await html5QrCodeRef.current.applyVideoConstraints({
          advanced: [{ torch: nextState }]
        });
        setTorchOn(nextState);
      } catch (e) { console.error(e); }
    }
  };

  const playBeep = () => {
    const beep = document.getElementById('scan-beep') as HTMLAudioElement;
    if (beep) { beep.currentTime = 0; beep.play().catch(() => {}); }
  };

  useEffect(() => {
    if (isScanning && draftStep === 3) startScanner();
    else stopScanner();
    return () => { stopScanner(); };
  }, [isScanning, draftStep]);

  const addItemToDraft = (product: Product) => {
    setDraft(prev => {
      const exists = prev.items.find(i => i.product.id === product.id);
      if (exists) return { ...prev, items: prev.items.map(i => i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i) };
      return { ...prev, items: [...prev.items, { product, qty: 1, discount: 0, warranty: product.warranty, warrantyType: product.warrantyType }] };
    });
    setGlobalSearch(''); setShowResults(false);
  };

  const addReturnToDraft = (product: Product) => {
    setDraft(prev => {
      const exists = prev.returnedItems.find(i => i.product.id === product.id);
      if (exists) return { ...prev, returnedItems: prev.returnedItems.map(i => i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i) };
      return { ...prev, returnedItems: [...prev.returnedItems, { product, qty: 1, discount: 0, warranty: 'N/A', warrantyType: 'Return', condition: 'Good', isReturn: true }] };
    });
    setGlobalSearch(''); setShowResults(false);
  };

  const finalizeSale = () => {
    if (draft.items.length === 0 || isLocking) return;
    setIsLocking(true);
    const returnCredit = draft.returnedItems.reduce((acc, i) => acc + (i.product.mrp * i.qty - i.discount), 0);
    const subTotalAmount = draft.items.reduce((acc, i) => acc + (i.product.mrp * i.qty - i.discount), 0);
    const grandTotal = Math.max(0, subTotalAmount - returnCredit);
    const totalProfit = draft.items.reduce((acc, i) => acc + ((i.product.mrp - i.product.cost) * i.qty - i.discount), 0);
    
    onAddSale({
      date: getSystemDate(), 
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      salespersonName: draft.salespersonName, 
      salespersonRole: draft.salespersonRole,
      customerId: draft.customerId || 'walk-in-' + Date.now(),
      customerName: (draft.customerName || customerSearch || "Walk-in Customer").trim(),
      customerPhone: (draft.customerPhone || phoneSearch).trim(), 
      customerAddress: (draft.customerAddress || '').trim(),
      items: draft.items, 
      grandTotal, 
      totalProfit, 
      paymentMethod: draft.paymentMethod,
      paymentStatus: 'Paid', 
      isExchange: draft.returnedItems.length > 0, 
      exchangeCredit: returnCredit, 
      returnedItems: draft.returnedItems
    }, draft.returnedItems);
    resetDraft();
  };

  const resetDraft = () => {
    setDraft({ customerId: '', customerName: '', customerPhone: '', customerAddress: '', salespersonName: '', salespersonRole: '', items: [], returnedItems: [], paymentMethod: 'Cash' });
    setCustomerSearch(''); setPhoneSearch(''); setDraftStep(1); setIsDrafting(false); setIsLocking(false); setIsScanning(false); setScanError(null);
  };

  const filteredSales = useMemo(() => {
    const q = salesSearch.toLowerCase().trim();
    if (!q) return sales;
    return sales.filter(s => s.invoiceNumber.toLowerCase().includes(q) || s.customerName.toLowerCase().includes(q));
  }, [sales, salesSearch]);

  const customerSearchResults = useMemo(() => {
    const qName = customerSearch.toLowerCase().trim();
    const qPhone = phoneSearch.toLowerCase().trim();
    if (!qName && !qPhone) return [];
    return (customers || []).filter(c => 
      (qName && c.name.toLowerCase().includes(qName)) || 
      (qPhone && c.phone && c.phone.includes(qPhone))
    ).slice(0, 10);
  }, [customers, customerSearch, phoneSearch]);

  const productSearchResults = useMemo(() => {
    const q = globalSearch.toLowerCase().trim();
    if (!q) return products.slice(0, 10);
    return products.filter(p => p.brand.toLowerCase().includes(q) || p.model.toLowerCase().includes(q) || p.barcode.toLowerCase().includes(q)).slice(0, 20);
  }, [products, globalSearch]);

  const subTotalValue = draft.items.reduce((acc, i) => acc + (i.product.mrp * i.qty - i.discount), 0);
  const totalReturnVal = draft.returnedItems.reduce((acc, i) => acc + (i.product.mrp * i.qty - i.discount), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 px-2">
        <div>
          <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight leading-none">SALES HUB</h2>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mt-2">Certified Transaction Registry</p>
        </div>
        {!isDrafting && (
          <div className="flex w-full md:w-auto gap-3">
             <div className="relative flex-1 md:w-64">
                <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-slate-300"></i>
                <input type="text" placeholder="Find Invoice..." className="w-full pl-12 pr-4 py-4 bg-white border border-slate-100 rounded-2xl text-xs font-black uppercase outline-none focus:border-amber-500 shadow-sm" value={salesSearch} onChange={(e) => setSalesSearch(e.target.value)} />
             </div>
             <button onClick={() => setIsDrafting(true)} className="bg-slate-900 text-white px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl active-tap flex items-center shrink-0">
               <i className="fas fa-plus mr-2 text-amber-500"></i> NEW SALE
             </button>
          </div>
        )}
      </div>

      {isDrafting ? (
        <div className="bg-white rounded-[3rem] border border-slate-100 shadow-xl overflow-hidden flex flex-col animate-slide-up min-h-[70vh]">
          <div className="p-6 md:p-14 space-y-10 flex-1 flex flex-col">
            <div className="flex items-center justify-center space-x-12 mb-10 shrink-0">
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex flex-col items-center space-y-2">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-sm font-black transition-all ${draftStep >= s ? 'bg-slate-900 text-amber-500 shadow-lg' : 'bg-slate-100 text-slate-300'}`}>{draftStep > s ? <i className="fas fa-check"></i> : s}</div>
                  <p className={`text-[9px] font-black uppercase tracking-widest ${draftStep >= s ? 'text-slate-900' : 'text-slate-300'}`}>{s === 1 ? 'AGENT' : s === 2 ? 'CLIENT' : 'VAULT'}</p>
                </div>
              ))}
            </div>

            {draftStep === 1 && (
              <div className="max-w-4xl mx-auto space-y-8 animate-fade-in text-center pb-10 flex-1 flex flex-col justify-center w-full">
                <h3 className="text-2xl font-black uppercase text-slate-900">Dispatcher Identity</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto w-full">
                  <div className="space-y-2 text-left">
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">Full Name</label>
                    <input 
                      type="text" 
                      className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl text-sm font-black uppercase outline-none focus:bg-white focus:border-amber-500 transition-all" 
                      placeholder="ENTER NAME"
                      value={draft.salespersonName}
                      onChange={(e) => setDraft({...draft, salespersonName: e.target.value.trim().toUpperCase()})}
                    />
                  </div>
                  <div className="space-y-2 text-left">
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">Designation / Role</label>
                    <input 
                      type="text" 
                      className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl text-sm font-black uppercase outline-none focus:bg-white focus:border-amber-500 transition-all" 
                      placeholder="ENTER ROLE"
                      value={draft.salespersonRole}
                      onChange={(e) => setDraft({...draft, salespersonRole: e.target.value.trim().toUpperCase()})}
                    />
                  </div>
                </div>

                <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Quick Select Registry</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto w-full">
                  {availableAgents.map(agent => (
                    <div key={agent.id} className={`p-8 rounded-[2.5rem] border-2 transition-all cursor-pointer active-tap ${draft.salespersonName === agent.name.toUpperCase() ? 'border-amber-500 bg-amber-50 shadow-md' : 'border-slate-50 bg-slate-50'}`} onClick={() => setDraft({...draft, salespersonName: agent.name.toUpperCase(), salespersonRole: agent.role.toUpperCase()})}>
                      <div className={`w-16 h-16 rounded-[1.5rem] mx-auto mb-4 flex items-center justify-center ${draft.salespersonName === agent.name.toUpperCase() ? 'bg-slate-900 text-amber-500' : 'bg-slate-200 text-slate-400'}`}><i className="fas fa-user-tie text-2xl"></i></div>
                      <p className="text-xs font-black uppercase text-slate-900">{agent.name}</p>
                      <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">{agent.role}</p>
                    </div>
                  ))}
                </div>
                
                {draft.salespersonName && (
                  <button onClick={() => setDraftStep(2)} className="w-full max-w-xs py-6 mx-auto bg-slate-900 text-white rounded-3xl font-black uppercase text-[11px] tracking-[0.2em] active-tap shadow-2xl mt-8">
                    Confirm identity <i className="fas fa-arrow-right ml-3 text-amber-500"></i>
                  </button>
                )}
              </div>
            )}

            {draftStep === 2 && (
              <div className="max-w-2xl mx-auto space-y-8 animate-fade-in pb-10 flex-1 flex flex-col justify-center">
                <div className="text-center">
                  <h3 className="text-2xl font-black uppercase text-slate-900">Client Registry</h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Specify Name and Number</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 relative">
                  <div className="relative group">
                    <i className="fas fa-user absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-amber-500 transition-colors"></i>
                    <input type="text" className="w-full pl-14 pr-6 py-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] text-sm font-black uppercase outline-none focus:bg-white focus:border-amber-500 transition-all text-slate-900" placeholder="CLIENT NAME" value={customerSearch} onFocus={() => setShowCustomerResults(true)} onChange={e => { setCustomerSearch(e.target.value); setShowCustomerResults(true); setDraft(prev => ({...prev, customerName: e.target.value.trim().toUpperCase()})); }} />
                  </div>
                  <div className="relative group">
                    <i className="fas fa-phone absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-amber-500 transition-colors"></i>
                    <input type="tel" className="w-full pl-14 pr-6 py-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] text-sm font-black uppercase outline-none focus:bg-white focus:border-amber-500 transition-all text-slate-900" placeholder="PHONE NUMBER" value={phoneSearch} onFocus={() => setShowCustomerResults(true)} onChange={e => { setPhoneSearch(e.target.value); setShowCustomerResults(true); setDraft(prev => ({...prev, customerPhone: e.target.value.trim()})); }} />
                  </div>

                  {showCustomerResults && customerSearchResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 z-[100] mt-3 bg-white rounded-[2rem] shadow-2xl border border-slate-100 overflow-hidden max-h-60 overflow-y-auto">
                      {customerSearchResults.map(c => (
                        <div key={c.id} onClick={() => { setDraft({...draft, customerId: c.id, customerName: c.name, customerPhone: c.phone || ''}); setCustomerSearch(c.name); setPhoneSearch(c.phone || ''); setShowCustomerResults(false); }} className="p-6 hover:bg-indigo-50 cursor-pointer border-b border-slate-50 last:border-none group">
                          <p className="text-sm font-black uppercase text-slate-900 group-hover:text-indigo-600 transition-colors">{c.name}</p>
                          <p className="text-[10px] font-bold text-slate-400 tracking-widest mt-1 flex items-center"><i className="fas fa-phone mr-2 text-amber-500/50"></i> {c.phone || 'NO RECORD'}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-10 bg-slate-900 rounded-[3rem] border-4 border-slate-800 shadow-2xl relative overflow-hidden">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] mb-4">Registry Authorization</p>
                    <div className="animate-fade-in">
                      <p className="text-3xl font-black text-white uppercase tracking-tight truncate">{draft.customerName || 'NEW MEMBER'}</p>
                      <p className="text-sm font-bold text-amber-500 tracking-[0.2em] mt-2">{draft.customerPhone || 'NO CONTACT ASSIGNED'}</p>
                    </div>
                </div>

                <div className="flex gap-4">
                  <button onClick={() => setDraftStep(1)} className="flex-1 py-7 text-slate-400 font-black uppercase text-[11px] tracking-widest active-tap">Back</button>
                  <button onClick={() => setDraftStep(3)} className="flex-[2] py-7 bg-indigo-600 text-white rounded-[2rem] font-black uppercase text-[11px] tracking-[0.2em] active-tap shadow-2xl">
                    Open Stock Vault <i className="fas fa-arrow-right ml-3 text-amber-400"></i>
                  </button>
                </div>
              </div>
            )}
            
            {/* Step 3 content follows... */}
            {draftStep === 3 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-fade-in flex-1">
                {/* ... rest of existing Step 3 JSX ... */}
                <div className="lg:col-span-5 space-y-6 flex flex-col shrink-0">
                  {/* Exchange Indicator */}
                  {draft.returnedItems.length > 0 && (
                    <div className="bg-amber-50 border-2 border-dashed border-amber-200 p-5 rounded-3xl animate-pulse">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center text-white shadow-lg">
                           <i className="fas fa-sync-alt"></i>
                        </div>
                        <div>
                          <p className="text-[9px] font-black text-amber-700 uppercase tracking-widest leading-none mb-1">Exchange Mode Active</p>
                          <p className="text-[8px] font-bold text-amber-500 uppercase">Inbound credit applied to net settlement</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="relative">
                    <input type="text" className="w-full pl-12 pr-6 py-7 bg-slate-50 border-2 border-slate-100 rounded-[2.5rem] text-base font-black uppercase outline-none focus:border-amber-500 transition-all text-slate-900" placeholder={`SCAN ${scanMode === 'RETURN' ? 'INBOUND' : 'OUTBOUND'} ASSET...`} value={globalSearch} onChange={e => { setGlobalSearch(e.target.value); setShowResults(true); }} />
                    {showResults && productSearchResults.length > 0 && (
                      <div className="absolute top-full left-0 right-0 z-50 mt-4 bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 overflow-hidden max-h-80 overflow-y-auto">
                        {productSearchResults.map(p => (
                          <div key={p.id} onClick={() => scanMode === 'PURCHASE' ? addItemToDraft(p) : addReturnToDraft(p)} className="p-6 flex justify-between items-center hover:bg-amber-50 cursor-pointer border-b border-slate-50 last:border-none group">
                            <div><p className="text-sm font-black uppercase text-slate-900 group-hover:text-amber-600">{p.brand} {p.model}</p><p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">AVAIL: {p.stock}</p></div>
                            <p className="text-base font-black text-slate-900">৳{p.mrp.toLocaleString()}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  {/* Exchange Toggle Switch */}
                  <div className="grid grid-cols-2 gap-4 shrink-0">
                     <button onClick={() => setScanMode(scanMode === 'PURCHASE' ? 'RETURN' : 'PURCHASE')} className={`py-6 rounded-3xl border-2 transition-all flex flex-col items-center justify-center gap-2 ${scanMode === 'RETURN' ? 'bg-amber-500 border-amber-400 text-white shadow-xl scale-[1.02]' : 'bg-slate-50 border-slate-100 text-slate-400'}`}>
                        <i className={`fas ${scanMode === 'RETURN' ? 'fa-sync-alt' : 'fa-undo'}`}></i> 
                        <span className="text-[9px] font-black uppercase tracking-[0.2em]">{scanMode === 'RETURN' ? 'Return Mode' : 'Switch to Return'}</span>
                     </button>
                     <button onClick={() => { setIsScanning(!isScanning); setScanError(null); }} className={`py-6 rounded-3xl border-2 transition-all flex flex-col items-center justify-center gap-2 ${isScanning ? 'bg-indigo-600 border-indigo-500 text-white shadow-xl' : 'bg-slate-50 border-slate-100 text-slate-400'}`}>
                        <i className="fas fa-barcode"></i> 
                        <span className="text-[9px] font-black uppercase tracking-[0.2em]">{isScanning ? 'Stop Scanner' : 'Start Scanner'}</span>
                     </button>
                  </div>

                  {isScanning && (
                    <div className="relative bg-slate-950 rounded-[2.5rem] border-4 border-slate-800 aspect-square shadow-2xl overflow-hidden min-h-[360px] group flex flex-col">
                      <div id="sales-barcode-reader" className="w-full h-full opacity-80"></div>
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                        <div className={`w-64 h-64 border-[3px] border-dashed rounded-3xl relative flex items-center justify-center transition-all ${lastScannedItem ? 'scale-110 border-amber-400' : 'animate-pulse ' + (scanMode === 'RETURN' ? 'border-amber-500/60' : 'border-indigo-500/60')}`}>
                           
                           {/* Real-time Model Name HUD */}
                           {lastScannedItem ? (
                              <div className="bg-white px-8 py-6 rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.5)] border-4 border-slate-900 flex flex-col items-center animate-fade-in pointer-events-auto">
                                 <span className={`text-[8px] font-black uppercase tracking-[0.3em] mb-2 px-3 py-1 rounded-full ${scanMode === 'RETURN' ? 'bg-amber-500 text-white' : 'bg-indigo-600 text-white'}`}>
                                    {scanMode === 'RETURN' ? 'INBOUND DETECTED' : 'OUTBOUND ADDED'}
                                 </span>
                                 <p className="text-lg font-black text-slate-950 uppercase tracking-tighter text-center leading-none mb-1">{lastScannedItem.brand}</p>
                                 <p className="text-sm font-black text-indigo-600 uppercase tracking-tight text-center">{lastScannedItem.model}</p>
                                 <p className="text-[10px] font-black text-slate-400 mt-2">৳{lastScannedItem.mrp.toLocaleString()}</p>
                              </div>
                           ) : (
                             <p className={`absolute -top-12 left-1/2 -translate-x-1/2 font-black text-[10px] uppercase tracking-[0.4em] px-6 py-2 rounded-full whitespace-nowrap ${scanMode === 'RETURN' ? 'bg-amber-500 text-white' : 'bg-indigo-500 text-white'}`}>
                               {scanMode === 'RETURN' ? 'REGISTRY INBOUND' : 'REGISTRY OUTBOUND'}
                             </p>
                           )}

                        </div>
                      </div>
                      {hasTorch && (
                        <button onClick={toggleTorch} className={`absolute top-6 right-6 w-16 h-16 rounded-full backdrop-blur-2xl flex items-center justify-center text-2xl transition-all active-tap z-20 shadow-2xl border-4 ${torchOn ? 'bg-amber-500 text-slate-900 border-amber-300' : 'bg-white/10 text-white border-white/20'}`}>
                          <i className={`fas ${torchOn ? 'fa-lightbulb' : 'fa-bolt'}`}></i>
                        </button>
                      )}
                    </div>
                  )}

                  <div className="space-y-4">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">Settlement Channels</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {paymentMethods.map((m) => (
                        <button key={m} onClick={() => setDraft({...draft, paymentMethod: m})} className={`py-4 px-2 rounded-2xl text-[10px] font-black uppercase tracking-tight transition-all border-2 ${draft.paymentMethod === m ? 'bg-slate-900 border-slate-900 text-white shadow-xl scale-105' : 'bg-slate-50 border-slate-50 text-slate-400'}`}>
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bg-slate-900 rounded-[3rem] p-10 text-white space-y-6 shadow-2xl mt-auto relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
                    <div className="space-y-4 relative z-10">
                       <div className="flex justify-between items-center text-slate-500">
                          <span className="text-[10px] font-black uppercase tracking-widest">Gross Outbound</span>
                          <span className="text-sm font-bold">৳{subTotalValue.toLocaleString()}</span>
                       </div>
                       {totalReturnVal > 0 && (
                         <div className="flex justify-between items-center text-amber-500">
                            <span className="text-[10px] font-black uppercase tracking-widest">Inbound Credit</span>
                            <span className="text-sm font-bold">-৳{totalReturnVal.toLocaleString()}</span>
                         </div>
                       )}
                       <div className="h-px bg-white/10 w-full"></div>
                       <div className="flex justify-between items-end">
                          <div className="space-y-1">
                             <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Final Settlement</p>
                             <p className="text-5xl font-black tracking-tighter text-white">৳{Math.max(0, subTotalValue - totalReturnVal).toLocaleString()}</p>
                          </div>
                          <p className="text-[9px] font-black text-amber-500 uppercase tracking-widest mb-2">{draft.paymentMethod}</p>
                       </div>
                    </div>
                    <button onClick={finalizeSale} disabled={draft.items.length === 0 || isLocking} className="w-full py-6 bg-amber-500 text-slate-900 rounded-[1.8rem] font-black uppercase text-[12px] tracking-[0.2em] active-tap shadow-xl disabled:opacity-20 flex items-center justify-center">
                       {draft.returnedItems.length > 0 ? 'COMPLETE EXCHANGE' : 'AUTHORIZE DISPATCH'} <i className="fas fa-check-circle ml-3"></i>
                    </button>
                    <button onClick={resetDraft} className="w-full text-center text-[9px] font-black text-slate-500 uppercase tracking-[0.4em] hover:text-rose-400 transition-colors">Discard Registry Session</button>
                  </div>
                </div>

                {/* Registry Items List */}
                <div className="lg:col-span-7 flex flex-col min-h-[400px]">
                  <h4 className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.4em] mb-6 px-2">Shipment Movement Ledger</h4>
                  <div className="flex-1 space-y-4 overflow-y-auto pr-2 perfect-scroll scrollbar-premium">
                    {/* Standard Purchases */}
                    {draft.items.map((item, idx) => (
                      <div key={`out-${idx}`} className="bg-white rounded-[2.2rem] p-7 border border-slate-100 shadow-sm flex flex-col sm:flex-row justify-between sm:items-center border-l-8 border-l-indigo-600 gap-6 group hover:shadow-md transition-all">
                        <div className="overflow-hidden mr-4 flex-1">
                          <p className="text-[15px] font-black uppercase text-slate-900 truncate mb-1 group-hover:text-indigo-600 transition-colors">{item.product.brand} {item.product.model}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center">
                            <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2"></span> Outbound Registry • ৳{item.product.mrp.toLocaleString()}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-6 shrink-0">
                           <div className="flex flex-col items-center">
                              <label className="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-1.5">Qty</label>
                              <input type="number" className="w-16 p-3 bg-slate-50 border border-slate-100 rounded-xl text-sm font-black text-center text-slate-900 outline-none focus:border-indigo-500" value={item.qty} onChange={e => { const it = [...draft.items]; it[idx].qty = Math.max(1, Number(e.target.value)); setDraft({...draft, items: it}); }} />
                           </div>
                           <div className="flex flex-col items-center">
                              <label className="text-[8px] font-black text-amber-500 uppercase tracking-widest mb-1.5">Disc (৳)</label>
                              <input type="number" className="w-24 p-3 bg-amber-50/50 border border-amber-100 rounded-xl text-sm font-black text-center text-slate-900 outline-none focus:border-amber-500" value={item.discount || ''} placeholder="0" onChange={e => { const it = [...draft.items]; it[idx].discount = Number(e.target.value); setDraft({...draft, items: it}); }} />
                           </div>
                           <button onClick={() => setDraft({...draft, items: draft.items.filter((_, i) => i !== idx)})} className="w-10 h-10 rounded-xl bg-rose-50 text-rose-300 hover:text-rose-500 active-tap flex items-center justify-center transition-all"><i className="fas fa-trash-alt text-xs"></i></button>
                        </div>
                      </div>
                    ))}

                    {/* Returned Items (Exchange Inbound) */}
                    {draft.returnedItems.map((item, idx) => (
                      <div key={`in-${idx}`} className="bg-amber-50/40 rounded-[2.2rem] p-7 border border-amber-100 shadow-sm flex flex-col sm:flex-row justify-between sm:items-center border-l-8 border-l-amber-500 gap-6 group hover:bg-amber-50 transition-all animate-fade-in">
                        <div className="overflow-hidden mr-4 flex-1">
                          <p className="text-[15px] font-black uppercase text-amber-900 truncate mb-1 group-hover:text-amber-600 transition-colors">{item.product.brand} {item.product.model}</p>
                          <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest flex items-center">
                            <span className="w-2 h-2 bg-amber-500 rounded-full mr-2"></span> Inbound Return • Valuation: ৳{item.product.mrp.toLocaleString()}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-6 shrink-0">
                           <div className="flex flex-col items-center">
                              <label className="text-[8px] font-black text-amber-400 uppercase tracking-widest mb-1.5">Qty</label>
                              <input type="number" className="w-16 p-3 bg-white border border-amber-100 rounded-xl text-sm font-black text-center text-amber-900 outline-none focus:border-amber-500 shadow-inner" value={item.qty} onChange={e => { const it = [...draft.returnedItems]; it[idx].qty = Math.max(1, Number(e.target.value)); setDraft({...draft, returnedItems: it}); }} />
                           </div>
                           <div className="flex flex-col items-center">
                              <label className="text-[8px] font-black text-amber-400 uppercase tracking-widest mb-1.5">Condition</label>
                              <select className="p-3 bg-white border border-amber-100 rounded-xl text-[9px] font-black uppercase text-amber-700 outline-none focus:border-amber-500" value={item.condition} onChange={e => { const it = [...draft.returnedItems]; it[idx].condition = e.target.value as ItemCondition; setDraft({...draft, returnedItems: it}); }}>
                                 <option value="New">New</option>
                                 <option value="Good">Good</option>
                                 <option value="Used">Used</option>
                                 <option value="Damaged">Damaged</option>
                              </select>
                           </div>
                           <button onClick={() => setDraft({...draft, returnedItems: draft.returnedItems.filter((_, i) => i !== idx)})} className="w-10 h-10 rounded-xl bg-white text-amber-300 hover:text-rose-500 active-tap flex items-center justify-center transition-all"><i className="fas fa-times text-xs"></i></button>
                        </div>
                      </div>
                    ))}
                    
                    {draft.items.length === 0 && draft.returnedItems.length === 0 && (
                      <div className="py-24 text-center bg-slate-50/50 rounded-[3rem] border-2 border-dashed border-slate-100">
                         <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 opacity-20 shadow-sm">
                            <i className="fas fa-boxes-stacked text-2xl"></i>
                         </div>
                         <p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-300 italic">Select inventory items to begin registry</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-40 px-2">
          {filteredSales.map(sale => (
            <div key={sale.id} className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm hover:shadow-2xl transition-all cursor-pointer group relative overflow-hidden flex flex-col justify-between h-full min-h-[280px]" onClick={() => onGenerateInvoice(sale)}>
              {sale.isExchange && (
                <div className="absolute top-0 right-0 bg-amber-500 text-white px-8 py-1.5 text-[9px] font-black uppercase tracking-widest rotate-45 translate-x-8 translate-y-4 shadow-lg z-10">
                  Exchange Note
                </div>
              )}
              
              <div>
                <div className="flex justify-between items-start mb-8">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500">{sale.invoiceNumber}</span>
                    <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest mt-1.5">{sale.paymentMethod} • {sale.paymentStatus}</span>
                  </div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase bg-slate-50 px-3 py-1 rounded-full">{sale.date}</span>
                </div>
                
                <h3 className="font-black text-slate-900 text-xl uppercase truncate mb-1 group-hover:text-indigo-600 transition-colors tracking-tight">{sale.customerName}</h3>
                <div className="flex items-center space-x-3">
                   <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{sale.items.length} Asset Entries</p>
                </div>
              </div>
              
              <div className="pt-8 border-t border-slate-50 flex justify-between items-end">
                <div className="space-y-1">
                   <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Global Settlement</p>
                   <p className="text-3xl font-black text-slate-900 tracking-tighter leading-none">৳{sale.grandTotal.toLocaleString()}</p>
                </div>
                <div className="flex items-center space-x-3">
                  {!sale.isExchange && (
                    <button onClick={(e) => { e.stopPropagation(); onStartExchange(sale); }} className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center hover:bg-amber-500 hover:text-white transition-all active-tap shadow-inner border border-amber-100" title="Start Exchange Registry">
                      <i className="fas fa-sync-alt text-sm"></i>
                    </button>
                  )}
                  <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center group-hover:bg-amber-500 transition-all shadow-xl group-hover:scale-105">
                    <i className="fas fa-chevron-right text-xs"></i>
                  </div>
                </div>
              </div>
            </div>
          ))}
          
          {filteredSales.length === 0 && (
             <div className="col-span-full py-40 text-center bg-white rounded-[4rem] border-2 border-dashed border-slate-100">
                <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 opacity-30">
                  <i className="fas fa-receipt text-4xl"></i>
                </div>
                <p className="text-[11px] font-black uppercase text-slate-300 tracking-[0.5em] italic">No transaction records found</p>
             </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Sales;