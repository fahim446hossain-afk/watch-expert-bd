
import React, { useState } from 'react';
import { Sale, Product, Customer } from '../models/types';

interface SalesProps {
  sales: Sale[];
  products: Product[];
  customers: Customer[];
  onAddSale: (sale: Omit<Sale, 'id' | 'invoiceNumber'>) => void;
  onGenerateInvoice: (sale: Sale) => void;
}

const SalesView: React.FC<SalesProps> = ({ sales, products, customers, onAddSale, onGenerateInvoice }) => {
  return (
    <div className="space-y-6 animate-fade-in">
       <div className="flex justify-between items-center px-1">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase">Registry Ledger</h2>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{sales.length} Transactions</p>
        </div>
        <button className="bg-amber-600 text-white px-6 py-3 rounded-2xl text-xs font-black active-tap shadow-lg">
          <i className="fas fa-plus mr-3"></i> NEW TRANSACTION
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 px-1">
        {sales.map(sale => (
          <div key={sale.id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md transition-all cursor-pointer active-tap" onClick={() => onGenerateInvoice(sale)}>
            <div className="flex justify-between items-start mb-4">
              <span className="text-[9px] font-black text-amber-500 uppercase tracking-widest">{sale.invoiceNumber}</span>
              <span className="text-[9px] font-bold text-slate-400 uppercase">{sale.date}</span>
            </div>
            <p className="font-black text-slate-900 text-sm uppercase truncate mb-1">{sale.customerName}</p>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-4">{sale.items.length} Timepieces</p>
            <div className="flex justify-between items-center pt-4 border-t border-slate-50">
               <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Grand Total</span>
               <span className="text-base font-black text-slate-900">৳{sale.grandTotal.toLocaleString()}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SalesView;
