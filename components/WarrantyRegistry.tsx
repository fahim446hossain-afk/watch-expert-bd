
import React, { useState, useMemo } from 'react';
import { Sale } from '../types';

interface WarrantyRegistryProps {
  sales: Sale[];
  onViewInvoice: (sale: Sale) => void;
}

type WarrantyStatus = 'All' | 'Active' | 'Expiring Soon' | 'Expired';

const WarrantyRegistry: React.FC<WarrantyRegistryProps> = ({ sales, onViewInvoice }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<WarrantyStatus>('All');

  const getExpiryDetails = (saleDate: string, warrantyPeriod: string) => {
    try {
      if (!saleDate || !warrantyPeriod || warrantyPeriod.toLowerCase().includes('no warranty')) {
        return { status: 'Expired' as WarrantyStatus, date: 'N/A' };
      }

      const dateParts = saleDate.split(/[/.-]/);
      if (dateParts.length !== 3) return { status: 'Expired' as WarrantyStatus, date: 'N/A' };
      
      // Standardize as MM/DD/YYYY if coming from formatters, but let's be safe
      let purchaseDate;
      if (dateParts[0].length === 4) { // YYYY-MM-DD
         purchaseDate = new Date(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2]));
      } else if (parseInt(dateParts[0]) > 12) { // DD/MM/YYYY
         purchaseDate = new Date(parseInt(dateParts[2]), parseInt(dateParts[1]) - 1, parseInt(dateParts[0]));
      } else { // MM/DD/YYYY
         purchaseDate = new Date(parseInt(dateParts[2]), parseInt(dateParts[0]) - 1, parseInt(dateParts[1]));
      }
      
      if (isNaN(purchaseDate.getTime())) return { status: 'Expired' as WarrantyStatus, date: 'N/A' };

      const yearsMatch = warrantyPeriod.match(/(\d+)\s*year/i);
      const monthsMatch = warrantyPeriod.match(/(\d+)\s*month/i);
      
      const years = yearsMatch ? parseInt(yearsMatch[1]) : 0;
      const months = monthsMatch ? parseInt(monthsMatch[1]) : 0;
      
      const expiryDate = new Date(purchaseDate);
      if (years > 0) expiryDate.setFullYear(expiryDate.getFullYear() + years);
      if (months > 0) expiryDate.setMonth(expiryDate.getMonth() + months);
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      let status: WarrantyStatus = 'Active';
      if (expiryDate < today) {
        status = 'Expired';
      } else {
        const diffTime = expiryDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays <= 30) status = 'Expiring Soon';
      }

      return {
        status,
        date: expiryDate.toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'short', 
          day: 'numeric' 
        })
      };
    } catch (e) {
      console.error("Warranty calc error", e);
      return { status: 'Expired' as WarrantyStatus, date: 'N/A' };
    }
  };

  const warrantyRecords = useMemo(() => {
    return (sales || []).flatMap(sale => 
      (sale.items || []).map(item => {
        const details = getExpiryDetails(sale.date || '', item.warranty || '');
        return {
          ...item,
          invoiceNumber: sale.invoiceNumber || '',
          customerName: sale.customerName || 'Walk-in',
          customerPhone: sale.customerPhone || '',
          saleDate: sale.date || '',
          parentSale: sale,
          status: details.status,
          expiryDate: details.date
        };
      })
    );
  }, [sales]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    
    return warrantyRecords.filter(r => {
      const matchesSearch = !q || (
        r.invoiceNumber.toLowerCase().includes(q) || 
        r.product.brand.toLowerCase().includes(q) || 
        r.product.model.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.customerPhone.toLowerCase().includes(q)
      );
      
      const matchesFilter = activeFilter === 'All' || r.status === activeFilter;
      
      return matchesSearch && matchesFilter;
    });
  }, [warrantyRecords, searchQuery, activeFilter]);

  return (
    <div className="space-y-6 animate-fade-in no-print pb-20 px-1">
      <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden border border-white/5">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/10 rounded-full -mr-32 -mt-32 blur-3xl"></div>
        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div>
            <h2 className="text-3xl font-black tracking-tight uppercase leading-none mb-2">Warranty Registry</h2>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Certified Protection Audit Registry</p>
          </div>
          <div className="w-full lg:w-auto relative group">
            <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-slate-500"></i>
            <input 
              type="text" 
              placeholder="Search Invoice, Phone, Brand, or Client..." 
              className="w-full lg:w-96 pl-12 pr-4 py-4 bg-white/5 border border-white/10 rounded-2xl text-sm font-bold focus:bg-white/10 outline-none transition-all placeholder:text-slate-600 text-white"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="flex bg-white p-1.5 rounded-2xl border border-slate-100 shadow-sm overflow-x-auto scrollbar-hide">
        {(['All', 'Active', 'Expiring Soon', 'Expired'] as WarrantyStatus[]).map(status => (
          <button
            key={status}
            onClick={() => setActiveFilter(status)}
            className={`flex-1 py-3 px-6 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${
              activeFilter === status 
                ? 'bg-slate-900 text-white shadow-lg' 
                : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRecords.length > 0 ? (
          filteredRecords.map((record, idx) => (
            <div 
              key={`${record.invoiceNumber}-${idx}`} 
              className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all cursor-pointer group active-tap flex flex-col" 
              onClick={() => onViewInvoice(record.parentSale)}
            >
              <div className="flex justify-between items-start mb-6">
                <div className={`px-3 py-1 rounded-lg text-[8px] font-black uppercase tracking-widest border-2 ${
                  record.status === 'Active' ? 'bg-emerald-50 border-emerald-500 text-emerald-600' : 
                  record.status === 'Expiring Soon' ? 'bg-amber-50 border-amber-500 text-amber-600' : 
                  'bg-rose-50 border-rose-500 text-rose-600'
                }`}>
                  {record.status}
                </div>
                <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{record.invoiceNumber}</span>
              </div>
              
              <div className="mb-6 flex-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{record.product.brand}</p>
                <h4 className="text-xl font-black text-slate-900 uppercase tracking-tighter leading-none mb-3 group-hover:text-amber-600 transition-colors">{record.product.model}</h4>
                <div className="flex flex-col space-y-1">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 rounded-lg bg-slate-50 flex items-center justify-center text-slate-300">
                      <i className="fas fa-user text-[8px]"></i>
                    </div>
                    <p className="text-xs font-bold text-slate-600 uppercase tracking-tighter">{record.customerName}</p>
                  </div>
                  {record.customerPhone && (
                    <div className="flex items-center space-x-2">
                      <div className="w-6 h-6 rounded-lg bg-slate-50 flex items-center justify-center text-slate-300">
                        <i className="fas fa-phone text-[8px]"></i>
                      </div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{record.customerPhone}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-6 border-t border-slate-50 space-y-3">
                <div className="flex justify-between items-center bg-slate-50/50 p-3 rounded-xl">
                  <div>
                    <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-1">Purchased</p>
                    <p className="text-[10px] font-bold text-slate-700 uppercase tracking-tight">{record.saleDate}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[8px] font-black text-rose-400 uppercase tracking-widest mb-1">Expires On</p>
                    <p className="text-[10px] font-black text-rose-600 uppercase tracking-tight">{record.expiryDate}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4 px-1">
                  <div>
                    <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-1">Coverage</p>
                    <p className="text-[9px] font-bold text-slate-700 uppercase tracking-tight truncate">{record.warrantyType}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-1">Term</p>
                    <p className="text-[10px] font-black text-indigo-600 uppercase tracking-tight">{record.warranty}</p>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full py-32 text-center bg-white rounded-[2.5rem] border-2 border-dashed border-slate-100">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 opacity-30">
              <i className="fas fa-shield-slash text-3xl"></i>
            </div>
            <p className="text-[10px] font-black uppercase tracking-widest italic text-slate-400">No matching protection records</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default WarrantyRegistry;
