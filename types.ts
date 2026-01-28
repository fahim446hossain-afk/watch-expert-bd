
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

export interface ServiceRecord {
  id: string;
  serviceNumber: string;
  date: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  brand: string;
  model: string;
  issue: string;
  amountReceived: number;
  paymentMethod: PaymentMethod;
  status: 'Pending' | 'Ready' | 'Delivered';
}

export interface StockLog {
  id: string;
  productId: string;
  qty: number;
  type: 'Initial' | 'Restock' | 'Adjustment' | 'Transfer';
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
  serviceHistory: string[];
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
  | 'Rocket'
  | 'Upay'
  | 'Bank Transfer'
  | 'Due';

export interface Sale {
  id: string;
  invoiceNumber: string;
  date: string;
  time?: string;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  customerAddress?: string;
  salespersonName?: string;
  salespersonRole?: string;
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
  isSynced?: boolean;
}

export interface Shop {
  id: string;
  name: string;
  location: string;
  contact: string;
  tagline: string;
  manager: string;
  fullAddress: string;
}

export interface Transfer {
  id: string;
  transferNumber: string;
  date: string;
  sourceShopId: string;
  destinationShopId: string;
  destinationShopName: string;
  destinationManager: string;
  destinationPhone: string;
  destinationAddress: string;
  items: {
    product: Product;
    qty: number;
    costAtTransfer: number;
    mrpAtTransfer: number;
  }[];
  status: 'Pending' | 'In Transit' | 'Completed';
  authorizedBy: string;
}

export interface AiSettings {
  systemInstruction: string;
}

export type UserRole = 'STAFF' | 'MANAGER' | 'OWNER';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  assignedShopId?: string;
}

export interface AuthUser {
  username: string;
  role: UserRole;
  name: string;
}

export type AppView = 'dashboard' | 'inventory' | 'sales' | 'customers' | 'expenses' | 'reports' | 'customer_details' | 'settings' | 'exchange_wizard' | 'warranty_registry' | 'transfers' | 'services';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiResponse {
  message: string;
  action: 'NAVIGATE' | 'ADD_TO_CART' | 'SEARCH_INVENTORY' | 'CHECK_PROFITS' | 'NONE';
  data?: any;
}

export interface SyncItem {
  id: string;
  type: 'SALE' | 'PRODUCT' | 'EXPENSE' | 'CUSTOMER' | 'TRANSFER' | 'SERVICE';
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  payload: any;
  timestamp: number;
}
