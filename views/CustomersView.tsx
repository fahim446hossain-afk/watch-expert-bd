
import React, { useMemo, useState } from 'react';
import { Customer } from '../models/types';

interface CustomersProps {
  customers: Customer[];
  onSelectCustomer: (id: string) => void;
}

const CustomersView: React.FC<CustomersProps> = ({ customers, onSelectCustomer }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return customers.filter(c => c.name.toLowerCase().includes(q) || (c.phone && c.phone.includes(q)));
  }, [customers, searchQuery]);

  return (
    <div className="space-y-6 animate-fade-in px-1">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase">Client Registry</h2>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{customers.length} Verified Accounts</p>
        </div>
      </div>

      <div className="relative">
        <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-slate-300"></i>
        <input 
          type="text" 
          placeholder="Search Clients..." 
          className="w-full pl-12 pr-4 py-4 bg-white border border-slate-100 rounded-[1.5rem] text-sm font-bold focus:border-amber-500 outline-none shadow-sm"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="space-y-3">
        {filtered.map(c => (
          <div key={c.id} className="bg-white p-5 rounded-[1.5rem] border border-slate-100 shadow-sm flex items-center justify-between cursor-pointer active-tap" onClick={() => onSelectCustomer(c.id)}>
             <div className="flex items-center space-x-4">
                <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-300"><i className="fas fa-user"></i></div>
                <div>
                   <p className="font-bold text-slate-900 text-sm uppercase">{c.name}</p>
                   <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{c.phone || 'No Phone'}</p>
                </div>
             </div>
             <i className="fas fa-chevron-right text-slate-200"></i>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CustomersView;
