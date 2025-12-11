import React, { useState, useMemo } from 'react';
import { Sale } from '../types';
import { Search, Filter, Printer, Download, ChevronRight, FileSpreadsheet, Calendar, CreditCard, Banknote, X, Receipt } from 'lucide-react';

interface HistoryProps {
  sales: Sale[];
  onPrintReceipt: (sale: Sale) => void;
}

const History: React.FC<HistoryProps> = ({ sales, onPrintReceipt }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState<string>(new Date().toISOString().split('T')[0]);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

  // --- Filtering ---
  const filteredSales = useMemo(() => {
    return sales.filter(s => {
      const matchesSearch = s.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            s.total.toString().includes(searchTerm);
      
      const saleDate = new Date(s.date).toISOString().split('T')[0];
      const matchesDate = !dateFilter || saleDate === dateFilter;

      return matchesSearch && matchesDate;
    });
  }, [sales, searchTerm, dateFilter]);

  // --- Statistics Calculation ---
  const stats = useMemo(() => {
    const data = {
        totalTx: filteredSales.length,
        totalItems: 0,
        returnsCount: 0,
        returnsSum: 0,
        totalSum: 0,
        cashSum: 0,
        cardSum: 0,
    };

    filteredSales.forEach(sale => {
        const itemCount = sale.items.reduce((acc, item) => acc + item.quantity, 0);
        
        if (sale.type === 'RETURN') {
            data.returnsCount += 1;
            data.returnsSum += Math.abs(sale.total);
            data.totalItems -= itemCount; 
        } else {
            data.totalItems += itemCount;
        }

        data.totalSum += sale.total;

        if (sale.paymentMethod === 'Cash') data.cashSum += sale.total;
        else data.cardSum += sale.total;
    });

    return data;
  }, [filteredSales]);

  const handleExportCSV = () => {
    if (sales.length === 0) return;
    
    const headers = ["Sale ID", "Type", "Date", "Payment Method", "Items", "Total"];
    const rows = sales.map(sale => {
      const itemDetails = sale.items.map(i => `${i.name} (${i.quantity})`).join("; ");
      return [
        sale.id,
        sale.type,
        new Date(sale.date).toLocaleString(),
        sale.paymentMethod,
        `"${itemDetails}"`,
        sale.total
      ].join(",");
    });

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `sales_history_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintSummaryReport = () => {
    const printWindow = window.open('', '', 'width=800,height=600');
    if (!printWindow) return;

    const rows = filteredSales.map(sale => `
        <tr>
            <td>${new Date(sale.date).toLocaleTimeString()}</td>
            <td>${sale.id} <br/> <span style="font-size:10px; color:#666">${sale.type}</span></td>
            <td>${sale.paymentMethod === 'Cash' ? 'Naqd' : 'Karta'}</td>
            <td style="text-align:right; font-weight:bold;">${sale.total.toLocaleString()}</td>
        </tr>
    `).join('');

    const html = `
        <html>
            <head>
                <title>Tarixiy Hisobot - ${dateFilter}</title>
                <style>
                    body { font-family: sans-serif; padding: 20px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                    th, td { border-bottom: 1px solid #ddd; padding: 8px; text-align: left; }
                    th { background: #f0f0f0; }
                    .header { margin-bottom: 20px; text-align: center; }
                    .stats { display: flex; justify-content: space-around; margin-bottom: 20px; border: 1px solid #ccc; padding: 10px; border-radius: 8px; }
                    .stat-box { text-align: center; }
                    .stat-val { font-size: 18px; font-weight: bold; }
                    .stat-label { font-size: 12px; color: #666; text-transform: uppercase; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h2>Savdo Tarixi Hisoboti</h2>
                    <p>Sana: ${dateFilter || 'Barchasi'}</p>
                </div>
                
                <div class="stats">
                    <div class="stat-box">
                        <div class="stat-label">Tranzaksiyalar</div>
                        <div class="stat-val">${stats.totalTx}</div>
                    </div>
                    <div class="stat-box">
                        <div class="stat-label">Jami Tushum</div>
                        <div class="stat-val">${stats.totalSum.toLocaleString()}</div>
                    </div>
                    <div class="stat-box">
                        <div class="stat-label">Naqd</div>
                        <div class="stat-val">${stats.cashSum.toLocaleString()}</div>
                    </div>
                    <div class="stat-box">
                        <div class="stat-label">Karta</div>
                        <div class="stat-val">${stats.cardSum.toLocaleString()}</div>
                    </div>
                </div>

                <table>
                    <thead>
                        <tr>
                            <th>Vaqt</th>
                            <th>ID</th>
                            <th>Usul</th>
                            <th style="text-align:right">Jami</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows}
                    </tbody>
                </table>
                <script>window.onload = function() { window.print(); }</script>
            </body>
        </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  return (
    <div className="flex flex-col md:flex-row h-full bg-slate-50 overflow-hidden font-sans relative">
      
      {/* --- LEFT: MAIN CONTENT --- */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        
        {/* Header */}
        <div className="px-8 py-6 flex flex-wrap items-center gap-4">
            <h2 className="text-3xl font-bold text-slate-900">Barcha Savdolar</h2>
            <div className="bg-blue-100 text-blue-600 px-3 py-1 rounded-full font-bold text-sm">
                {stats.totalTx}
            </div>
            
            <div className="ml-auto flex items-center gap-2">
                <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex items-center gap-2 shadow-sm">
                    <Calendar size={16} className="text-slate-400" />
                    <input 
                        type="date" 
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value)}
                        className="text-sm font-medium text-slate-600 outline-none bg-transparent"
                    />
                </div>
            </div>
        </div>

        {/* Search Bar */}
        <div className="px-8 mb-6">
            <div className="bg-white p-2 rounded-xl flex items-center gap-2 shadow-sm border border-slate-200">
                <div className="pl-3 text-slate-400">
                    <Search size={20} />
                </div>
                <input 
                    type="text" 
                    placeholder="ID, summa..." 
                    className="flex-1 py-2 bg-transparent outline-none text-slate-700 placeholder:text-slate-400 font-medium"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
        </div>

        {/* Date Divider */}
        {dateFilter && (
            <div className="px-8 mb-4 flex justify-center">
                <span className="bg-white border border-slate-200 px-4 py-1 rounded-full text-xs font-bold text-slate-500 shadow-sm">
                    {new Date(dateFilter).toLocaleDateString()}
                </span>
            </div>
        )}

        {/* Transactions List */}
        <div className="flex-1 overflow-y-auto px-8 pb-8 space-y-3">
            {filteredSales.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                    <p>Bu sanada tranzaksiyalar topilmadi.</p>
                </div>
            ) : (
                filteredSales.map(sale => {
                    const itemCount = sale.items.reduce((a,b) => a + b.quantity, 0);
                    return (
                        <div 
                            key={sale.id} 
                            onClick={() => setSelectedSale(sale)}
                            className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between hover:shadow-md transition-all group cursor-pointer hover:border-blue-200"
                        >
                            {/* Left: Unit Badge */}
                            <div className="w-24">
                                <span className={`inline-block px-3 py-1.5 rounded-lg text-xs font-bold ${sale.type === 'RETURN' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
                                    {itemCount} dona
                                </span>
                            </div>

                            {/* Middle: ID & Date */}
                            <div className="flex-1 px-4">
                                <div className="font-bold text-slate-700 text-sm mb-1">
                                    {sale.type === 'RETURN' ? 'Qaytarish' : 'Savdo'} #{sale.id}
                                </div>
                                <div className="text-xs text-slate-400 font-medium">
                                    {new Date(sale.date).toLocaleDateString()} | {new Date(sale.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                </div>
                            </div>

                            {/* Right: Amount & Store */}
                            <div className="text-right">
                                <div className={`font-bold text-lg mb-1 ${sale.total < 0 ? 'text-slate-800' : 'text-red-500'}`}>
                                    {sale.total.toLocaleString()} UZS
                                </div>
                                <div className="flex items-center justify-end gap-2 text-xs font-bold text-slate-500">
                                    <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                                    Asosiy Kassa
                                </div>
                            </div>

                            <div className="pl-4 text-slate-300 group-hover:text-blue-500 transition-colors">
                                <ChevronRight size={20} />
                            </div>
                        </div>
                    );
                })
            )}
        </div>
      </div>

      {/* --- RIGHT: SIDEBAR STATS --- */}
      <div className="w-full md:w-[360px] bg-white border-l border-slate-200 p-6 flex flex-col gap-6 overflow-y-auto">
         
         {/* Action Buttons */}
         <button 
            onClick={handlePrintSummaryReport}
            className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
         >
             Chop etish <Printer size={16} />
         </button>
         
         <button 
            onClick={handleExportCSV}
            className="w-full py-3 bg-slate-50 text-slate-600 border border-slate-200 rounded-xl font-bold hover:bg-slate-100 transition-all flex items-center justify-center gap-2 text-sm"
         >
             <FileSpreadsheet size={16} /> CSV Eksport
         </button>

         {/* Transactions Count Card */}
         <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-5">
             <div className="flex justify-between items-start mb-2">
                 <div>
                     <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Tranzaksiyalar</div>
                     <div className="text-2xl font-black text-slate-800">{stats.totalTx} <span className="text-sm font-medium text-slate-400">ta</span></div>
                 </div>
                 <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                    <FileSpreadsheet size={20} />
                 </div>
             </div>
         </div>

         {/* Detailed Stats Grid */}
         <div className="bg-slate-50 rounded-2xl p-5 grid grid-cols-2 gap-y-6 gap-x-4">
             <div>
                 <div className="text-xs font-bold text-slate-400 mb-1">Sotildi</div>
                 <div className="text-sm font-bold text-blue-600">{stats.totalItems} dona</div>
             </div>
             <div>
                 <div className="text-xs font-bold text-slate-400 mb-1">Qaytarildi</div>
                 <div className="text-sm font-bold text-red-500">{stats.returnsCount} dona</div>
             </div>
             <div>
                 <div className="text-xs font-bold text-slate-400 mb-1">Qaytarish Summasi</div>
                 <div className="text-sm font-bold text-red-500">{stats.returnsSum.toLocaleString()} UZS</div>
             </div>
         </div>

         {/* Total Sum Card */}
         <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
             <div className="flex justify-between items-start mb-4">
                 <div>
                     <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Tranzaksiya Summasi</div>
                     <div className="text-2xl font-black text-blue-600">{stats.totalSum.toLocaleString()} UZS</div>
                 </div>
                 <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                    <Banknote size={20} />
                 </div>
             </div>
             
             <div className="space-y-3 pt-4 border-t border-slate-50">
                 <div className="flex justify-between items-center text-sm">
                     <span className="font-bold text-slate-500 flex items-center gap-2"><Banknote size={14}/> Naqd</span>
                     <span className="font-bold text-slate-700">{stats.cashSum.toLocaleString()} UZS</span>
                 </div>
                 <div className="flex justify-between items-center text-sm">
                     <span className="font-bold text-slate-500 flex items-center gap-2"><CreditCard size={14}/> Karta</span>
                     <span className="font-bold text-slate-700">{stats.cardSum.toLocaleString()} UZS</span>
                 </div>
             </div>
         </div>
      </div>

      {/* Transaction Detail Modal */}
      {selectedSale && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setSelectedSale(null)}>
            <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-fade-in" onClick={e => e.stopPropagation()}>
                <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <div>
                        <h3 className="text-xl font-bold text-slate-800">Tafsilotlar</h3>
                        <p className="text-xs text-slate-500">Tranzaksiya #{selectedSale.id}</p>
                    </div>
                    <button onClick={() => setSelectedSale(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X size={20} /></button>
                </div>
                
                <div className="p-6 max-h-[60vh] overflow-y-auto">
                    <div className="space-y-4">
                        {selectedSale.items.map((item, idx) => (
                            <div key={idx} className="flex justify-between items-center border-b border-slate-50 pb-2">
                                <div>
                                    <div className="font-bold text-slate-700">{item.name}</div>
                                    <div className="text-xs text-slate-400">{item.quantity} x {item.price.toLocaleString()}</div>
                                </div>
                                <div className="font-bold text-slate-800">
                                    {(item.quantity * item.price).toLocaleString()}
                                </div>
                            </div>
                        ))}
                    </div>
                    
                    <div className="mt-6 pt-4 border-t border-dashed border-slate-200 space-y-2">
                        <div className="flex justify-between text-sm">
                            <span className="text-slate-500">Oraliq Jami</span>
                            <span className="font-bold text-slate-700">{Math.abs(selectedSale.subtotal).toLocaleString()}</span>
                        </div>
                        {selectedSale.discount > 0 && (
                            <div className="flex justify-between text-sm text-green-600">
                                <span>Chegirma</span>
                                <span>{selectedSale.discount}%</span>
                            </div>
                        )}
                        <div className="flex justify-between text-xl font-black text-slate-800 mt-2">
                            <span>Jami</span>
                            <span>{Math.abs(selectedSale.total).toLocaleString()} UZS</span>
                        </div>
                         <div className="flex justify-between text-sm text-slate-500 mt-1">
                            <span>To'lov</span>
                            <span>{selectedSale.paymentMethod === 'Cash' ? 'Naqd' : 'Karta'}</span>
                        </div>
                    </div>
                </div>

                <div className="p-6 bg-slate-50 border-t border-slate-100">
                    <button 
                        onClick={() => {
                            onPrintReceipt(selectedSale);
                        }}
                        className="w-full py-3 bg-slate-800 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-900 transition-all shadow-lg shadow-slate-200"
                    >
                        <Receipt size={18} /> Chekni Qayta Chop Etish
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default History;