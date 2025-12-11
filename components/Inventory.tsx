import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Product, Category, ImportBatch, StoreSettings, CategoryLabels } from '../types';
import { Edit2, Trash, Plus, Download, Upload, X, Save, ScanLine, Printer, History, Package, Search, Box, DollarSign, Wallet, ChevronLeft, ChevronRight, AlertTriangle, Loader2 } from 'lucide-react';

interface InventoryProps {
  products: Product[];
  importBatches: ImportBatch[];
  storeSettings: StoreSettings;
  onUpdateProduct: (product: Product) => void;
  onAddProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onDeleteImportBatch: (id: string) => void;
  onImport: (products: Product[]) => void;
}

const Inventory: React.FC<InventoryProps> = ({ products, importBatches, storeSettings, onUpdateProduct, onAddProduct, onDeleteProduct, onDeleteImportBatch, onImport }) => {
  const [activeTab, setActiveTab] = useState<'STOCK' | 'IMPORTS'>('STOCK');
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState(''); // Optimizing search performance
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 20;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);

  // --- Delete State ---
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'PRODUCT' | 'IMPORT', id: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteSuccessMsg, setDeleteSuccessMsg] = useState('');

  // Debounce effect
  useEffect(() => {
    const handler = setTimeout(() => {
        setDebouncedSearch(searchTerm);
        setCurrentPage(1); // Reset page on search
    }, 300);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  // New Product Template
  const initialFormState: Product = {
    id: '',
    barcode: '',
    name: '',
    price: 0,
    costPrice: 0,
    category: Category.MEN,
    size: 'M',
    color: '',
    stock: 0,
  };

  const [formData, setFormData] = useState<Product>(initialFormState);

  // Filter Logic (Uses debounced search)
  const filteredProducts = useMemo(() => {
    if (!debouncedSearch) return products;
    const lowerTerm = debouncedSearch.toLowerCase();
    return products.filter(p => 
        p.name.toLowerCase().includes(lowerTerm) || 
        p.barcode?.toLowerCase().includes(lowerTerm) || 
        p.category.toLowerCase().includes(lowerTerm)
    );
  }, [products, debouncedSearch]);

  // Pagination Logic
  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = useMemo(() => {
      const start = (currentPage - 1) * ITEMS_PER_PAGE;
      return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  // Statistics Calculation
  const stats = useMemo(() => {
    return products.reduce((acc, p) => ({
        totalItems: acc.totalItems + 1,
        totalUnits: acc.totalUnits + p.stock,
        totalCost: acc.totalCost + (p.costPrice * p.stock),
        totalSales: acc.totalSales + (p.price * p.stock)
    }), { totalItems: 0, totalUnits: 0, totalCost: 0, totalSales: 0 });
  }, [products]);

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData({ ...initialFormState, id: Math.random().toString(36).substr(2, 9), barcode: Math.floor(Math.random() * 1000000000000).toString() });
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormData(product);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingProduct) {
      onUpdateProduct(formData);
    } else {
      onAddProduct(formData);
    }
    setIsModalOpen(false);
  };

  // --- Delete Handlers ---
  const initiateDeleteProduct = (id: string) => {
    setDeleteTarget({ type: 'PRODUCT', id });
  };

  const initiateDeleteImport = (id: string) => {
      setDeleteTarget({ type: 'IMPORT', id });
  };

  const confirmDelete = () => {
      if (!deleteTarget) return;

      setIsDeleting(true);

      // Simulate network request for UX "Deleting..." message
      setTimeout(() => {
          if (deleteTarget.type === 'PRODUCT') {
              onDeleteProduct(deleteTarget.id);
          } else {
              onDeleteImportBatch(deleteTarget.id);
          }
          setIsDeleting(false);
          setDeleteTarget(null);
          setDeleteSuccessMsg("Muvaffaqiyatli o'chirildi!");
          setTimeout(() => setDeleteSuccessMsg(''), 2000);
      }, 800);
  };

  const handleExportCSV = () => {
    const headers = ["ID", "Barcode", "Name", "Category", "Size", "Color", "Cost Price", "Selling Price", "Stock"];
    const rows = products.map(p => 
      [p.id, p.barcode || "", `"${p.name}"`, p.category, p.size, p.color, p.costPrice, p.price, p.stock].join(",")
    );
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "inventory.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);

    const reader = new FileReader();
    reader.onload = (event) => {
      // Use setTimeout to allow UI to render "Importing..." loader
      setTimeout(() => {
        const text = event.target?.result as string;
        const lines = text.split('\n');
        const newProducts: Product[] = [];
        
        // Skip header, start from index 1
        for (let i = 1; i < lines.length; i++) {
            const line = lines[i];
            if (!line.trim()) continue;
            
            // CSV Format: ID, Barcode, Name, Category, Size, Color, Cost, Price, Stock
            const cols = line.split(',');
            if (cols.length >= 8) {
                const hasCostCol = cols.length >= 9;
                
                let barcode = cols[1] ? cols[1].trim() : '';
                // Automatic Barcode Generation if missing
                if (!barcode) {
                    const randomPart = Math.floor(Math.random() * 10000000000).toString().padStart(10, '0');
                    barcode = `20${randomPart}`;
                }

                const name = cols[2].replace(/^"|"$/g, '');
                // Default category if invalid or missing
                const categoryInput = cols[3] ? cols[3].trim() : '';
                const category = Object.values(Category).includes(categoryInput as Category) 
                    ? categoryInput as Category 
                    : Category.MEN;

                const size = cols[4] ? cols[4].trim() : 'One Size';
                const color = cols[5] ? cols[5].trim() : 'Multi';

                const cost = hasCostCol ? parseFloat(cols[6]) : 0;
                const price = hasCostCol ? parseFloat(cols[7]) : parseFloat(cols[6]);
                const stock = hasCostCol ? parseInt(cols[8]) : parseInt(cols[7]);
                
                newProducts.push({
                    id: Math.random().toString(36).substr(2, 9),
                    barcode: barcode,
                    name: name,
                    category: category,
                    size: size,
                    color: color,
                    costPrice: isNaN(cost) ? 0 : cost,
                    price: isNaN(price) ? 0 : price,
                    stock: isNaN(stock) ? 0 : stock
                });
            }
        }
        
        onImport(newProducts);
        setIsImporting(false);
        alert(`${newProducts.length} ta mahsulot muvaffaqiyatli import qilindi!`);
        setActiveTab('IMPORTS'); // Switch to history view to see the result
      }, 100);
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handlePrintStickers = (productsToPrint: Product[]) => {
    const printWindow = window.open('', '', 'width=800,height=600');
    if (!printWindow) return;

    const stickersHtml = productsToPrint.map(p => {
        const count = Math.max(1, p.stock);
        let productStickers = '';
        for (let i = 0; i < count; i++) {
            productStickers += `
              <div class="sticker">
                <div class="store-name">${storeSettings.stickerName}</div>
                <div class="product-info">
                    <span class="label">Nomi</span>
                    <span class="value-name">${p.name}</span>
                </div>
                <div class="price">${p.price.toLocaleString()} UZS</div>
                <div class="barcode-container">
                    <div class="barcode">${p.barcode}</div>
                    <div class="barcode-text">${p.barcode}</div>
                </div>
              </div>
            `;
        }
        return productStickers;
    }).join('');

    const htmlContent = `
      <html>
        <head>
          <title>Stikerlarni Chop Etish</title>
          <link href="https://fonts.googleapis.com/css2?family=Libre+Barcode+128&family=Inter:wght@400;700;900&display=swap" rel="stylesheet">
          <style>
            @page { margin: 0; size: auto; }
            body { 
                font-family: 'Inter', sans-serif; 
                padding: 10mm; 
                display: flex; 
                flex-wrap: wrap;
                gap: 5mm;
                justify-content: center;
                background: #f0f0f0;
            }
            .sticker { width: 58mm; height: 40mm; background: white; border: 1px solid #ddd; border-radius: 8px; padding: 6px 12px; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; text-align: center; position: relative; overflow: hidden; page-break-inside: avoid; }
            .store-name { font-size: 20px; font-weight: 900; color: #000; margin-bottom: 4px; line-height: 1; width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-transform: uppercase; }
            .product-info { width: 100%; text-align: left; margin-bottom: 4px; }
            .label { display: block; font-size: 8px; font-weight: 700; color: #555; text-transform: uppercase; margin-bottom: 1px; }
            .value-name { display: block; font-size: 13px; font-weight: 700; color: #000; line-height: 1.1; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
            .price { font-size: 24px; font-weight: 900; color: #000; margin: 2px 0 2px 0; letter-spacing: -0.5px; }
            .barcode-container { margin-top: auto; width: 100%; display: flex; flex-direction: column; align-items: center; }
            .barcode { font-family: 'Libre Barcode 128', cursive; font-size: 34px; line-height: 0.8; transform: scaleY(1.2); }
            .barcode-text { font-family: monospace; font-size: 9px; font-weight: 600; letter-spacing: 2px; margin-top: 1px; }
            @media print { body { background: white; padding: 0; } .sticker { border: none; } }
          </style>
        </head>
        <body>
          ${stickersHtml}
          <script>document.fonts.ready.then(function () { window.print(); });</script>
        </body>
      </html>
    `;
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  return (
    <div className="p-6 md:p-8 h-full overflow-y-auto relative">
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <h2 className="text-3xl font-bold text-slate-800">Ombor (Inventory)</h2>
        <div className="flex gap-2 bg-slate-100 p-1 rounded-lg">
            <button 
                onClick={() => setActiveTab('STOCK')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'STOCK' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
                Joriy Zaxira
            </button>
            <button 
                onClick={() => setActiveTab('IMPORTS')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'IMPORTS' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
                Import Tarixi
            </button>
        </div>
      </div>

      {activeTab === 'STOCK' ? (
        <>
            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-center gap-4">
                    <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                        <Box size={24} />
                    </div>
                    <div>
                        <span className="text-sm font-bold text-slate-500 block">Nomenklatura</span>
                        <span className="text-xl font-bold text-slate-800">{stats.totalItems.toLocaleString()}</span>
                    </div>
                </div>
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-center gap-4">
                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
                        <Package size={24} />
                    </div>
                    <div>
                        <span className="text-sm font-bold text-slate-500 block">Jami Soni</span>
                        <span className="text-xl font-bold text-slate-800">{stats.totalUnits.toLocaleString()}</span>
                    </div>
                </div>
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-center gap-4">
                    <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
                        <Wallet size={24} />
                    </div>
                    <div>
                        <span className="text-sm font-bold text-slate-500 block">Tannarx Summasi</span>
                        <span className="text-xl font-bold text-slate-800">{stats.totalCost.toLocaleString()} <span className="text-xs text-slate-400 font-normal">UZS</span></span>
                    </div>
                </div>
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex items-center gap-4">
                    <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
                        <DollarSign size={24} />
                    </div>
                    <div>
                        <span className="text-sm font-bold text-slate-500 block">Sotuv Summasi</span>
                        <span className="text-xl font-bold text-slate-800">{stats.totalSales.toLocaleString()} <span className="text-xs text-slate-400 font-normal">UZS</span></span>
                    </div>
                </div>
            </div>

            {/* Action Bar with Search */}
            <div className="flex flex-col md:flex-row justify-between gap-4 mb-6">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                    <input
                        type="text"
                        placeholder="Qidiruv..."
                        className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-slate-700"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <div className="flex gap-3">
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".csv" className="hidden" />
                    <button onClick={handleImportClick} disabled={isImporting} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition disabled:opacity-50">
                        {isImporting ? <Loader2 size={18} className="animate-spin"/> : <Upload size={18} />} 
                        {isImporting ? 'Yuklanmoqda...' : 'Import'}
                    </button>
                    <button onClick={handleExportCSV} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition">
                        <Download size={18} /> Export
                    </button>
                    <button onClick={() => handlePrintStickers(filteredProducts)} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition">
                        <Printer size={18} /> Etiketka
                    </button>
                    <button onClick={openAddModal} className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition shadow-sm">
                        <Plus size={18} /> Mahsulot Qo'shish
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                    <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                        <th className="px-6 py-4 font-semibold text-slate-600">Mahsulot</th>
                        <th className="px-6 py-4 font-semibold text-slate-600">Barkod</th>
                        <th className="px-6 py-4 font-semibold text-slate-600">Kategoriya</th>
                        <th className="px-6 py-4 font-semibold text-slate-600">Tannarx</th>
                        <th className="px-6 py-4 font-semibold text-slate-600">Narx</th>
                        <th className="px-6 py-4 font-semibold text-slate-600">Zaxira</th>
                        <th className="px-6 py-4 font-semibold text-slate-600 text-right">Amallar</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {paginatedProducts.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                                    <Search size={48} className="mx-auto mb-3 opacity-20"/>
                                    <p>Hech narsa topilmadi.</p>
                                </td>
                            </tr>
                        ) : (
                            paginatedProducts.map((product) => (
                            <tr key={product.id} className="hover:bg-slate-50 transition-colors">
                                <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 bg-slate-100 rounded flex items-center justify-center text-slate-400">
                                        <Package size={20} />
                                    </div>
                                    <div>
                                    <span className="font-medium text-slate-800 block">{product.name}</span>
                                    <span className="text-xs text-slate-400">{product.color} / {product.size}</span>
                                    </div>
                                </div>
                                </td>
                                <td className="px-6 py-4 font-mono text-sm text-slate-500">
                                {product.barcode || '-'}
                                </td>
                                <td className="px-6 py-4">
                                <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-medium">
                                    {CategoryLabels[product.category]}
                                </span>
                                </td>
                                <td className="px-6 py-4 font-medium text-slate-500">
                                    {product.costPrice.toLocaleString()}
                                </td>
                                <td className="px-6 py-4 font-medium text-slate-800">
                                    {product.price.toLocaleString()}
                                </td>
                                <td className="px-6 py-4">
                                <span className={`font-medium ${product.stock < 10 ? 'text-red-500' : 'text-green-600'}`}>
                                    {product.stock}
                                </span>
                                </td>
                                <td className="px-6 py-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                    <button
                                        onClick={() => handlePrintStickers([product])}
                                        className="p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                                        title="Print Label"
                                    >
                                        <Printer size={18} />
                                    </button>
                                    <button 
                                    onClick={() => openEditModal(product)} 
                                    className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                                    title="Edit"
                                    >
                                    <Edit2 size={18} />
                                    </button>
                                    <button 
                                    onClick={() => initiateDeleteProduct(product.id)}
                                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                    title="Delete"
                                    >
                                    <Trash size={18} />
                                    </button>
                                </div>
                                </td>
                            </tr>
                            ))
                        )}
                    </tbody>
                    </table>
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50">
                        <span className="text-sm text-slate-500">
                            Sahifa {currentPage} / {totalPages} ({filteredProducts.length} ta mahsulot)
                        </span>
                        <div className="flex gap-2">
                            <button 
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                                className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <ChevronLeft size={16} />
                            </button>
                            <button 
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages}
                                className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </>
      ) : (
        <div className="space-y-6">
            {importBatches.length === 0 ? (
                 <div className="text-center py-12 text-slate-400 bg-white rounded-2xl border border-slate-200 border-dashed">
                    <History size={48} className="mx-auto mb-3 opacity-20"/>
                    <p>Import tarixi topilmadi.</p>
                 </div>
            ) : (
                importBatches.map(batch => (
                    <div key={batch.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 relative group">
                        
                        {/* Delete Batch Button */}
                        <button 
                            onClick={() => initiateDeleteImport(batch.id)}
                            className="absolute top-4 right-4 p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                            title="Delete Import Record"
                        >
                            <Trash size={18} />
                        </button>

                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4 pr-10">
                            <div>
                                <div className="flex items-center gap-3 mb-1">
                                    <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg font-mono text-sm font-bold">
                                        {batch.id}
                                    </span>
                                    <span className="text-slate-500 text-sm">{new Date(batch.date).toLocaleString()}</span>
                                </div>
                                <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                                    <Package size={20} className="text-indigo-500"/> 
                                    {batch.productCount} ta mahsulot import qilindi
                                </h3>
                            </div>
                            <button 
                                onClick={() => handlePrintStickers(batch.products)}
                                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition shadow-sm"
                            >
                                <Printer size={18} />
                                Barchasini Chop Etish
                            </button>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 pt-4">
                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                                <span className="text-slate-500 text-sm block mb-1">Jami Tannarx</span>
                                <span className="text-xl font-bold text-slate-700">{batch.totalCost.toLocaleString()} UZS</span>
                            </div>
                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                                <span className="text-slate-500 text-sm block mb-1">Sotuv Qiymati</span>
                                <span className="text-xl font-bold text-indigo-600">{batch.totalSelling.toLocaleString()} UZS</span>
                            </div>
                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                                <span className="text-slate-500 text-sm block mb-1">Marja (Foyda)</span>
                                <span className="text-xl font-bold text-green-600">+{batch.margin.toLocaleString()} UZS</span>
                            </div>
                        </div>
                    </div>
                ))
            )}
        </div>
      )}

      {/* --- CONFIRMATION MODAL --- */}
      {deleteTarget && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-scale-up">
                  {isDeleting ? (
                      <div className="py-8 flex flex-col items-center justify-center text-center">
                          <Loader2 size={40} className="text-red-500 animate-spin mb-4" />
                          <h3 className="text-lg font-bold text-slate-800">O'chirilmoqda...</h3>
                          <p className="text-sm text-slate-400">Iltimos kuting.</p>
                      </div>
                  ) : (
                      <>
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-3 bg-red-50 text-red-500 rounded-full">
                                <AlertTriangle size={24} />
                            </div>
                            <h3 className="text-xl font-bold text-slate-800">O'chirishni tasdiqlaysizmi?</h3>
                        </div>
                        <p className="text-slate-500 mb-6">
                            Siz haqiqatan ham ushbu {deleteTarget.type === 'PRODUCT' ? 'mahsulotni' : 'import tarixini'} o'chirmoqchimisiz? Bu amalni ortga qaytarib bo'lmaydi.
                        </p>
                        <div className="flex gap-3">
                            <button 
                                onClick={() => setDeleteTarget(null)}
                                className="flex-1 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors"
                            >
                                Bekor qilish
                            </button>
                            <button 
                                onClick={confirmDelete}
                                className="flex-1 py-3 bg-red-500 text-white font-bold rounded-xl hover:bg-red-600 transition-colors shadow-lg shadow-red-200"
                            >
                                O'chirish
                            </button>
                        </div>
                      </>
                  )}
              </div>
          </div>
      )}

      {/* Success Toast */}
      {deleteSuccessMsg && (
          <div className="fixed bottom-6 right-6 bg-slate-800 text-white px-6 py-3 rounded-xl shadow-2xl flex items-center gap-2 z-[70] animate-fade-in">
              <span className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center text-[10px] font-bold">✓</span>
              {deleteSuccessMsg}
          </div>
      )}

      {/* Edit/Add Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 overflow-y-auto py-10">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-2xl animate-fade-in m-4">
            <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
              <h3 className="text-xl font-bold text-slate-800">
                {editingProduct ? 'Mahsulotni Tahrirlash' : 'Yangi Mahsulot Qo\'shish'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={24} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Mahsulot Nomi</label>
                <input 
                  required
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              
               <div>
                <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-2">
                   <ScanLine size={14}/> Barkod (Skaner yoki Qo'lda)
                </label>
                <input 
                  type="text" 
                  value={formData.barcode}
                  onChange={e => setFormData({...formData, barcode: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none font-mono"
                  placeholder="masalan: 9780201379621"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Kategoriya</label>
                  <select 
                    value={formData.category}
                    onChange={e => setFormData({...formData, category: e.target.value as Category})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                  >
                    {Object.values(Category).map(c => <option key={c} value={c}>{CategoryLabels[c]}</option>)}
                  </select>
                </div>
                <div>
                   {/* Placeholder for alignment */}
                </div>
              </div>

               <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tannarx</label>
                  <input 
                    required
                    type="number" 
                    step="100"
                    value={formData.costPrice}
                    onChange={e => setFormData({...formData, costPrice: parseFloat(e.target.value)})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                    placeholder="Cost"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Sotuv Narxi</label>
                  <input 
                    required
                    type="number" 
                    step="100"
                    value={formData.price}
                    onChange={e => setFormData({...formData, price: parseFloat(e.target.value)})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">O'lcham (Size)</label>
                  <input 
                    type="text" 
                    value={formData.size}
                    onChange={e => setFormData({...formData, size: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Rang</label>
                  <input 
                    type="text" 
                    value={formData.color}
                    onChange={e => setFormData({...formData, color: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Zaxira Soni</label>
                  <input 
                    required
                    type="number" 
                    value={formData.stock}
                    onChange={e => setFormData({...formData, stock: parseInt(e.target.value)})}
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Bekor qilish
                </button>
                <button 
                  type="submit" 
                  className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow-lg shadow-indigo-200"
                >
                  <Save size={18} />
                  Saqlash
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;