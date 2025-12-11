import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Product, CartItem, Sale } from '../types';
import { Search, Plus, Minus, Trash2, Calendar, RotateCcw, User, ChevronDown, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, ShoppingBag, X, Check, RefreshCw } from 'lucide-react';
import { getSmartUpsellSuggestions } from '../services/geminiService';

interface POSProps {
  products: Product[];
  sales: Sale[];
  onCompleteSale: (items: CartItem[], subtotal: number, discount: number, total: number, method: 'Cash' | 'Card') => void;
  onProcessReturn: (originalSale: Sale, returnedItems: CartItem[]) => void;
}

const POS: React.FC<POSProps> = ({ products, sales, onCompleteSale, onProcessReturn }) => {
  // Random Order ID for display
  const [orderId] = useState(Math.floor(Math.random() * 1000000000).toString());
  
  // Sales State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [customerName, setCustomerName] = useState('');
  const [isWholesale, setIsWholesale] = useState(false);
  
  // UI State
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [activeSearchIndex, setActiveSearchIndex] = useState(0);

  // --- Returns Modal State ---
  const [showReturnsModal, setShowReturnsModal] = useState(false);
  const [returnSearchTerm, setReturnSearchTerm] = useState('');
  const [selectedReturnSale, setSelectedReturnSale] = useState<Sale | null>(null);
  const [returnQuantities, setReturnQuantities] = useState<Record<string, number>>({});

  // --- Search & Cart Logic ---
  
  const filteredProducts = useMemo(() => {
    if (!searchTerm || searchTerm.length < 2) return [];
    return products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            (p.barcode && p.barcode.includes(searchTerm));
      return matchesSearch;
    }).slice(0, 8); 
  }, [products, searchTerm]);

  useEffect(() => {
    setShowSearchResults(filteredProducts.length > 0);
    setActiveSearchIndex(0);
  }, [filteredProducts]);

  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
        alert("Bu mahsulot tugagan!");
        return;
    }

    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      const currentQty = existing ? existing.quantity : 0;
      
      if (currentQty + 1 > product.stock) {
        alert(`Zaxirada faqat ${product.stock} dona qolgan.`);
        return prev;
      }

      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    setSearchTerm('');
    setShowSearchResults(false);
    if(searchInputRef.current) searchInputRef.current.focus();
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const product = products.find(p => p.id === id);
        if (!product) return item;
        const newQty = item.quantity + delta;
        if (newQty <= 0) return { ...item, quantity: 0 }; 
        if (delta > 0 && newQty > product.stock) {
            alert(`Zaxirada faqat ${product.stock} dona qolgan.`);
            return item;
        }
        return { ...item, quantity: newQty };
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSearchIndex(prev => Math.min(prev + 1, filteredProducts.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSearchIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredProducts.length > 0) {
        addToCart(filteredProducts[activeSearchIndex]);
      }
    } else if (e.key === 'Escape') {
      setShowSearchResults(false);
    }
  };

  // Calculations
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const discountAmount = subtotal * (discountPercent / 100);
  const total = subtotal - discountAmount;

  const handleCheckout = () => {
    if (cart.length === 0) return;
    // Default to Cash for now, or add modal later
    onCompleteSale(cart, subtotal, discountPercent, total, 'Cash');
    setCart([]);
    setDiscountPercent(0);
    setCustomerName('');
  };

  // --- Returns Logic ---
  const handleOpenReturns = () => {
      setShowReturnsModal(true);
      setReturnSearchTerm('');
      setSelectedReturnSale(null);
      setReturnQuantities({});
  };

  const filteredReturnSales = useMemo(() => {
      if (!returnSearchTerm) return sales.slice(0, 5);
      return sales.filter(s => s.id.toLowerCase().includes(returnSearchTerm.toLowerCase())).slice(0, 10);
  }, [sales, returnSearchTerm]);

  const toggleReturnQty = (itemId: string, maxQty: number, delta: number) => {
      setReturnQuantities(prev => {
          const current = prev[itemId] || 0;
          const next = Math.max(0, Math.min(maxQty, current + delta));
          return { ...prev, [itemId]: next };
      });
  };

  const submitReturn = () => {
      if (!selectedReturnSale) return;
      
      const itemsToReturn: CartItem[] = [];
      selectedReturnSale.items.forEach(item => {
          const qty = returnQuantities[item.id] || 0;
          if (qty > 0) {
              itemsToReturn.push({ ...item, quantity: qty });
          }
      });

      if (itemsToReturn.length > 0) {
          onProcessReturn(selectedReturnSale, itemsToReturn);
          setShowReturnsModal(false);
      } else {
          alert("Qaytarish uchun kamida bitta mahsulot tanlang.");
      }
  };

  const calculateReturnTotal = () => {
      if (!selectedReturnSale) return 0;
      let total = 0;
      selectedReturnSale.items.forEach(item => {
          const qty = returnQuantities[item.id] || 0;
          total += qty * item.price;
      });
      // Apply original discount ratio
      const discountRatio = selectedReturnSale.discount / 100;
      return total - (total * discountRatio);
  };

  return (
    <div className="flex h-full w-full bg-slate-100 p-4 gap-4 font-sans text-slate-800 overflow-hidden relative">
        
        {/* --- LEFT MAIN PANEL (Cart & Search) --- */}
        <div className="flex-1 bg-white rounded-[2rem] shadow-sm flex flex-col overflow-hidden relative">
            
            {/* Top Bar: Search */}
            <div className="px-6 py-5 border-b border-slate-50 flex gap-4 items-center z-20">
                <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                    <input
                       ref={searchInputRef}
                       type="text"
                       value={searchTerm}
                       onChange={e => setSearchTerm(e.target.value)}
                       onKeyDown={handleSearchKeyDown}
                       className="w-full pl-12 pr-12 py-3 bg-slate-50 border-none rounded-2xl font-medium focus:ring-2 focus:ring-blue-500 outline-none transition-all placeholder:text-slate-400 text-lg"
                       placeholder="Barkod, nom yoki artikul..."
                       autoFocus
                    />
                    {searchTerm && (
                        <button onClick={() => setSearchTerm('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                            <X size={18} />
                        </button>
                    )}

                    {/* Search Results Dropdown */}
                    {showSearchResults && (
                        <div className="absolute top-full left-0 w-full bg-white shadow-2xl rounded-2xl mt-2 p-2 max-h-[400px] overflow-y-auto border border-slate-100 animate-fade-in">
                            {filteredProducts.map((product, index) => (
                                <div 
                                    key={product.id}
                                    onClick={() => addToCart(product)}
                                    className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors ${index === activeSearchIndex ? 'bg-blue-50 border border-blue-100' : 'hover:bg-slate-50'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400">
                                            <ShoppingBag size={18}/>
                                        </div>
                                        <div>
                                            <div className="font-bold text-slate-800">{product.name}</div>
                                            <div className="text-xs text-slate-400 flex gap-2">
                                                <span className="font-mono">{product.barcode}</span>
                                                <span>• {product.stock} dona</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="font-bold text-slate-700">{product.price.toLocaleString()}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
                
                {/* Action Icons */}
                <div className="flex gap-2">
                    <button 
                        onClick={handleOpenReturns}
                        className="p-3 bg-slate-50 rounded-2xl text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition-colors relative group" 
                        title="Returns / History"
                    >
                        <RotateCcw size={20}/>
                        <span className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">Qaytarish</span>
                    </button>
                    <button className="p-3 bg-slate-50 rounded-2xl text-slate-500 hover:bg-slate-100 hover:text-blue-600 transition-colors" title="Calendar">
                        <Calendar size={20}/>
                    </button>
                </div>
            </div>

            {/* Cart Header */}
            <div className="px-8 pt-6 pb-2 flex justify-between items-center z-10">
                <div className="flex items-center gap-4">
                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">Savat</h2>
                    <span className="bg-slate-100 text-slate-600 font-bold px-3 py-1 rounded-full text-sm shadow-inner">{cart.length}</span>
                    
                    {/* Toggle Wholesale */}
                    <div 
                        onClick={() => setIsWholesale(!isWholesale)}
                        className={`flex items-center gap-2 px-4 py-1.5 rounded-full cursor-pointer transition-all border ${isWholesale ? 'bg-indigo-50 border-indigo-200' : 'bg-slate-50 border-slate-100'}`}
                    >
                        <span className={`text-sm font-bold ${isWholesale ? 'text-indigo-600' : 'text-slate-500'}`}>Ulgurji</span>
                        <div className={`w-8 h-4 rounded-full relative transition-colors ${isWholesale ? 'bg-indigo-500' : 'bg-slate-300'}`}>
                            <div className={`w-4 h-4 bg-white rounded-full shadow-sm absolute top-0 transition-all ${isWholesale ? 'left-4' : 'left-0'}`}></div>
                        </div>
                    </div>
                </div>
                <div className="text-3xl font-bold text-slate-200 tracking-widest font-mono">#{orderId}</div>
            </div>

            {/* Sub-actions */}
            <div className="px-8 mb-4">
                <button className="bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-blue-700 transition shadow-lg shadow-blue-200">
                    Barcha Sotuvchilar <Plus size={16} strokeWidth={3}/>
                </button>
            </div>

            {/* Cart Content */}
            <div className="flex-1 overflow-y-auto px-6 pb-6 relative">
                {cart.length === 0 ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-300">
                        <div className="w-full max-w-lg aspect-video bg-slate-50 rounded-[2rem] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center mb-6">
                            <ShoppingBag size={64} className="opacity-10 mb-4"/>
                            <h3 className="text-xl font-bold text-slate-400">Savat hozircha bo'sh</h3>
                            <p className="text-sm opacity-60">Mahsulotlarni qidirish uchun "/" tugmasini bosing yoki skanerlang</p>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-3 max-w-4xl mx-auto">
                        {cart.map(item => (
                             <div key={item.id} className="bg-white border border-slate-100 rounded-2xl p-4 flex items-center gap-4 hover:shadow-md transition-all group">
                                <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-500 transition-colors">
                                    <ShoppingBag size={20} />
                                </div>
                                <div className="flex-1">
                                    <h4 className="font-bold text-slate-800 text-lg">{item.name}</h4>
                                    <div className="text-sm text-slate-400 flex gap-3">
                                        <span>{item.barcode}</span>
                                        <span>{item.color} • {item.size}</span>
                                    </div>
                                </div>
                                
                                <div className="flex items-center gap-3 bg-slate-50 rounded-xl p-1">
                                    <button onClick={() => updateQuantity(item.id, -1)} className="w-8 h-8 flex items-center justify-center bg-white rounded-lg shadow-sm text-slate-600 hover:text-red-500"><Minus size={16}/></button>
                                    <span className="font-bold text-slate-800 w-6 text-center">{item.quantity}</span>
                                    <button onClick={() => updateQuantity(item.id, 1)} className="w-8 h-8 flex items-center justify-center bg-white rounded-lg shadow-sm text-slate-600 hover:text-green-500"><Plus size={16}/></button>
                                </div>

                                <div className="text-right min-w-[120px]">
                                    <div className="font-black text-xl text-slate-800">{(item.price * item.quantity).toLocaleString()}</div>
                                    <div className="text-xs text-slate-400">{item.price.toLocaleString()} dona</div>
                                </div>

                                <button onClick={() => setCart(c => c.filter(i => i.id !== item.id))} className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                                    <Trash2 size={20} />
                                </button>
                             </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Footer Hints */}
             <div className="p-4 border-t border-slate-100 text-xs font-bold text-slate-400 flex gap-8 justify-center uppercase tracking-wider bg-white">
                 <span className="flex items-center gap-2"><div className="w-5 h-5 rounded border border-slate-200 flex items-center justify-center bg-slate-50">↑</div> Harakatlanish</span>
                 <span className="flex items-center gap-2"><div className="w-5 h-5 rounded border border-slate-200 flex items-center justify-center bg-slate-50">/</div> Qidiruv</span>
                 <span className="flex items-center gap-2"><div className="w-12 h-5 rounded border border-slate-200 flex items-center justify-center bg-slate-50">Enter</div> Tanlash</span>
             </div>
        </div>

        {/* --- RIGHT SIDEBAR (Checkout) --- */}
        <div className="w-[380px] flex flex-col gap-4 min-w-[380px]">
            
            {/* Customer Card */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm">
                <div className="flex justify-between items-center mb-4">
                    <span className="font-bold text-slate-700 text-lg flex items-center gap-2">
                        Mijoz <span className="bg-slate-100 text-slate-400 text-xs px-2 py-0.5 rounded">J</span>
                    </span>
                    <button className="text-blue-600 text-sm font-bold hover:underline">Yaratish</button>
                </div>
                <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={20}/>
                    <input 
                        value={customerName}
                        onChange={e => setCustomerName(e.target.value)}
                        className="w-full pl-12 pr-10 py-4 bg-slate-50 rounded-2xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-100 transition-all placeholder:font-normal" 
                        placeholder="Ism yoki telefon" 
                    />
                    {customerName && (
                        <button 
                            onClick={() => setCustomerName('')}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>
            </div>

            {/* Discount Card */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm">
                 <div className="flex justify-between items-center mb-4">
                    <span className="font-bold text-slate-700 text-lg flex items-center gap-2">
                        Chegirma <span className="bg-slate-100 text-slate-400 text-xs px-2 py-0.5 rounded">K</span>
                    </span>
                    <button className="text-blue-600 text-sm font-bold hover:underline">Kod kiritish</button>
                </div>
                
                <div className="flex gap-3 mb-4">
                    <input 
                        type="number"
                        value={discountPercent > 0 ? discountPercent : ''}
                        onChange={e => setDiscountPercent(Number(e.target.value))}
                        className="flex-1 px-4 py-3 bg-slate-50 rounded-2xl text-lg font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-100" 
                        placeholder="0" 
                    />
                    <div className="flex items-center bg-slate-50 rounded-2xl px-1 p-1">
                        <button className="px-4 py-2 rounded-xl bg-white shadow-sm text-sm font-black text-slate-800">%</button>
                        <button className="px-4 py-2 rounded-xl text-sm font-bold text-slate-400 hover:text-slate-600">UZS</button>
                    </div>
                </div>

                <div className="flex gap-2">
                    {[15, 30, 50, 75].map(p => (
                        <button 
                            key={p} 
                            onClick={() => setDiscountPercent(p)}
                            className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all ${discountPercent === p ? 'bg-slate-800 text-white' : 'bg-slate-50 text-slate-500 hover:bg-slate-100'}`}
                        >
                            {p}%
                        </button>
                    ))}
                </div>
            </div>

             {/* Add Note Button */}
             <button className="bg-white p-5 rounded-[2rem] shadow-sm font-bold text-blue-600 flex items-center justify-center gap-2 hover:bg-blue-50 transition-colors border border-transparent hover:border-blue-100">
                <Plus size={20} strokeWidth={3}/> Izoh qo'shish
             </button>

            {/* Totals Card */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm mt-auto">
                <div className="flex justify-between mb-3 text-sm font-bold text-slate-500">
                    <span>Jami (Subtotal)</span>
                    <span>{subtotal.toLocaleString()} UZS</span>
                </div>
                <div className="flex justify-between mb-8 text-sm font-bold text-slate-500">
                    <span>Chegirma</span>
                    <span className="text-slate-800">{discountAmount.toLocaleString()} UZS</span>
                </div>
                
                <button 
                    onClick={handleCheckout}
                    disabled={cart.length === 0}
                    className="w-full bg-slate-400 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-white py-5 rounded-2xl font-black text-xl shadow-lg shadow-slate-200 flex justify-between px-8 items-center transition-all active:scale-[0.98]"
                >
                     <span className="flex items-center gap-2">TO'LASH <span className="bg-white/20 px-2 py-0.5 rounded text-xs">L</span></span>
                     <span>{total.toLocaleString()} UZS</span>
                </button>
                <div className="text-center mt-4 text-xs font-bold text-slate-300 hover:text-slate-500 cursor-pointer transition-colors flex items-center justify-center gap-2">
                    Buyurtmani kechiktirish <span className="bg-slate-100 px-1.5 rounded text-[10px]">O</span>
                </div>
            </div>
        </div>

        {/* --- RETURN MODAL --- */}
        {showReturnsModal && (
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-white w-full max-w-4xl h-[80vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-fade-in">
                    <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                            <RotateCcw className="text-red-500" /> Qaytarish (Return)
                        </h2>
                        <button onClick={() => setShowReturnsModal(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                            <X size={24} className="text-slate-500" />
                        </button>
                    </div>

                    <div className="flex-1 flex overflow-hidden">
                        {/* List Side */}
                        <div className="w-1/3 border-r border-slate-100 flex flex-col bg-slate-50/50">
                            <div className="p-4 border-b border-slate-100">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                    <input 
                                        type="text" 
                                        placeholder="Chek raqamini qidirish..." 
                                        className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                                        value={returnSearchTerm}
                                        onChange={e => setReturnSearchTerm(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="flex-1 overflow-y-auto">
                                {filteredReturnSales.length === 0 ? (
                                    <div className="text-center p-8 text-slate-400 text-sm">Savdolar topilmadi.</div>
                                ) : (
                                    filteredReturnSales.map(sale => (
                                        <div 
                                            key={sale.id}
                                            onClick={() => {
                                                setSelectedReturnSale(sale);
                                                setReturnQuantities({});
                                            }}
                                            className={`p-4 border-b border-slate-100 cursor-pointer transition-colors ${selectedReturnSale?.id === sale.id ? 'bg-white border-l-4 border-l-blue-500 shadow-sm' : 'hover:bg-white'}`}
                                        >
                                            <div className="flex justify-between items-start mb-1">
                                                <span className="font-bold text-slate-700 text-sm">#{sale.id}</span>
                                                <span className="text-xs text-slate-400">{new Date(sale.date).toLocaleDateString()}</span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className={`text-xs px-2 py-0.5 rounded ${sale.type === 'RETURN' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>{sale.type === 'SALE' ? 'SAVDO' : 'QAYTARISH'}</span>
                                                <span className="font-bold text-slate-800">{sale.total.toLocaleString()}</span>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Detail Side */}
                        <div className="flex-1 flex flex-col bg-white">
                            {!selectedReturnSale ? (
                                <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
                                    <RefreshCw size={48} className="mb-4 opacity-20" />
                                    <p>Qaytarish uchun tranzaksiyani tanlang</p>
                                </div>
                            ) : (
                                <>
                                    <div className="p-6 bg-slate-50 border-b border-slate-100">
                                        <div className="flex justify-between items-end">
                                            <div>
                                                <div className="text-xs text-slate-500 uppercase font-bold tracking-wider mb-1">Asl Tranzaksiya</div>
                                                <div className="text-2xl font-bold text-slate-800">#{selectedReturnSale.id}</div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-sm text-slate-500">Jami To'langan</div>
                                                <div className="text-xl font-bold text-green-600">{selectedReturnSale.total.toLocaleString()} UZS</div>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="flex-1 overflow-y-auto p-6">
                                        <h3 className="font-bold text-slate-700 mb-4">Qaytariladigan mahsulotlarni tanlang</h3>
                                        <div className="space-y-3">
                                            {selectedReturnSale.items.map(item => {
                                                const returnQty = returnQuantities[item.id] || 0;
                                                return (
                                                    <div key={item.id} className={`flex items-center justify-between p-4 rounded-xl border transition-all ${returnQty > 0 ? 'border-red-200 bg-red-50' : 'border-slate-100 bg-white'}`}>
                                                        <div className="flex-1">
                                                            <div className="font-bold text-slate-800">{item.name}</div>
                                                            <div className="text-xs text-slate-500">{item.price.toLocaleString()} UZS • Sotib olindi: {item.quantity}</div>
                                                        </div>
                                                        
                                                        <div className="flex items-center gap-3">
                                                            <button 
                                                                onClick={() => toggleReturnQty(item.id, item.quantity, -1)}
                                                                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${returnQty > 0 ? 'bg-white text-red-600 shadow-sm' : 'bg-slate-100 text-slate-400'}`}
                                                                disabled={returnQty === 0}
                                                            >
                                                                <Minus size={16}/>
                                                            </button>
                                                            <span className="w-8 text-center font-bold text-lg">{returnQty}</span>
                                                            <button 
                                                                onClick={() => toggleReturnQty(item.id, item.quantity, 1)}
                                                                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${returnQty < item.quantity ? 'bg-white text-slate-700 shadow-sm hover:bg-slate-50' : 'bg-slate-100 text-slate-300'}`}
                                                                disabled={returnQty >= item.quantity}
                                                            >
                                                                <Plus size={16}/>
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="p-6 border-t border-slate-100 bg-slate-50">
                                        <div className="flex justify-between items-center mb-6">
                                            <span className="font-bold text-slate-600">Qaytarish Jami</span>
                                            <span className="text-3xl font-black text-red-600">-{Math.abs(calculateReturnTotal()).toLocaleString()} UZS</span>
                                        </div>
                                        <button 
                                            onClick={submitReturn}
                                            disabled={calculateReturnTotal() === 0}
                                            className="w-full py-4 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-bold text-lg shadow-lg shadow-red-200 transition-all flex items-center justify-center gap-2"
                                        >
                                            <RotateCcw size={20} /> Qaytarishni Tasdiqlash
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};

export default POS;