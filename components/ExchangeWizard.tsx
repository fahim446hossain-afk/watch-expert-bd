import React, { useState, useMemo } from 'react';
import { Sale, Product, SaleItem, PaymentMethod, ItemCondition } from '../types';
import { formatCurrency, getSystemDate } from '../utils/formatters';

interface ExchangeWizardProps {
  sourceSale: Sale;
  products: Product[];
  onCancel: () => void;
  onComplete: (exchangeSaleData: Omit<Sale, 'id' | 'invoiceNumber'>, returnedItems: SaleItem[]) => void;
}

const ExchangeWizard: React.FC<ExchangeWizardProps> = ({ sourceSale, products, onCancel, onComplete }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [returnedItems, setReturnedItems] = useState<SaleItem[]>([]);
  const [replacementItems, setReplacementItems] = useState<SaleItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [searchQuery, setSearchQuery] = useState('');

  const conditions: ItemCondition[] = ['New', 'Good', 'Used', 'Damaged'];

  const paymentMethods: PaymentMethod[] = [
    'Cash', 'Bkash', 'Nagad', 'Rocket', 'Upay', 
    'Card - VISA', 'Card - Master', 'Card - AMEX', 
    'Bank Transfer', 'Due'
  ];

  const toggleReturnItem = (item: SaleItem) => {
    const exists = returnedItems.find(i => i.product.id === item.product.id);
    if (exists) {
      setReturnedItems(returnedItems.filter(i => i.product.id !== item.product.id));
    } else {
      setReturnedItems([...returnedItems, { ...item, condition: 'Good', isReturn: true }]);
    }
  };

  const updateReturnCondition = (productId: string, condition: ItemCondition) => {
    setReturnedItems(prev => prev.map(item => 
      item.product.id === productId ? { ...item, condition } : item
    ));
  };

  const addReplacementItem = (product: Product) => {
    setReplacementItems([...replacementItems, { 
      product, 
      qty: 1, 
      discount: 0, 
      warranty: product.warranty, 
      warrantyType: product.warrantyType 
    }]);
    setSearchQuery('');
  };

  const filteredReplacementProducts = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    const available = products.filter(p => p.stock > 0);
    if (!query) return available.slice(0, 8);
    
    return available.filter(p => 
      p.brand.toLowerCase().includes(query) || 
      p.model.toLowerCase().includes(query)
    ).slice(0, 8);
  }, [products, searchQuery]);

  const returnCredit = useMemo(() => returnedItems.reduce((acc, i) => acc + (i.product.mrp * i.qty - i.discount), 0), [returnedItems]);
  const replacementCost = useMemo(() => replacementItems.reduce((acc, i) => acc + (i.product.mrp * i.qty - i.discount), 0), [replacementItems]);
  const netBalance = replacementCost - returnCredit;

  const handleFinalize = () => {
    const totalProfit = replacementItems.reduce((acc, i) => acc + ((i.product.mrp - i.product.cost) * i.qty - i.discount), 0);
    onComplete({
      date: getSystemDate(),
      customerId: sourceSale.customerId,
      customerName: sourceSale.customerName,
      customerPhone: sourceSale.customerPhone,
      customerAddress: sourceSale.customerAddress,
      items: replacementItems,
      grandTotal: Math.max(0, netBalance),
      totalProfit,
      paymentMethod,
      paymentStatus: 'Paid',
      parentSaleId: sourceSale.id,
      parentInvoiceNumber: sourceSale.invoiceNumber,
      isExchange: true,
      exchangeCredit: returnCredit
    }, returnedItems);
  };

  return (
    <div className="animate-fade-in space-y-6 pb-20 px-1 max-w-4xl mx-auto flex flex-col h-auto">
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl overflow-hidden">
        <div className="p-8 border-b border-slate-50">
          <div className="p-6 bg-amber-50 border-2 border-dashed border-amber-200 rounded-3xl flex flex-col sm:flex-row items-center justify-between gap-4">
             <div className="flex items-center space-x-4">
                <div className="w-14 h-14 bg-amber-500 rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg">
                   <i className="fas fa-sync-alt"></i>
                </div>
                <div>
                   <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest leading-none mb-1">Exchange Protocol</p>
                   <h4 className="text-lg font-black text-slate-900 leading-none">Return from {sourceSale.invoiceNumber}</h4>
                </div>
             </div>
             <button onClick={onCancel} className="text-[10px] font-black uppercase text-slate-400 tracking-widest hover:text-rose-500 transition-colors">Discard Registry</button>
          </div>
        </div>

        <div className="p-8">
          {step === 1 && (
            <div className="space-y-6 animate-fade-in">
               <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">1. Return Registry</h2>
                  <span className="text-[10px] font-black bg-amber-500 text-white px-3 py-1 rounded-full">{returnedItems.length} selected</span>
               </div>
               <div className="space-y-3">
                  {sourceSale.items.map((item, idx) => {
                    const currentReturn = returnedItems.find(i => i.product.id === item.product.id);
                    const isSelected = !!currentReturn;
                    return (
                      <div key={idx} className={`p-6 rounded-[2rem] border-2 transition-all ${isSelected ? 'border-amber-500 bg-amber-50 shadow-lg scale-[1.02]' : 'border-slate-100 bg-white hover:border-slate-200'}`}>
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                          <div className="flex items-center space-x-4 flex-1 cursor-pointer" onClick={() => toggleReturnItem(item)}>
                            <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${isSelected ? 'bg-amber-500 text-white shadow-md' : 'bg-slate-100 text-transparent'}`}><i className="fas fa-check text-xs"></i></div>
                            <div className="overflow-hidden">
                              <p className="font-black text-slate-900 text-sm uppercase tracking-tight truncate">{item.product.brand} {item.product.model}</p>
                              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Original Value: {formatCurrency(item.product.mrp * item.qty - item.discount)}</p>
                            </div>
                          </div>
                          {isSelected && (
                             <div className="flex items-center bg-white p-2 rounded-xl border border-amber-200 w-full sm:w-auto">
                               <span className="text-[10px] font-black text-slate-400 uppercase mr-3 ml-2 shrink-0">Condition</span>
                               <select 
                                 className="flex-1 bg-slate-50 border-none rounded-lg px-4 py-2 text-[10px] font-black uppercase outline-none cursor-pointer"
                                 value={currentReturn.condition}
                                 onChange={(e) => updateReturnCondition(item.product.id, e.target.value as ItemCondition)}
                               >
                                 {conditions.map(c => <option key={c} value={c}>{c}</option>)}
                               </select>
                             </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
               </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-8 animate-fade-in">
               <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">2. Replacement Vault</h2>
                  <span className="text-[10px] font-black bg-indigo-500 text-white px-3 py-1 rounded-full">{replacementItems.length} selected</span>
               </div>

               <div className="relative group">
                  <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-amber-500 transition-colors"></i>
                  <input 
                    type="text" 
                    placeholder="Search brand or model SKU..." 
                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-slate-100 rounded-[1.5rem] text-sm font-bold focus:bg-white focus:border-amber-500 transition-all outline-none"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
               </div>

               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredReplacementProducts.map(p => (
                     <div key={p.id} onClick={() => addReplacementItem(p)} className="p-5 bg-white border border-slate-100 rounded-[1.5rem] flex justify-between items-center cursor-pointer hover:border-amber-500 hover:shadow-lg transition-all active-tap group">
                        <div className="overflow-hidden mr-2">
                           <p className="text-xs font-black uppercase text-slate-900 group-hover:text-amber-600 transition-colors truncate">{p.brand} {p.model}</p>
                           <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{formatCurrency(p.mrp)} • STOCK: {p.stock}</p>
                        </div>
                        <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-amber-500 group-hover:text-white transition-all shrink-0"><i className="fas fa-plus text-[10px]"></i></div>
                     </div>
                  ))}
               </div>
               
               {replacementItems.length > 0 && (
                 <div className="space-y-3 pt-6 border-t border-slate-100">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-4">Draft Shipment</p>
                    {replacementItems.map((item, idx) => (
                       <div key={idx} className="p-5 bg-slate-50 rounded-[1.8rem] flex justify-between items-center border border-slate-100 shadow-inner group animate-fade-in">
                          <div className="overflow-hidden mr-4">
                            <p className="text-xs font-black uppercase text-slate-900 truncate">{item.product.brand} {item.product.model}</p>
                            <p className="text-[9px] font-black text-indigo-500 uppercase tracking-widest leading-none mt-1">{item.warranty} PROTECTION</p>
                          </div>
                          <div className="flex items-center gap-4 shrink-0">
                            <p className="text-sm font-black text-slate-900">{formatCurrency(item.product.mrp)}</p>
                            <button onClick={() => setReplacementItems(replacementItems.filter((_, i) => i !== idx))} className="w-8 h-8 rounded-lg bg-rose-50 text-rose-400 hover:bg-rose-500 hover:text-white transition-all flex items-center justify-center active-tap"><i className="fas fa-times text-[10px]"></i></button>
                          </div>
                       </div>
                    ))}
                 </div>
               )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-8 animate-fade-in">
               <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">3. Settlement Ledger</h2>
               <div className="bg-slate-900 rounded-[3rem] p-10 text-white space-y-8 shadow-2xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full -mr-24 -mt-24 blur-3xl"></div>
                  
                  <div className="space-y-5">
                    <div className="flex justify-between items-center pb-5 border-b border-white/5">
                       <span className="text-[10px] font-black uppercase text-white/40 tracking-[0.3em]">Replacement Valuation</span>
                       <span className="text-lg font-black">{formatCurrency(replacementCost)}</span>
                    </div>
                    <div className="flex justify-between items-center pb-5 border-b border-white/5 text-amber-500">
                       <span className="text-[10px] font-black uppercase tracking-[0.3em]">Credit Registry Applied</span>
                       <span className="text-lg font-black">-{formatCurrency(returnCredit)}</span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row justify-between items-center gap-8 pt-4">
                     <div className="text-center sm:text-left">
                        <p className="text-[10px] font-black uppercase text-white/40 mb-3 tracking-[0.2em]">Settlement Balance</p>
                        <p className="text-5xl font-black tracking-tighter text-white">
                          {netBalance > 0 ? formatCurrency(netBalance) : formatCurrency(0)}
                        </p>
                     </div>
                     {netBalance > 0 && (
                        <div className="w-full sm:w-64">
                          <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-3 ml-2">Channel</p>
                          <select 
                            className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-5 text-xs font-black text-white outline-none cursor-pointer hover:bg-white/10 transition-all shadow-inner"
                            value={paymentMethod} 
                            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                          >
                             {paymentMethods.map(method => (
                               <option key={method} value={method} className="text-slate-900 font-bold">{method}</option>
                             ))}
                          </select>
                        </div>
                     )}
                  </div>
               </div>
            </div>
          )}
        </div>

        <div className="p-8 bg-white border-t border-slate-50">
          <div className="max-w-xl mx-auto">
            {step === 1 && (
              <button onClick={() => setStep(2)} disabled={returnedItems.length === 0} className="w-full py-6 bg-slate-900 text-white rounded-[2rem] font-black uppercase text-[11px] tracking-widest disabled:opacity-30 active-tap shadow-2xl transition-all flex items-center justify-center">Select Replacement Items <i className="fas fa-arrow-right ml-3 text-amber-500"></i></button>
            )}
            {step === 2 && (
              <div className="flex space-x-4">
                <button onClick={() => setStep(1)} className="flex-1 py-6 text-slate-400 font-black uppercase text-[11px] tracking-widest hover:text-slate-900 transition-colors">Adjust Returns</button>
                <button onClick={() => setStep(3)} disabled={replacementItems.length === 0} className="flex-[2] py-6 bg-slate-900 text-white rounded-[2rem] font-black uppercase text-[11px] tracking-widest active-tap shadow-2xl flex items-center justify-center">Finalize Ledger <i className="fas fa-arrow-right ml-3 text-amber-500"></i></button>
              </div>
            )}
            {step === 3 && (
              <div className="flex space-x-4">
                <button onClick={() => setStep(2)} className="flex-1 py-6 text-slate-400 font-black uppercase text-[11px] tracking-widest hover:text-slate-900 transition-colors">Adjust Selection</button>
                <button onClick={handleFinalize} className="flex-[2] py-6 bg-emerald-600 text-white rounded-[2rem] font-black uppercase text-[12px] tracking-[0.2em] shadow-2xl active-tap hover:bg-emerald-700 transition-all flex items-center justify-center">Authorize Exchange <i className="fas fa-check-circle ml-3"></i></button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExchangeWizard;