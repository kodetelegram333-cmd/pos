import React, { useEffect, useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Sale, CartItem, Expense } from '../types';
import { generateDailyInsight } from '../services/geminiService';
import { Sparkles, TrendingUp, DollarSign, ShoppingBag, Calendar, CreditCard, Banknote, Filter, FileText, ArrowDown, ArrowUp, AlertCircle, Search, Printer, PieChart, TrendingDown } from 'lucide-react';

interface DashboardProps {
  sales: Sale[];
  expenses?: Expense[];
}

const Dashboard: React.FC<DashboardProps> = ({ sales, expenses = [] }) => {
  const [insight, setInsight] = useState<string>('');
  const [isLoadingInsight, setIsLoadingInsight] = useState(false);
  const [filterPeriod, setFilterPeriod] = useState<'TODAY' | 'WEEK' | 'MONTH' | 'YEAR' | 'ALL'>('ALL');
  
  // Daily Report State
  const [reportDate, setReportDate] = useState<string>(new Date().toISOString().split('T')[0]);

  // --- Global Stats Calculation ---
  const totalRevenue = sales.reduce((acc, curr) => acc + curr.total, 0);
  
  const totalItemsSold = sales.reduce((acc, curr) => {
      const itemsCount = curr.items.reduce((sum, item) => sum + item.quantity, 0);
      return curr.type === 'RETURN' ? acc - itemsCount : acc + itemsCount;
  }, 0);
  
  const salesCount = sales.filter(s => s.type === 'SALE').length;
  const averageOrderValue = salesCount > 0 ? totalRevenue / salesCount : 0;

  // --- Hourly Chart Data (Today) ---
  const salesByHour = sales.reduce((acc, curr) => {
    if (new Date(curr.date).toDateString() === new Date().toDateString()) {
      const hour = new Date(curr.date).getHours();
      const existing = acc.find(item => item.hour === hour);
      if (existing) {
        existing.amount += curr.total;
      } else {
        acc.push({ hour, amount: curr.total });
      }
    }
    return acc;
  }, [] as { hour: number; amount: number }[]).sort((a, b) => a.hour - b.hour);

  const formatHour = (hour: number) => {
    return hour > 12 ? `${hour - 12} PM` : `${hour === 0 ? 12 : hour} AM`;
  };

  const hourlyChartData = salesByHour.map(d => ({ ...d, label: formatHour(d.hour) }));

  // --- Daily Sales List (Bottom Table) Logic ---
  const filteredSales = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart);
    weekStart.setDate(now.getDate() - now.getDay());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const yearStart = new Date(now.getFullYear(), 0, 1);

    return sales.filter(s => {
        const d = new Date(s.date);
        switch(filterPeriod) {
            case 'TODAY': return d >= todayStart;
            case 'WEEK': return d >= weekStart;
            case 'MONTH': return d >= monthStart;
            case 'YEAR': return d >= yearStart;
            default: return true;
        }
    });
  }, [sales, filterPeriod]);

  // Aggregate stats for the period filter table
  const periodStats = useMemo(() => {
      return filteredSales.reduce((acc, curr) => ({
          revenue: acc.revenue + curr.total,
          cash: acc.cash + (curr.paymentMethod === 'Cash' ? curr.total : 0),
          card: acc.card + (curr.paymentMethod === 'Card' ? curr.total : 0),
          count: acc.count + 1
      }), { revenue: 0, cash: 0, card: 0, count: 0 });
  }, [filteredSales]);

  // Group stats for the period list
  const dailyStatsList = useMemo(() => {
    const stats: Record<string, { dateStr: string, displayDate: string, cash: number, card: number, total: number, count: number }> = {};
    filteredSales.forEach(sale => {
      const dateObj = new Date(sale.date);
      const dateKey = dateObj.toLocaleDateString('en-CA'); 
      const displayDate = dateObj.toLocaleDateString('uz-UZ', { weekday: 'short', month: 'short', day: 'numeric' });

      if (!stats[dateKey]) stats[dateKey] = { dateStr: dateKey, displayDate, cash: 0, card: 0, total: 0, count: 0 };
      stats[dateKey].total += sale.total;
      stats[dateKey].count += 1;
      if (sale.paymentMethod === 'Cash') stats[dateKey].cash += sale.total;
      else stats[dateKey].card += sale.total;
    });
    return Object.values(stats).sort((a, b) => b.dateStr.localeCompare(a.dateStr));
  }, [filteredSales]);

  // --- Trend Chart Data ---
  const allDailyStats = useMemo(() => {
      const stats: Record<string, any> = {};
      sales.forEach(sale => {
        const dateKey = new Date(sale.date).toLocaleDateString('en-CA');
        const display = new Date(sale.date).toLocaleDateString('uz-UZ', { weekday: 'short' });
        if(!stats[dateKey]) stats[dateKey] = { name: display, Cash: 0, Card: 0 };
        if(sale.paymentMethod === 'Cash') stats[dateKey].Cash += sale.total;
        else stats[dateKey].Card += sale.total;
      });
      return Object.values(stats).slice(-7);
  }, [sales]);

  // --- DETAILED REPORT & ACCOUNTING LOGIC ---
  const reportData = useMemo(() => {
    // Filter sales for the specific `reportDate`
    const dayTransactions = sales.filter(s => {
        const d = new Date(s.date);
        const reportD = new Date(reportDate);
        return d.getDate() === reportD.getDate() && 
               d.getMonth() === reportD.getMonth() && 
               d.getFullYear() === reportD.getFullYear();
    });

    // Filter expenses for the specific `reportDate`
    const dayExpenses = expenses.filter(e => {
        return e.date === reportDate;
    });

    const summary = {
        grossSales: 0,
        returns: 0,
        netRevenue: 0,
        cash: 0,
        card: 0,
        totalCostOfGoods: 0,
        totalExpenses: 0,
        netProfit: 0,
        transactions: dayTransactions.length
    };

    const soldProducts: Record<string, { name: string, qty: number, revenue: number, cost: number, category: string }> = {};
    const returnedProducts: Record<string, { name: string, qty: number, refund: number }> = {};

    // Process Expenses
    summary.totalExpenses = dayExpenses.reduce((sum, e) => sum + e.amount, 0);

    dayTransactions.forEach(sale => {
        // Summary Math
        if (sale.type === 'SALE') {
            summary.grossSales += sale.total;
            
            // Calculate Cost of Goods Sold for this sale
            const saleCost = sale.items.reduce((sum, item) => sum + ((item.costPrice || 0) * item.quantity), 0);
            summary.totalCostOfGoods += saleCost;

        } else {
            summary.returns += Math.abs(sale.total);
            const returnCost = sale.items.reduce((sum, item) => sum + ((item.costPrice || 0) * item.quantity), 0);
            summary.totalCostOfGoods -= returnCost;
        }
        
        // Net is just sum of totals (returns are negative)
        summary.netRevenue += sale.total;

        if (sale.paymentMethod === 'Cash') summary.cash += sale.total;
        else summary.card += sale.total;

        // Product Breakdown
        sale.items.forEach(item => {
            if (sale.type === 'SALE') {
                if (!soldProducts[item.id]) {
                    soldProducts[item.id] = { name: item.name, qty: 0, revenue: 0, cost: 0, category: item.category };
                }
                soldProducts[item.id].qty += item.quantity;
                soldProducts[item.id].revenue += (item.price * item.quantity);
                soldProducts[item.id].cost += ((item.costPrice || 0) * item.quantity);
            } else {
                if (!returnedProducts[item.id]) {
                    returnedProducts[item.id] = { name: item.name, qty: 0, refund: 0 };
                }
                returnedProducts[item.id].qty += item.quantity;
                returnedProducts[item.id].refund += (item.price * item.quantity);
            }
        });
    });

    summary.netProfit = summary.netRevenue - summary.totalCostOfGoods - summary.totalExpenses;

    return {
        transactions: dayTransactions.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
        expenses: dayExpenses,
        summary,
        soldList: Object.values(soldProducts).sort((a, b) => b.revenue - a.revenue),
        returnList: Object.values(returnedProducts)
    };

  }, [sales, expenses, reportDate]);

  useEffect(() => {
    let isMounted = true;
    const fetchInsight = async () => {
      setIsLoadingInsight(true);
      const salesOnly = sales.filter(s => s.type === 'SALE');
      const text = await generateDailyInsight(salesOnly);
      if (isMounted) {
        setInsight(text);
        setIsLoadingInsight(false);
      }
    };
    if (sales.length > 0) fetchInsight();
    else setInsight("Sotuvni boshlang, sun'iy intellekt tahlili shu yerda chiqadi.");
    return () => { isMounted = false; };
  }, [sales.length]);

  const handlePrintReport = () => {
    const printWindow = window.open('', '', 'width=800,height=600');
    if (!printWindow) return;

    const [y, m, d] = reportDate.split('-').map(Number);
    const dateStr = new Date(y, m - 1, d).toLocaleDateString('uz-UZ', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

    const soldRows = reportData.soldList.map(item => `
        <tr>
            <td>${item.name} <br/><small style="color:#666">${item.category}</small></td>
            <td style="text-align:right">${item.qty}</td>
            <td style="text-align:right">${item.revenue.toLocaleString()}</td>
            <td style="text-align:right; color: #059669">+${(item.revenue - item.cost).toLocaleString()}</td>
        </tr>
    `).join('');

    const expenseRows = reportData.expenses.map(exp => `
        <tr>
            <td>${exp.category}</td>
            <td>${exp.description || '-'}</td>
            <td style="text-align:right; color: red;">-${exp.amount.toLocaleString()}</td>
        </tr>
    `).join('');

    const htmlContent = `
      <html>
        <head>
          <title>Kunlik Hisobot (Z-Report) - ${dateStr}</title>
          <style>
            body { font-family: 'Segoe UI', sans-serif; padding: 40px; color: #333; max-width: 800px; margin: 0 auto; }
            h1 { margin-bottom: 5px; font-size: 24px; color: #1e293b; }
            .meta { color: #64748b; font-size: 14px; margin-bottom: 30px; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; }
            .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 40px; }
            .card { border: 1px solid #e2e8f0; padding: 15px; border-radius: 8px; background: #f8fafc; }
            .card h3 { margin: 0 0 5px 0; font-size: 12px; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px; }
            .card .val { font-size: 20px; font-weight: bold; color: #0f172a; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 30px; font-size: 14px; }
            th, td { border-bottom: 1px solid #e2e8f0; padding: 10px; text-align: left; }
            th { background: #f1f5f9; font-weight: 600; color: #475569; }
            .section-title { font-size: 16px; font-weight: bold; margin-bottom: 15px; color: #1e293b; display: flex; align-items: center; gap: 10px; }
            .print-footer { margin-top: 60px; font-size: 12px; color: #94a3b8; text-align: center; border-top: 1px dashed #e2e8f0; padding-top: 20px; }
            @media print {
                body { padding: 0; }
                .card { background: white; border: 1px solid #ccc; }
                th { background: #eee !important; -webkit-print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          <div style="display:flex; justify-content:space-between; align-items:center;">
             <h1>Kunlik Z-Hisobot</h1>
             <div style="font-weight:bold; font-size:18px;">ABR POS</div>
          </div>
          <div class="meta">
            Sana: <strong>${dateStr}</strong> <br/>
            Chop etildi: ${new Date().toLocaleString('uz-UZ')}
          </div>

          <div class="summary-grid">
            <div class="card">
                <h3>Sof Tushum</h3>
                <div class="val">${reportData.summary.netRevenue.toLocaleString()}</div>
            </div>
             <div class="card">
                <h3>Tannarx (COGS)</h3>
                <div class="val">-${reportData.summary.totalCostOfGoods.toLocaleString()}</div>
            </div>
             <div class="card">
                <h3>Xarajatlar</h3>
                <div class="val" style="color:red">-${reportData.summary.totalExpenses.toLocaleString()}</div>
            </div>
            <div class="card">
                <h3>Sof Foyda (Net)</h3>
                <div class="val" style="color: ${reportData.summary.netProfit >= 0 ? '#10b981' : '#ef4444'}">
                    ${reportData.summary.netProfit.toLocaleString()}
                </div>
            </div>
             <div class="card">
                <h3>Naqd</h3>
                <div class="val">${reportData.summary.cash.toLocaleString()}</div>
            </div>
             <div class="card">
                <h3>Karta</h3>
                <div class="val">${reportData.summary.card.toLocaleString()}</div>
            </div>
          </div>

          <div class="section-title">Sotilgan Mahsulotlar</div>
          <table>
            <thead>
                <tr>
                    <th width="40%">Mahsulot</th>
                    <th width="15%" style="text-align:right">Soni</th>
                    <th width="20%" style="text-align:right">Tushum</th>
                    <th width="25%" style="text-align:right">Foyda</th>
                </tr>
            </thead>
            <tbody>
                ${soldRows || '<tr><td colspan="4" style="text-align:center; padding: 20px; color: #94a3b8;">Sotuvlar yo\'q.</td></tr>'}
            </tbody>
          </table>
          
          ${reportData.expenses.length > 0 ? `
              <div class="section-title">Xarajatlar</div>
              <table>
                <thead>
                    <tr>
                        <th width="40%">Kategoriya</th>
                        <th width="40%">Izoh</th>
                        <th width="20%" style="text-align:right">Summa</th>
                    </tr>
                </thead>
                <tbody>
                    ${expenseRows}
                </tbody>
              </table>
          ` : ''}

          <div class="print-footer">
            Maxfiy • Ichki foydalanish uchun
          </div>

          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  return (
    <div id="dashboard-content" className="p-6 md:p-8 h-full overflow-y-auto bg-slate-50">
      <h2 className="text-3xl font-bold text-slate-800 mb-6">Statistika (Dashboard)</h2>

      {/* AI Insight Banner */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-6 text-white shadow-lg mb-8 relative overflow-hidden">
        <div className="relative z-10 flex items-start gap-4">
          <div className="bg-white/20 p-3 rounded-full backdrop-blur-sm">
            <Sparkles size={24} className="text-yellow-300" />
          </div>
          <div>
            <h3 className="font-bold text-lg mb-1">AI Biznes Tahlili</h3>
            <p className="text-indigo-100 leading-relaxed">
              {isLoadingInsight ? "Ma'lumotlar tahlil qilinmoqda..." : insight}
            </p>
          </div>
        </div>
        <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
      </div>

      {/* --- ACCOUNTING / DAILY REPORT INSPECTOR --- */}
      <div className="mb-10 bg-white rounded-2xl shadow-md border border-slate-200 overflow-hidden">
         <div className="p-6 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row justify-between md:items-center gap-4">
             <div>
                <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <PieChart className="text-green-600" /> Buxgalteriya va Hisobotlar
                </h3>
                <p className="text-sm text-slate-500 mt-1">Kunlik foyda, marja va balansni ko'rish.</p>
             </div>
             <div className="flex items-center gap-4">
                 <div className="flex items-center gap-2">
                     <label className="text-sm font-bold text-slate-700">Sana:</label>
                     <input 
                        type="date" 
                        value={reportDate} 
                        onChange={(e) => setReportDate(e.target.value)}
                        className="px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-green-500 outline-none font-medium text-slate-700"
                     />
                 </div>
                 <button 
                    onClick={handlePrintReport}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-900 transition-colors shadow-sm"
                 >
                     <Printer size={16} /> Hisobotni Chop Etish (Z-Report)
                 </button>
             </div>
         </div>

         {/* Report Body */}
         <div className="p-6">
            {/* Accounting Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <div className="p-4 rounded-xl border border-slate-200 bg-white">
                    <span className="text-xs font-bold text-slate-500 uppercase">Sof Tushum</span>
                    <div className="text-2xl font-black text-slate-800 mt-1">
                        {reportData.summary.netRevenue.toLocaleString()}
                    </div>
                </div>
                 <div className="p-4 rounded-xl border border-red-100 bg-red-50/50">
                    <span className="text-xs font-bold text-red-700 uppercase">Tannarx (COGS)</span>
                    <div className="text-2xl font-black text-red-800 mt-1">
                        -{reportData.summary.totalCostOfGoods.toLocaleString()}
                    </div>
                </div>
                <div className="p-4 rounded-xl border border-red-100 bg-red-50/50">
                    <span className="text-xs font-bold text-red-700 uppercase">Xarajatlar (Exp)</span>
                    <div className="text-2xl font-black text-red-800 mt-1">
                        -{reportData.summary.totalExpenses.toLocaleString()}
                    </div>
                </div>
                <div className="p-4 rounded-xl border border-green-100 bg-green-50 shadow-sm">
                    <span className="text-xs font-bold text-green-700 uppercase flex items-center gap-2">
                        <TrendingUp size={14}/> Sof Foyda (Net)
                    </span>
                    <div className="text-3xl font-black text-green-700 mt-1">
                        {reportData.summary.netProfit.toLocaleString()}
                    </div>
                </div>
            </div>

            {/* Split View: Products vs Logs */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* Left Column: Sales History */}
                <div className="border border-slate-200 rounded-xl overflow-hidden flex flex-col h-full max-h-[600px]">
                     <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 font-bold text-slate-700">
                        Tranzaksiyalar ({reportData.transactions.length})
                     </div>
                     <div className="flex-1 overflow-y-auto p-0">
                        {reportData.transactions.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-slate-400 p-8">
                                <p>Bu sanada tranzaksiyalar mavjud emas.</p>
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100">
                                {reportData.transactions.map(sale => (
                                    <div key={sale.id} className="p-4 hover:bg-slate-50 transition-colors flex justify-between items-center">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className={`text-xs font-bold px-2 py-0.5 rounded ${sale.type === 'RETURN' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                                    {sale.type === 'RETURN' ? 'QAYTARISH' : 'SAVDO'}
                                                </span>
                                                <span className="font-mono text-sm font-medium text-slate-700">#{sale.id}</span>
                                            </div>
                                            <p className="text-xs text-slate-400 mt-1">{new Date(sale.date).toLocaleTimeString()} • {sale.paymentMethod === 'Cash' ? 'Naqd' : 'Karta'}</p>
                                        </div>
                                        <div className="text-right">
                                            <span className={`font-bold block ${sale.total < 0 ? 'text-red-600' : 'text-slate-800'}`}>
                                                {sale.total.toLocaleString()}
                                            </span>
                                            <span className="text-xs text-slate-400">{sale.items.reduce((a,b)=>a+b.quantity,0)} ta</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                     </div>
                </div>

                {/* Right Column: Profitability Table */}
                <div className="border border-slate-200 rounded-xl overflow-hidden flex flex-col h-full max-h-[600px]">
                     <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 font-bold text-slate-700 flex justify-between">
                        <span>Mahsulot Samaradorligi</span>
                        <span className="text-xs bg-slate-200 px-2 py-1 rounded text-slate-600">{reportData.soldList.length} xil</span>
                     </div>
                     <div className="flex-1 overflow-y-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-slate-500 uppercase bg-white border-b border-slate-100 sticky top-0 z-10">
                                <tr>
                                    <th className="px-4 py-2">Mahsulot</th>
                                    <th className="px-4 py-2 text-right">Tushum</th>
                                    <th className="px-4 py-2 text-right">Foyda</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {reportData.soldList.length === 0 ? (
                                    <tr><td colSpan={3} className="px-4 py-8 text-center text-slate-400">Sotuvlar yo'q.</td></tr>
                                ) : (
                                    reportData.soldList.map((p, idx) => {
                                        const profit = p.revenue - p.cost;
                                        return (
                                            <tr key={idx} className="hover:bg-slate-50">
                                                <td className="px-4 py-2 font-medium text-slate-700">
                                                    {p.name}
                                                    <span className="block text-[10px] text-slate-400">Soni: {p.qty}</span>
                                                </td>
                                                <td className="px-4 py-2 text-right text-slate-600">{p.revenue.toLocaleString()}</td>
                                                <td className={`px-4 py-2 text-right font-bold ${profit >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                                                    {profit >= 0 ? '+' : ''}{profit.toLocaleString()}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                     </div>
                </div>

            </div>
            
            {/* Daily Expenses List */}
            {reportData.expenses.length > 0 && (
                <div className="mt-8 border border-slate-200 rounded-xl overflow-hidden">
                    <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 font-bold text-slate-700 flex justify-between items-center">
                        <span className="flex items-center gap-2"><TrendingDown size={16} className="text-red-500"/> Kunlik Xarajatlar</span>
                        <span className="text-red-600 font-black">{reportData.summary.totalExpenses.toLocaleString()} UZS</span>
                    </div>
                    <div className="p-4 bg-white">
                         <div className="space-y-2">
                             {reportData.expenses.map(exp => (
                                 <div key={exp.id} className="flex justify-between items-center p-2 hover:bg-slate-50 rounded-lg">
                                     <div>
                                         <span className="text-sm font-bold text-slate-700 block">{exp.category}</span>
                                         <span className="text-xs text-slate-400">{exp.description || '-'}</span>
                                     </div>
                                     <div className="text-red-600 font-bold">-{exp.amount.toLocaleString()}</div>
                                 </div>
                             ))}
                         </div>
                    </div>
                </div>
            )}
         </div>
      </div>

      {/* Stats Cards (Global Context) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-500 font-medium">Jami Tushum</span>
            <div className="p-2 bg-green-100 text-green-600 rounded-lg">
              <DollarSign size={20} />
            </div>
          </div>
          <span className="text-3xl font-bold text-slate-800">{totalRevenue.toLocaleString()} UZS</span>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-500 font-medium">Jami Buyurtmalar</span>
            <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
              <ShoppingBag size={20} />
            </div>
          </div>
          <span className="text-3xl font-bold text-slate-800">{salesCount}</span>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <span className="text-slate-500 font-medium">O'rtacha Chek</span>
            <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
              <TrendingUp size={20} />
            </div>
          </div>
          <span className="text-3xl font-bold text-slate-800">{averageOrderValue.toLocaleString()} UZS</span>
        </div>
      </div>

      {/* Historical Ledger Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-8">
        
        {/* Header & Controls */}
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
                <Calendar className="text-indigo-600" />
                <h3 className="text-xl font-bold text-slate-800">Tarixiy Hisobot</h3>
            </div>
            
            <div className="flex bg-slate-100 p-1 rounded-lg overflow-x-auto">
               {[
                 { id: 'TODAY', label: 'Bugun' },
                 { id: 'WEEK', label: 'Hafta' },
                 { id: 'MONTH', label: 'Oy' },
                 { id: 'YEAR', label: 'Yil' },
                 { id: 'ALL', label: 'Barchasi' }
               ].map(period => (
                 <button
                    key={period.id}
                    onClick={() => setFilterPeriod(period.id as any)}
                    className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all whitespace-nowrap ${
                      filterPeriod === period.id 
                        ? 'bg-white text-indigo-600 shadow-sm' 
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                 >
                   {period.label}
                 </button>
               ))}
            </div>
        </div>
        
        {/* Period Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-0 divide-x divide-y md:divide-y-0 divide-slate-100 border-b border-slate-100 bg-slate-50/50">
            <div className="p-4 text-center">
                 <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Davr Tushumi</span>
                 <span className="text-2xl font-black text-slate-800">{periodStats.revenue.toLocaleString()}</span>
            </div>
            <div className="p-4 text-center">
                 <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Naqd</span>
                 <span className="text-2xl font-black text-green-600">{periodStats.cash.toLocaleString()}</span>
            </div>
            <div className="p-4 text-center">
                 <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Karta</span>
                 <span className="text-2xl font-black text-indigo-600">{periodStats.card.toLocaleString()}</span>
            </div>
             <div className="p-4 text-center">
                 <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Buyurtmalar</span>
                 <span className="text-2xl font-black text-slate-600">{periodStats.count}</span>
            </div>
        </div>

        {/* Sales Table */}
        <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                        <th className="px-6 py-4 font-semibold text-slate-600">Sana</th>
                        <th className="px-6 py-4 font-semibold text-slate-600">Soni</th>
                        <th className="px-6 py-4 font-semibold text-slate-600 text-green-700">Naqd</th>
                        <th className="px-6 py-4 font-semibold text-slate-600 text-indigo-700">Karta</th>
                        <th className="px-6 py-4 font-semibold text-slate-600 text-right">Jami</th>
                        <th className="px-6 py-4 font-semibold text-slate-600 text-right">Amal</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {dailyStatsList.length === 0 ? (
                        <tr>
                            <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                                <Filter size={48} className="mx-auto mb-3 opacity-20"/>
                                <p>Bu davr uchun ma'lumot yo'q.</p>
                            </td>
                        </tr>
                    ) : (
                        dailyStatsList.map((day) => (
                            <tr key={day.dateStr} className="hover:bg-slate-50 transition-colors">
                                <td className="px-6 py-4">
                                    <span className="font-medium text-slate-800">{day.displayDate}</span>
                                </td>
                                <td className="px-6 py-4 text-slate-600">
                                    {day.count}
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2 text-green-700 font-medium">
                                        <Banknote size={16} />
                                        {day.cash.toLocaleString()}
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2 text-indigo-700 font-medium">
                                        <CreditCard size={16} />
                                        {day.card.toLocaleString()}
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <span className="font-bold text-slate-900 text-lg">{day.total.toLocaleString()}</span>
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <button 
                                        onClick={() => {
                                            setReportDate(day.dateStr);
                                            // Scroll to top to see the report inspector (targeted by ID)
                                            document.getElementById('dashboard-content')?.scrollTo({ top: 0, behavior: 'smooth' });
                                        }}
                                        className="text-indigo-600 hover:text-indigo-800 text-sm font-bold flex items-center gap-1 justify-end ml-auto"
                                    >
                                        <Search size={16}/> Ko'rish
                                    </button>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;