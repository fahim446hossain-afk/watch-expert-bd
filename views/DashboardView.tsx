import React, { useMemo } from 'react';
import { Product, Sale, Expense, AppView } from '../models/types';
import { LogoIcon } from '../components/LogoIcon';
import { formatCurrency, getSystemDate } from '../utils/formatters';

interface DashboardProps {
  products: Product[];
  sales: Sale[];
  expenses: Expense[];
  onNavigate: (view: AppView) => void;
  customLogo?: string;
}

const DashboardView: React.FC<DashboardProps> = ({ products, sales, expenses, onNavigate, customLogo }) => {
  const today = getSystemDate();
  const todaySales = useMemo(() => sales.filter(s => s.date === today), [sales, today]);
  const todayExpenses = useMemo(() => expenses.filter(e => e.date === today), [expenses, today]);
  
  const totalRevenue = todaySales.reduce((acc, s) => acc + s.grandTotal, 0);
  const totalExpense = todayExpenses.reduce((acc, e) => acc + e.amount, 0);
  const soldCost = todaySales.reduce((sum, sale) => sum + sale.items.reduce((acc, i) => acc + (i.product.cost * i.qty), 0), 0);
  const inventoryValue = products.reduce((sum, p) => sum + (p.cost * p.stock), 0);

  const lowStockCount = products.filter(p => p.stock <= 3).length;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Premium Welcome Header */}
      <div className="relative overflow-hidden p-8 rounded-[2.5rem] bg-slate-900 text-white shadow-2xl border border-white/5">
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl"></div>
        <div className="absolute -left-20 -bottom-20 w-48 h-48 bg-indigo-500/10 rounded-full blur-2xl"></div>
        
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center space-x-5">
            <div className="w-16 h-16 bg-white/5 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/10 shadow-inner">
              <LogoIcon className="w-10 h-10 text-amber-500" customLogo={customLogo} />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tight font-heading uppercase leading-none mb-2">Watch Expert</h1>
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <p className="text-xs font-bold text-white/50 tracking-widest uppercase">System Online • {today}</p>
              </div>
            </div>
          </div>
          
          <div className="hidden lg:flex items-center space-x-4">
             <div className="px-5 py-3 bg-white/5 backdrop-blur-md rounded-2xl border border-white/10">
                <p className="text-[10px] font-black uppercase text-amber-500 tracking-widest mb-1">Stock Status</p>
                <p className="text-xs font-bold">
                  {lowStockCount > 0 ? `${lowStockCount} items critical` : "Optimal Inventory"}
                </p>
             </div>
          </div>
        </div>
      </div>

      {/* Metric Grid - Horizontal Scroll on Mobile */}
      <div className="flex overflow-x-auto pb-4 -mx-1 px-1 scrollbar-hide snap-x">
        <MetricCard title="Today Sales" value={formatCurrency(totalRevenue)} icon="fa-shopping-cart" color="bg-indigo-600" onTap={() => onNavigate('sales')} />
        <MetricCard title="Est. Profit" value={formatCurrency(totalRevenue - soldCost - totalExpense)} icon="fa-arrow-trend-up" color="bg-emerald-600" onTap={() => onNavigate('reports')} />
        <MetricCard title="Vault Value" value={formatCurrency(inventoryValue)} icon="fa-vault" color="bg-amber-600" onTap={() => onNavigate('inventory')} />
        <MetricCard title="Total Cost" value={formatCurrency(totalExpense)} icon="fa-money-off" color="bg-rose-500" onTap={() => onNavigate('expenses')} />
      </div>

      {/* AI Intelligence Card */}
      <div 
        className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center justify-between group cursor-pointer active-tap transition-all hover:shadow-xl" 
        onClick={() => onNavigate('reports')}
      >
        <div className="flex items-center space-x-5">
           <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-100">
             <i className="fas fa-sparkles text-xl"></i>
           </div>
           <div>
             <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">AI Business Insights</h4>
             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Generate performance forecasts</p>
           </div>
        </div>
        <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-amber-50 group-hover:text-amber-500 transition-colors">
          <i className="fas fa-arrow-right text-xs"></i>
        </div>
      </div>

      {/* Secondary Quick Access */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <QuickAction title="Sales Ledger" icon="fa-receipt" color="text-indigo-500" onClick={() => onNavigate('sales')} />
        <QuickAction title="Client List" icon="fa-users" color="text-emerald-500" onClick={() => onNavigate('customers')} />
        <QuickAction title="Overheads" icon="fa-wallet" color="text-rose-500" onClick={() => onNavigate('expenses')} />
        <QuickAction title="Vault Settings" icon="fa-cog" color="text-slate-500" onClick={() => onNavigate('settings')} />
      </div>
    </div>
  );
};

const MetricCard = ({ title, value, icon, color, onTap }: any) => (
  <div onClick={onTap} className={`${color} min-w-[200px] p-7 rounded-[2.5rem] flex flex-col items-start mr-4 shadow-xl active-tap shrink-0 cursor-pointer group snap-start`}>
    <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
      <i className={`fas ${icon} text-xl text-white`}></i>
    </div>
    <p className="text-[10px] font-black text-white/50 uppercase tracking-[0.2em] mb-1">{title}</p>
    <p className="text-2xl font-black text-white tracking-tight leading-none">{value}</p>
  </div>
);

const QuickAction = ({ title, icon, color, onClick }: any) => (
  <button onClick={onClick} className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col items-center justify-center space-y-3 active-tap hover:shadow-md transition-all group">
    <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center group-hover:bg-white transition-all">
      <i className={`fas ${icon} text-xl ${color}`}></i>
    </div>
    <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest">{title}</span>
  </button>
);

export default DashboardView;