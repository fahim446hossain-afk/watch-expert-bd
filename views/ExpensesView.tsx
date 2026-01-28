
import React, { useState } from 'react';
import { Expense } from '../models/types';
import { getSystemDate } from '../utils/formatters';

interface ExpensesProps {
  expenses: Expense[];
  onAddExpense: (expense: Omit<Expense, 'id'>) => void;
  onDeleteExpense: (id: string) => void;
}

const ExpensesView: React.FC<ExpensesProps> = ({ expenses, onAddExpense, onDeleteExpense }) => {
  const today = getSystemDate();
  const todayExpenses = expenses.filter(e => e.date === today);
  const todayTotal = todayExpenses.reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <div className="animate-fade-in space-y-6 pb-20 px-1">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase">Ledger Costs</h2>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Daily Overheads</p>
        </div>
        <button className="bg-rose-500 text-white px-6 py-3 rounded-2xl text-xs font-black active-tap shadow-lg">
          <i className="fas fa-plus mr-2"></i> RECORD COST
        </button>
      </div>

      <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-2xl">
        <p className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] mb-2 text-center">Today's Operating Total</p>
        <h3 className="text-4xl font-black text-center tracking-tighter text-amber-500">
          <span className="text-2xl mr-1 font-bold">৳</span>{todayTotal.toLocaleString()}
        </h3>
      </div>

      <div className="space-y-4">
        {todayExpenses.map(expense => (
          <div key={expense.id} className="bg-white p-5 rounded-[1.5rem] border border-slate-100 flex items-center justify-between">
            <div>
              <p className="font-bold text-slate-900 text-sm uppercase tracking-tighter">{expense.purpose}</p>
              <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{expense.paymentMethod}</p>
            </div>
            <p className="text-base font-black text-rose-600">৳{expense.amount.toLocaleString()}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ExpensesView;
