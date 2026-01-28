import React, { useMemo, useState, useEffect } from 'react';
import { Product, Sale, Expense, AppView } from '../types';
import { LogoIcon } from './LogoIcon';
import { getSystemDate, formatCurrency } from '../utils/formatters';

interface DashboardProps {
  products: Product[];
  sales: Sale[];
  expenses: Expense[];
  onNavigate: (view: AppView) => void;
  customLogo?: string;
  shopName: string;
  shopTagline: string;
}

const Dashboard: React.FC<DashboardProps> = ({ products, sales, expenses, onNavigate, customLogo, shopName, shopTagline }) => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const today = getSystemDate();
  
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const todaySales = useMemo(() => (sales || []).filter(s => s.date === today), [sales, today]);
  const todayExpenses = useMemo(() => (expenses || []).filter(e => e.date === today), [expenses, today]);
  
  const totalRevenue = useMemo(() => todaySales.reduce((acc, s) => acc + (s.grandTotal || 0), 0), [todaySales]);
  const flattenedTodayItems = useMemo(() => todaySales.flatMap(sale => sale.items || []), [todaySales]);
  
  const todaySoldWatchCostValue = useMemo(() => 
    flattenedTodayItems.reduce((sum, item) => sum + ((item.product?.cost || 0) * (item.qty || 0)), 0), 
    [flattenedTodayItems]
  );
  
  const totalExpense = useMemo(() => todayExpenses.reduce((acc, e) => acc + (e.amount || 0), 0), [todayExpenses]);
  const calculatedTodayProfit = totalRevenue - todaySoldWatchCostValue - totalExpense;
  const totalWatchCost = useMemo(() => (products || []).reduce((sum, p) => sum + ((p.cost || 0) * (p.stock || 0)), 0), [products]);

  const unsyncedCount = useMemo(() => sales.filter(s => !s.isSynced).length, [sales]);

  return (
    <div className="space-y-6 lg:space-y-10 animate-fade-in pb-20">
      {/* Brand Identity Panel */}
      <div className="relative p-8 lg:p-14 rounded-[2.5rem] lg:rounded-[4rem] bg-slate-900 text-white shadow-2xl overflow-hidden border border-white/5 shrink-0">
        <div className="absolute top-0 left-0 w-96 h-96 bg-amber-500/10 rounded-full -ml-20 -mt-20 blur-[100px]"></div>
        
        <div className="relative flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
            <div className="w-16 h-16 lg:w-20 lg:h-20 bg-white/5 backdrop-blur-3xl rounded-[1.5rem] lg:rounded-[1.8rem] flex items-center justify-center border border-white/10 shadow-inner group transition-all hover:bg-white/10">
              <LogoIcon className="w-8 h-8 lg:w-12 lg:h-12 text-amber-500 transition-transform duration-500 group-hover:scale-110" customLogo={customLogo} />
            </div>
            <div className="space-y-2">
               <h1 className="text-2xl lg:text-5xl font-black tracking-tight lg:tracking-tighter uppercase font-heading leading-tight">
                {shopName}
              </h1>
              <p className="text-[10px] lg:text-xs font-black text-slate-400 tracking-[0.3em] uppercase opacity-80 leading-tight">
                {shopTagline}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center md:items-end space-y-4">
             {unsyncedCount > 0 && (
                <div className="flex items-center space-x-2 px-4 py-2 bg-amber-500/10 rounded-full border border-amber-500/20">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                  <p className="text-[9px] font-black uppercase text-amber-500 tracking-widest">{unsyncedCount} Records Pending Sync</p>
                </div>
              )}
              <div className="px-6 py-3 bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 text-center">
                 <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest mb-1">Global Registry Status</p>
                 <p className="text-xs font-bold text-white uppercase tracking-tighter">Authenticated Hub v4.2</p>
              </div>
          </div>
        </div>
      </div>

      {/* Financial Grid - Intelligent Responsive Layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 lg:gap-6 px-1">
        <MetricCard title="Today Sales" value={formatCurrency(totalRevenue)} icon="fa-cart-shopping" color="bg-indigo-600" onTap={() => onNavigate('sales')} />
        <MetricCard title="Sold Cost" value={formatCurrency(todaySoldWatchCostValue)} icon="fa-tags" color="bg-amber-600" onTap={() => onNavigate('reports')} />
        <MetricCard title="Expenses" value={formatCurrency(totalExpense)} icon="fa-wallet" color="bg-rose-600" onTap={() => onNavigate('expenses')} />
        <MetricCard title="Op Profit" value={formatCurrency(calculatedTodayProfit)} icon="fa-chart-line" color="bg-emerald-700" onTap={() => onNavigate('reports')} />
        <MetricCard title="Valuation" value={formatCurrency(totalWatchCost)} icon="fa-vault" color="bg-slate-800" onTap={() => onNavigate('inventory')} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 px-1">
        <div className="lg:col-span-4 space-y-4 lg:space-y-6">
          <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.4em] px-2">Operational Hub</h3>
          <div className="grid grid-cols-2 gap-4">
            <QuickButton title="Sales HUB" icon="fa-plus-circle" color="text-indigo-500" bg="bg-indigo-50" onClick={() => onNavigate('sales')} />
            <QuickButton title="Vault" icon="fa-box-open" color="text-amber-500" bg="bg-amber-50" onClick={() => onNavigate('inventory')} />
            <QuickButton title="Warranty" icon="fa-shield-halved" color="text-emerald-500" bg="bg-emerald-50" onClick={() => onNavigate('warranty_registry')} />
            <QuickButton title="Config" icon="fa-sliders-h" color="text-slate-500" bg="bg-slate-50" onClick={() => onNavigate('settings')} />
          </div>
          
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col items-center justify-center space-y-4 text-center">
             <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center text-amber-500">
               <i className="fas fa-clock-rotate-left"></i>
             </div>
             <div>
               <p className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Active Session</p>
               <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1">Updates real-time</p>
             </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4 lg:space-y-6 flex flex-col">
          <div className="flex items-center justify-between px-2 shrink-0">
            <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.4em]">Transaction Feed</h3>
            <button onClick={() => onNavigate('sales')} className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Archive <i className="fas fa-arrow-right ml-1"></i></button>
          </div>
          <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden flex-1 min-h-[400px]">
            {flattenedTodayItems.length > 0 ? (
              <div className="divide-y divide-slate-50">
                {flattenedTodayItems.slice(0, 8).map((item, index) => (
                  <ActivityRow 
                    key={index} 
                    title={`${item.product?.brand} ${item.product?.model}`} 
                    subtitle={`Registry Quantity: ${item.qty}`} 
                    cost={formatCurrency(item.product?.cost * item.qty)}
                    price={formatCurrency((item.product?.mrp * item.qty) - item.discount)} 
                  />
                ))}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center py-20 opacity-30">
                <i className="fas fa-receipt text-5xl text-slate-100 mb-6"></i>
                <p className="text-[11px] font-black uppercase text-slate-300 tracking-[0.4em] italic">No activity registered today</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const MetricCard = ({ title, value, icon, color, onTap }: any) => {
  const hasCurrency = value.includes('৳');
  const numericValue = hasCurrency ? value.replace('৳', '') : value;

  return (
    <div 
      onClick={onTap} 
      className={`${color} p-8 lg:p-10 rounded-[2.5rem] lg:rounded-[3rem] flex flex-col items-start shadow-xl active-tap transition-all hover:scale-[1.02] hover:shadow-2xl cursor-pointer group relative overflow-hidden`}
    >
      <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/5 rounded-full blur-2xl group-hover:bg-white/10 transition-colors"></div>
      
      <div className="w-10 h-10 lg:w-12 lg:h-12 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center mb-8 border border-white/5 shadow-inner">
        <i className={`fas ${icon} text-sm lg:text-base text-white/90`}></i>
      </div>
      
      <p className="text-[9px] lg:text-[10px] font-black text-white/60 uppercase tracking-[0.2em] mb-4 leading-none">{title}</p>
      
      <div className="flex items-baseline">
        {hasCurrency && <span className="text-xl lg:text-3xl font-light text-white/70 mr-1.5 leading-none">৳</span>}
        <p className="text-3xl lg:text-5xl font-black text-white tracking-tighter leading-none">{numericValue}</p>
      </div>
    </div>
  );
};

const QuickButton = ({ title, icon, color, bg, onClick }: any) => (
  <button onClick={onClick} className="bg-white p-6 lg:p-8 rounded-[2rem] lg:rounded-[2.5rem] shadow-sm border border-slate-50 flex flex-col items-center justify-center space-y-4 transition-all active-tap group hover:shadow-md hover:border-slate-100">
    <div className={`w-12 h-12 lg:w-16 lg:h-16 ${bg} rounded-2xl lg:rounded-[1.8rem] flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
      <i className={`fas ${icon} text-lg lg:text-2xl ${color}`}></i>
    </div>
    <span className="text-[9px] font-black text-slate-800 uppercase tracking-widest">{title}</span>
  </button>
);

const ActivityRow = ({ title, subtitle, cost, price }: any) => (
  <div className="flex items-center justify-between p-6 lg:p-8 hover:bg-slate-50 transition-colors cursor-pointer group">
    <div className="flex items-center space-x-4 lg:space-x-6 flex-1 overflow-hidden">
      <div className="w-12 h-12 lg:w-14 lg:h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 group-hover:bg-slate-900 group-hover:text-amber-500 transition-all shadow-inner">
        <i className="fas fa-clock text-sm"></i>
      </div>
      <div className="overflow-hidden">
        <p className="text-sm lg:text-base font-black text-slate-900 leading-tight truncate uppercase tracking-tight mb-1">{title}</p>
        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{subtitle}</p>
      </div>
    </div>
    <div className="ml-4 text-right">
      <p className="text-sm lg:text-lg font-black text-slate-900 tracking-tight">{price}</p>
      <p className="text-[9px] font-black text-amber-600 uppercase tracking-widest">Net: {cost}</p>
    </div>
  </div>
);

export default Dashboard;