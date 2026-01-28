
import React, { useState, useMemo } from 'react';
import { Sale, Expense, Product, StockLog, Customer } from '../models/types';
import { LogoIcon } from '../components/LogoIcon';
import { getSystemDate, formatCurrency } from '../utils/formatters';

interface ReportsProps {
  sales: Sale[];
  expenses: Expense[];
  products: Product[];
  stockLogs: StockLog[];
  customers: Customer[];
  onGenerateInvoice: (sale: Sale) => void;
  customLogo?: string;
  shopName: string;
}

const ReportsView: React.FC<ReportsProps> = ({ sales, expenses, products, stockLogs, customers, onGenerateInvoice, customLogo, shopName }) => {
  return (
    <div className="space-y-6 animate-fade-in no-print">
      <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-5"><LogoIcon className="w-48 h-48" customLogo={customLogo} /></div>
        <h3 className="text-xl font-black text-slate-900 tracking-tight uppercase">Analysis Engine</h3>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Life-cycle Registry Hub</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <ReportCard label="Revenue" value={formatCurrency(sales.reduce((a, b) => a + b.grandTotal, 0))} />
        <ReportCard label="Net Profit" value={formatCurrency(sales.reduce((a, b) => a + b.totalProfit, 0))} color="text-emerald-600" />
        <ReportCard label="Operations" value={formatCurrency(expenses.reduce((a, b) => a + b.amount, 0))} color="text-rose-500" />
        <ReportCard label="Asset Val" value={formatCurrency(products.reduce((a, b) => a + (b.cost * b.stock), 0))} color="text-blue-600" />
      </div>
    </div>
  );
};

const ReportCard = ({ label, value, color = "text-slate-900" }: any) => (
  <div className="bg-white p-5 rounded-[1.5rem] border border-slate-100 shadow-sm">
    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
    <p className={`text-base font-black tracking-tighter ${color}`}>{value}</p>
  </div>
);

export default ReportsView;
