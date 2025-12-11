import React, { useState, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import POS from './components/POS';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import Settings from './components/Settings';
import Login from './components/Login';
import History from './components/History';
import Expenses from './components/Expenses';
import { Product, ViewState, Sale, CartItem, Category, ImportBatch, StoreSettings, Expense, UserRole } from './types';
import { Download, FileSpreadsheet, Loader2 } from 'lucide-react';
import { dbService } from './utils/db';

// Mock Data (Initial Fallback) with Barcodes and Cost in UZS
const INITIAL_PRODUCTS: Product[] = [
  { id: '1', barcode: '9780201379621', name: 'Jinsi Kurtka (Vintage)', price: 1125000, costPrice: 560000, category: Category.MEN, size: 'L', color: 'Ko\'k', stock: 12 },
  { id: '2', barcode: '9780201379622', name: 'Gullik Yozgi Ko\'ylak', price: 745000, costPrice: 310000, category: Category.WOMEN, size: 'M', color: 'Qizil', stock: 24 },
  { id: '3', barcode: '9780201379623', name: 'Oq Futbolka Basic', price: 310000, costPrice: 100000, category: Category.MEN, size: 'XL', color: 'Oq', stock: 50 },
  { id: '4', barcode: '9780201379624', name: 'Bolalar Xudisi', price: 425000, costPrice: 155000, category: Category.KIDS, size: '10Y', color: 'Sariq', stock: 12 },
  { id: '5', barcode: '9780201379625', name: 'Charm Sumka', price: 1500000, costPrice: 750000, category: Category.ACCESSORIES, size: 'One Size', color: 'Jigarrang', stock: 8 },
  { id: '6', barcode: '9780201379626', name: 'Yugurish Krossovkasi', price: 1180000, costPrice: 560000, category: Category.FOOTWEAR, size: '42', color: 'Qora/Neon', stock: 20 },
  { id: '7', barcode: '9780201379627', name: 'Chino Shimlar', price: 620000, costPrice: 275000, category: Category.MEN, size: '32', color: 'Bej', stock: 30 },
  { id: '8', barcode: '9780201379628', name: 'Ipak Sharf', price: 375000, costPrice: 125000, category: Category.ACCESSORIES, size: 'One Size', color: 'Zumrad', stock: 45 },
];

const INITIAL_SETTINGS: StoreSettings = {
  storeName: 'ABR POS',
  storeAddress: 'Fashion Market',
  receiptFooter: 'Xaridingiz uchun rahmat!',
  stickerName: 'ABR POS',
  logoUrl: '',
  qrCodeUrl: ''
};

const App: React.FC = () => {
  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [currentView, setCurrentView] = useState<ViewState>('POS');
  const [isLoading, setIsLoading] = useState(true);
  
  // Data State
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [importBatches, setImportBatches] = useState<ImportBatch[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);

  // Settings stay in localStorage as they are small
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    const saved = localStorage.getItem('abr_settings');
    return saved ? JSON.parse(saved) : INITIAL_SETTINGS;
  });

  // Check for existing session on mount
  useEffect(() => {
    const session = localStorage.getItem('abr_session');
    const role = localStorage.getItem('abr_role') as UserRole | null;
    if (session === 'active' && role) {
      setIsAuthenticated(true);
      setUserRole(role);
    }
  }, []);

  // LOAD DATA FROM INDEXED DB ON MOUNT
  useEffect(() => {
    const loadData = async () => {
        setIsLoading(true);
        try {
            const [dbProducts, dbSales, dbImports, dbExpenses] = await Promise.all([
                dbService.getAll<Product>('products'),
                dbService.getAll<Sale>('sales'),
                dbService.getAll<ImportBatch>('importBatches'),
                dbService.getAll<Expense>('expenses')
            ]);

            if (dbProducts.length === 0 && dbSales.length === 0) {
                // Initialize with dummy data if completely empty
                console.log("Database empty, initializing defaults...");
                await dbService.bulkAdd('products', INITIAL_PRODUCTS);
                setProducts(INITIAL_PRODUCTS);
            } else {
                setProducts(dbProducts);
            }

            setSales(dbSales.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
            setImportBatches(dbImports.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
            setExpenses(dbExpenses.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()));

        } catch (error) {
            console.error("Failed to load data from DB:", error);
            alert("Ma'lumotlar bazasini yuklashda xatolik yuz berdi.");
        } finally {
            setIsLoading(false);
        }
    };
    loadData();
  }, []);

  // Persist Settings only
  useEffect(() => {
    localStorage.setItem('abr_settings', JSON.stringify(storeSettings));
  }, [storeSettings]);

  // Auth Handlers
  const handleLogin = (role: UserRole) => {
    setIsAuthenticated(true);
    setUserRole(role);
    localStorage.setItem('abr_session', 'active');
    localStorage.setItem('abr_role', role);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUserRole(null);
    localStorage.removeItem('abr_session');
    localStorage.removeItem('abr_role');
    setCurrentView('POS'); // Reset view on logout
  };

  const printReceipt = (sale: Sale) => {
    const receiptWindow = window.open('', '', 'width=320,height=600');
    if (!receiptWindow) return;

    const isReturn = sale.type === 'RETURN';
    const title = isReturn ? 'QAYTARISH CHEKI' : storeSettings.storeName;
    const totalLabel = isReturn ? 'Qaytarildi' : 'Jami';

    const itemsHtml = sale.items.map(item => `
      <div style="display: flex; justify-content: space-between; margin-bottom: 5px; font-size: 12px;">
        <span>${item.name} <br/> <small>${item.barcode}</small></span>
        <span>${item.quantity} x ${item.price.toLocaleString()}</span>
      </div>
    `).join('');

    const logoHtml = storeSettings.logoUrl 
        ? `<img src="${storeSettings.logoUrl}" style="max-width: 100px; max-height: 80px; margin-bottom: 10px; display: block; margin-left: auto; margin-right: auto;" />` 
        : '';

    const qrCodeHtml = storeSettings.qrCodeUrl
        ? `<div style="text-align:center; margin-top: 15px;">
             <img src="${storeSettings.qrCodeUrl}" style="width: 100px; height: 100px; display: inline-block;" />
             <p style="font-size: 10px; margin-top: 5px;">To'lov yoki Ma'lumot uchun</p>
           </div>`
        : '';

    const htmlContent = `
      <html>
        <head>
          <title>Chek</title>
          <link href="https://fonts.googleapis.com/css2?family=Libre+Barcode+128&family=Courier+Prime:wght@400;700&display=swap" rel="stylesheet">
          <style>
            body { font-family: 'Courier Prime', monospace; padding: 20px 10px; text-align: center; max-width: 300px; margin: 0 auto; background: white; }
            .header { margin-bottom: 20px; border-bottom: 1px dashed #000; padding-bottom: 10px; }
            .items { text-align: left; margin-bottom: 20px; border-bottom: 1px dashed #000; padding-bottom: 10px; }
            .totals { text-align: right; font-weight: bold; }
            .footer { margin-top: 20px; font-size: 12px; border-top: 1px dashed #000; padding-top: 10px; margin-bottom: 10px;}
            .negative { color: red; }
            .barcode-container { margin-top: 10px; padding-top: 10px; text-align: center; }
            .barcode { font-family: 'Libre Barcode 128', cursive; font-size: 40px; line-height: 1; }
            .barcode-text { font-size: 10px; margin-top: 2px; }
          </style>
        </head>
        <body>
          <div class="header">
            ${logoHtml}
            <h2 style="margin:0; font-size: 20px;">${title}</h2>
            <p style="margin:5px 0; font-size: 12px;">${storeSettings.storeAddress}</p>
            <p style="font-size: 12px;">${new Date(sale.date).toLocaleString('uz-UZ')}</p>
            ${isReturn ? `<p>Asl Chek: #${sale.originalSaleId}</p>` : ''}
          </div>
          <div class="items">
            ${itemsHtml}
          </div>
          <div class="totals">
            <p style="margin: 5px 0;">Summa: ${Math.abs(sale.subtotal).toLocaleString()} UZS</p>
            ${sale.discount > 0 ? `<p style="margin: 5px 0;">Chegirma: ${sale.discount}%</p>` : ''}
            <p style="margin: 5px 0; font-size: 16px;">${totalLabel}: ${Math.abs(sale.total).toLocaleString()} UZS</p>
            <p style="margin: 5px 0; font-weight: normal; font-size: 12px;">To'lov: ${sale.paymentMethod === 'Cash' ? 'Naqd' : 'Karta'}</p>
          </div>
          <div class="footer">
            <p>${isReturn ? 'Qaytarish amalga oshirildi.' : storeSettings.receiptFooter}</p>
            ${qrCodeHtml}
            <p style="font-size: 10px; margin-top: 10px;">Iltimos, chekni saqlab qo'ying.</p>
          </div>
          
          <div class="barcode-container">
             <div class="barcode">${sale.id}</div>
             <div class="barcode-text">REF: ${sale.id}</div>
          </div>
          
          <script>
            window.onload = function() { 
                setTimeout(function() {
                    window.print(); 
                    window.close(); 
                }, 500);
            }
          </script>
        </body>
      </html>
    `;

    receiptWindow.document.write(htmlContent);
    receiptWindow.document.close();
  };

  const handleCompleteSale = async (items: CartItem[], subtotal: number, discount: number, total: number, method: 'Cash' | 'Card') => {
    const newSale: Sale = {
      id: Math.random().toString(36).substr(2, 9).toUpperCase(),
      type: 'SALE',
      items,
      subtotal,
      discount,
      total,
      date: new Date().toISOString(),
      paymentMethod: method,
    };

    setSales(prev => [newSale, ...prev]);
    dbService.add('sales', newSale);

    // Update inventory (Reduce Stock)
    const updatedProducts: Product[] = [];
    setProducts(prev => prev.map(p => {
      const soldItem = items.find(i => i.id === p.id);
      if (soldItem) {
        const updated = { ...p, stock: Math.max(0, p.stock - soldItem.quantity) };
        updatedProducts.push(updated);
        return updated;
      }
      return p;
    }));

    // Update stock in DB
    if (updatedProducts.length > 0) {
        await dbService.bulkAdd('products', updatedProducts);
    }

    // Trigger Print
    printReceipt(newSale);
  };

  const handleProcessReturn = async (originalSale: Sale, returnedItems: CartItem[]) => {
    // Calculate Refund Amounts
    const refundSubtotal = returnedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const refundDiscountAmount = refundSubtotal * (originalSale.discount / 100);
    const refundTotal = refundSubtotal - refundDiscountAmount;

    const returnRecord: Sale = {
      id: Math.random().toString(36).substr(2, 9).toUpperCase(),
      type: 'RETURN',
      originalSaleId: originalSale.id,
      items: returnedItems,
      subtotal: -refundSubtotal,
      discount: originalSale.discount,
      total: -refundTotal,
      date: new Date().toISOString(),
      paymentMethod: originalSale.paymentMethod, // Usually refund to same method
    };

    setSales(prev => [returnRecord, ...prev]);
    dbService.add('sales', returnRecord);

    // Update Inventory (Add Stock Back)
    const updatedProducts: Product[] = [];
    setProducts(prev => prev.map(p => {
      const returnedItem = returnedItems.find(r => r.id === p.id);
      if (returnedItem) {
        const updated = { ...p, stock: p.stock + returnedItem.quantity };
        updatedProducts.push(updated);
        return updated;
      }
      return p;
    }));

    if (updatedProducts.length > 0) {
        await dbService.bulkAdd('products', updatedProducts);
    }

    printReceipt(returnRecord);
  };

  const handleUpdateProduct = async (updatedProduct: Product) => {
    setProducts(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
    await dbService.add('products', updatedProduct);
  };

  const handleAddProduct = async (newProduct: Product) => {
    setProducts(prev => [...prev, newProduct]);
    await dbService.add('products', newProduct);
  };

  const handleDeleteProduct = async (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
    await dbService.delete('products', id);
  };

  const handleDeleteImportBatch = async (id: string) => {
    // Find the batch first
    const batchToDelete = importBatches.find(b => b.id === id);
    
    // Remove the batch from UI immediately
    setImportBatches(prev => prev.filter(b => b.id !== id));
    
    // Delete batch record from DB
    await dbService.delete('importBatches', id);

    if (batchToDelete && batchToDelete.products.length > 0) {
        // Identify product IDs to remove
        const productIdsToRemove = batchToDelete.products.map(p => p.id);
        const productIdsSet = new Set(productIdsToRemove);

        // Remove products from UI State
        setProducts(prev => prev.filter(p => !productIdsSet.has(p.id)));

        // Remove products from DB (Bulk delete)
        await dbService.bulkDelete('products', productIdsToRemove);
    }
  };

  const handleImportInventory = async (importedProducts: Product[]) => {
    // Optimistic UI Update
    setProducts(prev => [...prev, ...importedProducts]);

    const totalCost = importedProducts.reduce((sum, p) => sum + (p.costPrice * p.stock), 0);
    const totalSelling = importedProducts.reduce((sum, p) => sum + (p.price * p.stock), 0);
    const margin = totalSelling - totalCost;

    const newBatch: ImportBatch = {
      id: Math.random().toString(36).substr(2, 8).toUpperCase(),
      date: new Date().toISOString(),
      productCount: importedProducts.length,
      totalCost,
      totalSelling,
      margin,
      products: importedProducts
    };

    setImportBatches(prev => [newBatch, ...prev]);

    // Persist to DB (Async, no quota limit)
    await dbService.bulkAdd('products', importedProducts);
    await dbService.add('importBatches', newBatch);
  };

  const handleAddExpense = async (newExpense: Expense) => {
    setExpenses(prev => [newExpense, ...prev]);
    await dbService.add('expenses', newExpense);
  };

  const handleDeleteExpense = async (id: string) => {
    setExpenses(prev => prev.filter(e => e.id !== id));
    await dbService.delete('expenses', id);
  };

  const renderView = () => {
    // Security check: If role is restricted, force allowed views
    if (userRole === 'CASHIER' && ['DASHBOARD', 'EXPENSES', 'SETTINGS'].includes(currentView)) {
        return <POS products={products} sales={sales} onCompleteSale={handleCompleteSale} onProcessReturn={handleProcessReturn} />;
    }

    switch (currentView) {
      case 'POS':
        return (
            <POS 
                products={products} 
                sales={sales} 
                onCompleteSale={handleCompleteSale}
                onProcessReturn={handleProcessReturn}
            />
        );
      case 'INVENTORY':
        return (
          <Inventory 
            products={products}
            importBatches={importBatches}
            storeSettings={storeSettings}
            onUpdateProduct={handleUpdateProduct}
            onAddProduct={handleAddProduct}
            onDeleteProduct={handleDeleteProduct}
            onDeleteImportBatch={handleDeleteImportBatch}
            onImport={handleImportInventory}
          />
        );
      case 'EXPENSES':
        return (
          <Expenses 
            expenses={expenses}
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
          />
        );
      case 'DASHBOARD':
        return <Dashboard sales={sales} expenses={expenses} />;
      case 'HISTORY':
        return <History sales={sales} onPrintReceipt={printReceipt} />;
      case 'SETTINGS':
        return (
            <Settings 
                settings={storeSettings} 
                onSaveSettings={setStoreSettings}
            />
        );
      default:
        return <POS products={products} sales={sales} onCompleteSale={handleCompleteSale} onProcessReturn={handleProcessReturn} />;
    }
  };

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  if (isLoading) {
    return (
        <div className="h-screen w-screen bg-slate-100 flex flex-col items-center justify-center">
            <Loader2 size={48} className="text-indigo-600 animate-spin mb-4" />
            <h2 className="text-xl font-bold text-slate-700">Tizim yuklanmoqda...</h2>
            <p className="text-slate-500">Katta hajmdagi ma'lumotlar tayyorlanmoqda.</p>
        </div>
    );
  }

  return (
    <div className="flex h-screen w-screen bg-slate-100 overflow-hidden">
      <Sidebar 
          currentView={currentView} 
          onChangeView={setCurrentView} 
          onLogout={handleLogout} 
          settings={storeSettings}
          userRole={userRole}
      />
      <main className="flex-1 h-full overflow-hidden relative">
        {renderView()}
      </main>
    </div>
  );
};

export default App;