export enum Category {
  MEN = 'Men',
  WOMEN = 'Women',
  KIDS = 'Kids',
  ACCESSORIES = 'Accessories',
  FOOTWEAR = 'Footwear'
}

export const CategoryLabels: Record<Category, string> = {
  [Category.MEN]: 'Erkaklar',
  [Category.WOMEN]: 'Ayollar',
  [Category.KIDS]: 'Bolalar',
  [Category.ACCESSORIES]: 'Aksessuarlar',
  [Category.FOOTWEAR]: 'Oyoq kiyimlar'
};

export interface Product {
  id: string;
  barcode: string;
  name: string;
  price: number;
  costPrice: number; // Added for margin calculation
  category: Category;
  size: string;
  color: string;
  stock: number;
  // imageUrl removed for performance
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Sale {
  id: string;
  type: 'SALE' | 'RETURN';
  originalSaleId?: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  total: number;
  date: string;
  paymentMethod: 'Cash' | 'Card';
}

export interface ImportBatch {
  id: string;
  date: string;
  productCount: number;
  totalCost: number; // "Arrived"
  totalSelling: number; // "Selling"
  margin: number; // "Marja"
  products: Product[]; // The products in this batch
}

export interface Expense {
  id: string;
  amount: number;
  category: string; // 'Rent', 'Salary', 'Utilities', 'Other', etc.
  description: string;
  date: string;
}

export type ViewState = 'POS' | 'INVENTORY' | 'DASHBOARD' | 'HISTORY' | 'EXPENSES' | 'SETTINGS';

export type UserRole = 'ADMIN' | 'CASHIER';

export interface SalesInsight {
  summary: string;
  trendingCategory: string;
  recommendation: string;
}

export interface StoreSettings {
  storeName: string;
  storeAddress: string;
  receiptFooter: string;
  stickerName: string; // Name to appear on the sticky label
  logoUrl?: string; // Base64 logo string
  qrCodeUrl?: string; // Base64 QR code string for receipt
}