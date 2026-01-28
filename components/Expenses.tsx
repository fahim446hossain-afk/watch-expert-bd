import React, { useState } from 'react';
import { Expense, PaymentMethod } from '../types';
import { getSystemDate } from '../utils/formatters';

interface ExpensesProps {
  expenses: Expense[];
  onAddExpense: (expense: Omit<Expense, 'id'>) => void;
  onDeleteExpense: (id: string) => void;
}

const Expenses: React.FC<ExpensesProps> = ({ expenses, onAddExpense, onDeleteExpense }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ 
    purpose: '', 
    amount: 0, 
    paymentMethod: 'Cash',
    remark: '',
    date: getSystemDate() 
  });

  const today = getSystemDate();
  const todayExpenses = expenses.filter(e => e.date === today);
  const todayTotal = todayExpenses.reduce((acc, curr) => acc + curr.amount, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.amount <= 0 || !formData.purpose.trim()) return;
    onAddExpense(formData);
    setIsModalOpen(false);
    setFormData({ 
      purpose: '', 
      amount: 0, 
      paymentMethod: 'Cash',
      remark: '',
      date: getSystemDate() 
    });
  };

  const paymentOptions: PaymentMethod[] = [
    'Cash', 'Bkash', 'Nagad', 'Rocket', 'Upay', 
    'Card - VISA', 'Card - Master', 'Card - AMEX', 
    'Bank Transfer', 'Due'
  ];

  return (
    <div className="animate-fade-in space-y-8 pb-24 px-1">
      <div className="flex justify-between items-center px-2">
        <div>
          <h2 className="text-3xl font-black text-slate-900 tracking-tight uppercase font-heading leading-none">Operating Costs</h2>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.4em] mt-3">Registry Debit Ledger</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-slate-900 text-white px-8 py-5 rounded-[2rem] text-[10px] font-black uppercase active-tap shadow-2xl flex items-center transition-all">
          <i className="fas fa-plus mr-3 text-amber-500"></i> New Debit
        </button>
      </div>

      <div className="relative overflow-hidden bg-slate-900 rounded-[3rem] p-12 text-white shadow-2xl border border-white/5">
        <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/10 rounded-full -mr-32 -mt-32 blur-[80px] pointer-events-none"></div>
        <div className="relative z-10 text-center space-y-4">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.5em] leading-none">Settled Today</p>
          <h3 className="text-6xl font-black tracking-tighter text-white leading-none">৳{todayTotal.toLocaleString()}</h3>
          <p className="text-[9px] font-bold text-amber-500 uppercase tracking-widest">{todayExpenses.length} Registry Entries</p>
        </div>
      </div>

      <div className="space-y-4 px-1">
        {todayExpenses.map(expense => (
          <div key={expense.id} className="bg-white p-7 rounded-[2.5rem] border border-slate-100 shadow-sm flex items-center justify-between group active-tap hover:shadow-xl transition-all border-l-8 border-l-rose-500">
            <div className="flex-1 overflow-hidden">
              <p className="font-black text-slate-900 text-base truncate uppercase tracking-tight mb-2 leading-none group-hover:text-rose-600 transition-colors">{expense.purpose}</p>
              <div className="flex items-center space-x-3">
                <span className="px-3 py-1 bg-slate-50 text-slate-400 rounded-lg text-[8px] font-black uppercase border border-slate-100 tracking-widest">{expense.paymentMethod}</span>
                <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                <span className="text-[9px] font-bold text-slate-300 uppercase">{expense.date}</span>
              </div>
            </div>
            <div className="flex items-center space-x-6 ml-6">
              <p className="text-2xl font-black text-slate-900 tracking-tighter">৳{expense.amount.toLocaleString()}</p>
              <button onClick={() => onDeleteExpense(expense.id)} className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-300 hover:text-rose-500 hover:bg-rose-50 flex items-center justify-center transition-all shadow-inner"><i className="fas fa-trash-alt text-xs"></i></button>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[1000] flex items-end md:items-center justify-center p-0 md:p-6 overflow-hidden">
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md animate-fade-in" onClick={() => setIsModalOpen(false)}></div>
          
          <div className="bg-white rounded-t-[4rem] md:rounded-[4rem] w-full max-w-xl z-[1010] shadow-2xl relative animate-slide-up max-h-[96vh] flex flex-col overflow-hidden">
            <div className="p-10 md:p-14 pb-4 flex justify-between items-start shrink-0">
              <div>
                <h3 className="text-3xl font-black text-slate-900 uppercase leading-none tracking-tighter">New Debit Entry</h3>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-3">Registry Protocol v4.0</p>
              </div>
              <button 
                type="button"
                onClick={() => setIsModalOpen(false)} 
                className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 hover:text-rose-500 transition-all active-tap"
              >
                <i className="fas fa-times text-xl"></i>
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
              <div className="p-10 md:p-14 pt-4 perfect-scroll scrollbar-premium flex-1 space-y-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">Purpose / Description</label>
                  <input required className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] text-sm font-black uppercase outline-none focus:bg-white focus:border-amber-500 transition-all" placeholder="E.G. RENT SETTLEMENT..." value={formData.purpose} onChange={e => setFormData({...formData, purpose: e.target.value.toUpperCase()})} />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">Valuation (৳)</label>
                    <input required type="number" className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] text-lg font-black text-rose-600 outline-none focus:bg-white focus:border-rose-500 transition-all" value={formData.amount || ''} onChange={e => setFormData({...formData, amount: Number(e.target.value)})} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">Channel</label>
                    <div className="relative">
                      <select className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] text-xs font-black uppercase outline-none focus:bg-white focus:border-amber-500 transition-all appearance-none cursor-pointer" value={formData.paymentMethod} onChange={e => setFormData({...formData, paymentMethod: e.target.value})}>
                        {paymentOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                      <i className="fas fa-chevron-down absolute right-6 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none text-[10px]"></i>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">Internal Memo (Optional)</label>
                  <textarea rows={3} className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-[2.5rem] text-sm font-bold outline-none resize-none focus:bg-white focus:border-amber-500 transition-all" placeholder="ADDITIONAL NOTES..." value={formData.remark} onChange={e => setFormData({...formData, remark: e.target.value})} />
                </div>
              </div>

              <div className="p-10 md:p-14 pt-4 border-t border-slate-50 bg-white shrink-0">
                <div className="flex gap-4">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-6 text-slate-400 font-black uppercase text-[10px] tracking-widest active-tap">Abort</button>
                  <button type="submit" className="flex-[2] py-6 bg-slate-900 text-white rounded-[2rem] font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl active-tap hover:bg-slate-800 transition-all flex items-center justify-center">
                    <i className="fas fa-check-circle mr-3 text-amber-500"></i> Save Entry
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Expenses;