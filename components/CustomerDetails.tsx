
import React, { useMemo, useState } from 'react';
import { Customer, Sale, ServiceRecord } from '../types';
import { formatCurrency } from '../utils/formatters';

interface CustomerDetailsProps {
  customer: Customer;
  sales: Sale[];
  services: ServiceRecord[];
  onBack: () => void;
  onViewInvoice: (sale: Sale) => void;
  onExchangeSale: (sale: Sale) => void;
}

type SortKey = 'date' | 'total';
type HistoryTab = 'SALES' | 'SERVICES';

const CustomerDetails: React.FC<CustomerDetailsProps> = ({ customer, sales, services, onBack, onViewInvoice, onExchangeSale }) => {
  const [activeTab, setActiveTab] = useState<HistoryTab>('SALES');
  const [sortBy, setSortBy] = useState<SortKey>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const customerSales = useMemo(() => {
    let filtered = sales.filter(s => s.customerId === customer.id);
    
    return filtered.sort((a, b) => {
      if (sortBy === 'date') {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
      } else {
        return sortOrder === 'desc' ? b.grandTotal - a.grandTotal : a.grandTotal - b.grandTotal;
      }
    });
  }, [sales, customer.id, sortBy, sortOrder]);

  const customerServices = useMemo(() => {
    return services.filter(s => s.customerId === customer.id || (customer.phone && s.customerPhone === customer.phone));
  }, [services, customer.id, customer.phone]);

  const totalSpent = useMemo(() => {
    const saleTotal = customerSales.reduce((acc, s) => acc + s.grandTotal, 0);
    const serviceTotal = customerServices.reduce((acc, s) => acc + s.amountReceived, 0);
    return saleTotal + serviceTotal;
  }, [customerSales, customerServices]);

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(key);
      setSortOrder('desc');
    }
  };

  const isEligibleForExchange = (saleDate: string) => {
    try {
      const today = new Date();
      const parts = saleDate.split('/');
      if (parts.length !== 3) return false;
      const sDate = new Date(parseInt(parts[2]), parseInt(parts[0]) - 1, parseInt(parts[1]));
      const diffTime = Math.abs(today.getTime() - sDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 2;
    } catch (e) {
      return false;
    }
  };

  return (
    <div className="animate-fade-in space-y-8 pb-24 px-1 max-w-5xl mx-auto">
      {/* Profile Header */}
      <div className="relative overflow-hidden p-8 md:p-12 rounded-[3rem] bg-slate-900 text-white shadow-2xl border border-white/5">
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/5 rounded-full -mr-40 -mt-40 blur-3xl"></div>
        
        <button onClick={onBack} className="mb-12 w-12 h-12 rounded-2xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all active-tap group">
          <i className="fas fa-arrow-left text-sm group-hover:-translate-x-1 transition-transform"></i>
        </button>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-10 relative z-10">
          <div className="flex items-center space-x-8">
            <div className="w-24 h-24 bg-gradient-to-br from-slate-800 to-slate-900 rounded-[2.5rem] flex items-center justify-center text-4xl font-black text-amber-500 shadow-xl border border-white/10">
              {customer.name.charAt(0).toUpperCase()}
            </div>
            <div className="space-y-2">
              <p className="text-[10px] font-black text-amber-500 uppercase tracking-[0.4em] mb-2">Registry Client</p>
              <h2 className="text-4xl font-black tracking-tight leading-none uppercase font-heading">{customer.name}</h2>
              <div className="flex flex-wrap gap-4 pt-2">
                <span className="flex items-center text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                  <i className="fas fa-phone mr-2.5 text-amber-500/50"></i> {customer.phone || 'No Contact Linked'}
                </span>
                <span className="flex items-center text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                  <i className="fas fa-location-dot mr-2.5 text-amber-500/50"></i> {customer.address || 'Address Unset'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white/5 backdrop-blur-2xl rounded-[2.5rem] p-8 border border-white/10 text-center min-w-[220px] shadow-inner">
            <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em] mb-2">Lifetime Allocation</p>
            <p className="text-4xl font-black text-amber-500 tracking-tighter">{formatCurrency(totalSpent)}</p>
          </div>
        </div>
      </div>

      <div className="flex bg-white p-1.5 rounded-[2rem] border border-slate-100 shadow-sm">
         <button onClick={() => setActiveTab('SALES')} className={`flex-1 py-4 rounded-[1.6rem] text-[11px] font-black uppercase tracking-widest transition-all ${activeTab === 'SALES' ? 'bg-slate-900 text-white shadow-xl' : 'text-slate-400 hover:text-slate-600'}`}>Sales History ({customerSales.length})</button>
         <button onClick={() => setActiveTab('SERVICES')} className={`flex-1 py-4 rounded-[1.6rem] text-[11px] font-black uppercase tracking-widest transition-all ${activeTab === 'SERVICES' ? 'bg-slate-900 text-white shadow-xl' : 'text-slate-400 hover:text-slate-600'}`}>Service Hub ({customerServices.length})</button>
      </div>

      {/* Transaction Registry Section */}
      <div className="space-y-6">
        {activeTab === 'SALES' ? (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-center px-4 gap-4">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">Sales Ledger</h3>
              <div className="flex bg-white p-1 rounded-2xl shadow-sm border border-slate-100">
                <button onClick={() => toggleSort('date')} className={`px-5 py-2.5 rounded-xl text-[9px] font-black uppercase transition-all tracking-widest ${sortBy === 'date' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-400 hover:text-slate-600'}`}>Recent {sortBy === 'date' && (sortOrder === 'desc' ? '↓' : '↑')}</button>
                <button onClick={() => toggleSort('total')} className={`px-5 py-2.5 rounded-xl text-[9px] font-black uppercase transition-all tracking-widest ${sortBy === 'total' ? 'bg-slate-900 text-white shadow-md' : 'text-slate-400 hover:text-slate-600'}`}>Amount {sortBy === 'total' && (sortOrder === 'desc' ? '↓' : '↑')}</button>
              </div>
            </div>
            {customerSales.map(sale => (
              <div key={sale.id} onClick={() => onViewInvoice(sale)} className="group bg-white p-7 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl hover:border-amber-200 transition-all cursor-pointer relative overflow-hidden active-tap flex flex-col md:flex-row md:items-center gap-8">
                <div className="flex items-center space-x-6 flex-1">
                  <div className="w-16 h-16 bg-slate-50 rounded-[1.8rem] flex items-center justify-center text-slate-300 group-hover:bg-slate-900 group-hover:text-amber-500 transition-all shadow-inner"><i className="fas fa-file-invoice-dollar text-2xl"></i></div>
                  <div className="space-y-1.5">
                    <div className="flex items-center space-x-3">
                      <p className="font-black text-slate-900 text-lg uppercase tracking-tight">{sale.invoiceNumber}</p>
                      {sale.isExchange && <span className="px-2.5 py-1 bg-amber-100 text-amber-700 rounded-lg text-[8px] font-black uppercase tracking-widest border border-amber-200">Exchange</span>}
                    </div>
                    <div className="flex items-center space-x-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      <span>{sale.date}</span>
                      <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                      <span className="text-indigo-600 font-black">{sale.paymentMethod}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between md:justify-end gap-10 pt-4 md:pt-0 border-t md:border-t-0 border-slate-50">
                  <div className="text-right">
                     <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.2em] mb-1">Invoice Total</p>
                     <p className="text-3xl font-black text-slate-900 tracking-tighter leading-none">{formatCurrency(sale.grandTotal)}</p>
                  </div>
                  <div className="flex space-x-3">
                    {isEligibleForExchange(sale.date) && !sale.isExchange && (
                      <button onClick={(e) => { e.stopPropagation(); onExchangeSale(sale); }} className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center hover:bg-amber-500 hover:text-white transition-all shadow-sm active-tap"><i className="fas fa-sync-alt text-lg"></i></button>
                    )}
                    <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center group-hover:bg-amber-600 transition-all shadow-lg"><i className="fas fa-chevron-right text-sm"></i></div>
                  </div>
                </div>
              </div>
            ))}
            {customerSales.length === 0 && <HistoryPlaceholder icon="fa-receipt" text="No transaction records found" />}
          </div>
        ) : (
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] px-4">Service Registry</h3>
            {customerServices.map(svc => (
              <div key={svc.id} className="bg-white p-7 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center gap-8 group">
                <div className="flex items-center space-x-6 flex-1">
                  <div className="w-16 h-16 bg-slate-50 rounded-[1.8rem] flex items-center justify-center text-slate-300 group-hover:bg-slate-900 group-hover:text-amber-500 transition-all shadow-inner"><i className="fas fa-wrench text-2xl"></i></div>
                  <div className="space-y-1.5">
                    <div className="flex items-center space-x-3">
                      <p className="font-black text-slate-900 text-lg uppercase tracking-tight">{svc.serviceNumber}</p>
                      <span className={`px-2.5 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest border ${svc.status === 'Delivered' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' : 'bg-amber-100 text-amber-700 border-amber-200'}`}>{svc.status}</span>
                    </div>
                    <p className="text-sm font-black text-slate-700 uppercase leading-none">{svc.brand} {svc.model}</p>
                    <p className="text-xs font-bold text-slate-400 italic">"{svc.issue}"</p>
                  </div>
                </div>
                <div className="flex items-center justify-between md:justify-end gap-10 pt-4 md:pt-0 border-t md:border-t-0 border-slate-50">
                  <div className="text-right">
                     <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.2em] mb-1">Service Fee</p>
                     <p className="text-3xl font-black text-emerald-600 tracking-tighter leading-none">৳{svc.amountReceived.toLocaleString()}</p>
                  </div>
                  <div className="w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-slate-900 group-hover:text-amber-500 transition-all shadow-inner"><i className="fas fa-print text-sm"></i></div>
                </div>
              </div>
            ))}
            {customerServices.length === 0 && <HistoryPlaceholder icon="fa-screwdriver-wrench" text="No service history found" />}
          </div>
        )}
      </div>
    </div>
  );
};

const HistoryPlaceholder = ({ icon, text }: any) => (
  <div className="py-32 text-center bg-white rounded-[3rem] border-2 border-dashed border-slate-100">
    <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 opacity-30">
      <i className={`fas ${icon} text-3xl`}></i>
    </div>
    <p className="text-[10px] font-black uppercase text-slate-300 tracking-[0.3em] italic">{text}</p>
  </div>
);

export default CustomerDetails;
