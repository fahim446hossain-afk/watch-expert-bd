
export type ItemCondition = 'New' | 'Good' | 'Used' | 'Damaged';

export interface Product {
  id: string;
  brand: string;
  model: string;
  cost: number;
  mrp: number;
  stock: number;
  warranty: string;
  warrantyType: string;
  barcode: string;
}

export interface StockLog {
  id: string;
  productId: string;
  qty: number;
  type: 'Initial' | 'Restock' | 'Adjustment';
  date: string;
}

export interface Expense {
  id: string;
  date: string;
  purpose: string;
  amount: number;
  paymentMethod: string;
  remark?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  address?: string;
  totalPurchase: number;
  purchaseHistory: string[];
}

export interface SaleItem {
  product: Product;
  qty: number;
  discount: number;
  warranty: string;
  warrantyType: string;
  condition?: ItemCondition;
  isReturn?: boolean;
}

export type PaymentMethod = 
  | 'Cash' 
  | 'Card - VISA' 
  | 'Card - Master' 
  | 'Card - AMEX' 
  | 'Card - City' 
  | 'Bkash' 
  | 'Nagad' 
  | 'Due';

export interface Sale {
  id: string;
  invoiceNumber: string;
  date: string;
  // Added missing fields used in components
  time?: string;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  customerAddress?: string;
  salespersonName?: string;
  items: SaleItem[];
  grandTotal: number;
  totalProfit: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'Paid' | 'Unpaid' | 'Partial';
  parentSaleId?: string;
  parentInvoiceNumber?: string;
  isExchange?: boolean;
  exchangeCredit?: number;
  returnedItems?: SaleItem[];
}

export type AppView = 'dashboard' | 'inventory' | 'sales' | 'customers' | 'expenses' | 'reports' | 'customer_details' | 'settings' | 'exchange_wizard' | 'warranty_registry';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export type AiActionType = 'NAVIGATE' | 'ADD_TO_CART' | 'SEARCH_INVENTORY' | 'CHECK_PROFITS' | 'NONE';

export interface AiResponse {
  message: string;
  action: AiActionType;
  data?: any;
}
