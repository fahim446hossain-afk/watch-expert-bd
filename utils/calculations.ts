
import { SaleItem, Sale } from '../models/types';

export const calculateSaleTotals = (items: SaleItem[]) => {
  const grandTotal = items.reduce((acc, i) => acc + (i.product.mrp * i.qty - i.discount), 0);
  const totalProfit = items.reduce((acc, i) => acc + ((i.product.mrp - i.product.cost) * i.qty - i.discount), 0);
  return { grandTotal, totalProfit };
};

export const calculateExchangeDiff = (newTotal: number, creditAmount: number) => {
  return newTotal - creditAmount;
};
