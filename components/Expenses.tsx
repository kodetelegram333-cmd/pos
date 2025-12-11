import React, { useState, useMemo } from 'react';
import { Expense } from '../types';
import { Plus, Trash2, Calendar, TrendingDown, Wallet, DollarSign, X, Save, Search, Filter } from 'lucide-react';

interface ExpensesProps {
  expenses: Expense[];
  onAddExpense: (expense: Expense) => void;
  onDeleteExpense: (id: string) => void;
}

const EXPENSE_CATEGORIES = [
  { id: 'Rent', label: 'Ijara (Rent)' },
  { id: 'Salary', label: 'Ish haqi (Salary)' },
  { id: 'Utilities', label: 'Kommunal (Utilities)' },
  { id: 'Transport', label: 'Transport' },
  { id: 'Food', label: 'Oziq-ovqat' },
  { id: 'Tax', label: 'Soliq (Tax)' },
  { id: 'Other', label: 'Boshqa (Other)' },
];

const Expenses: React.FC<ExpensesProps> = ({ expenses, onAddExpense, onDeleteExpense }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState<string>(new Date().toISOString().split('T')[0]);
  const [viewPeriod, setViewPeriod] = useState<'DAY' | 'MONTH'>('MONTH');

  const [formData, setFormData] = useState<Omit<Expense, 'id'>>({
    amount: 0,
    category: 'Other',
    description: '',
    date: new Date().toISOString().split('T')[0] // Default to today
  });

  // Filter Logic
  const filteredExpenses = useMemo(() => {
    return expenses.filter(exp => {
      const matchesSearch = exp.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            exp.amount.toString().includes(searchTerm);
      
      const expDate = new Date(exp.date);
      const filterDate = new Date(dateFilter);
      
      let matchesDate = true;
      if (viewPeriod === 'DAY') {
          matchesDate = expDate.toISOString().split('T')[0] === dateFilter;
      } else {
          matchesDate = expDate.getMonth() === filterDate.getMonth() && 
                        expDate.getFullYear() === filterDate.getFullYear();
      }

      return matchesSearch && matchesDate;
    }).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [expenses, searchTerm, dateFilter, viewPeriod]);

  // Stats
  const stats = useMemo(() => {
    return filteredExpenses.reduce((acc, curr) => ({
      total: acc.total + curr.amount,
      count: acc.count + 1
    }), { total: 0, count: 0 });
  }, [filteredExpenses]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddExpense({
      id: Math.random().toString(36).substr(2, 9),
      ...formData,
      amount: Number(formData.amount)
    });
    setIsModalOpen(false);
    setFormData({
        amount: 0,
        category: 'Other',
        description: '',
        date: new Date().toISOString().split('T')[0]
    });
  };

  return (
    <div className="p-6 md:p-8 h-full overflow-y-auto bg-slate-50 relative">
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
            <h2 className="text-3xl font-bold text-slate-800">Xarajatlar (Expenses)</h2>
            <p className="text-slate-500 text-sm mt-1">Do'kon xarajatlarini nazorat qiling</p>
        </div>
        <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 shadow-lg shadow-red-200 transition-all active:scale-95"
        >
            <Plus size={20} /> Xarajat Qo'shish
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col relative overflow-hidden">
            <div className="flex justify-between items-start mb-4">
                <div className="z-10">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                        {viewPeriod === 'MONTH' ? 'Oylik Xarajat' : 'Kunlik Xarajat'}
                    </span>
                    <span className="text-3xl font-black text-slate-800">{stats.total.toLocaleString()} UZS</span>
                </div>
                <div className="p-3 bg-red-50 text-red-600 rounded-xl z-10">
                    <TrendingDown size={24} />
                </div>
            </div>
            <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-red-50 rounded-full z-0"></div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Tranzaksiyalar</span>
                    <span className="text-3xl font-black text-slate-800">{stats.count}</span>
                </div>
                <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                    <Wallet size={24} />
                </div>
            </div>
        </div>

        {/* Filter Controls */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-center gap-3">
             <div className="flex bg-slate-100 p-1 rounded-lg">
                <button 
                    onClick={() => setViewPeriod('DAY')}
                    className={`flex-1 py-1.5 rounded-md text-sm font-bold transition-all ${viewPeriod === 'DAY' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}
                >
                    Kun
                </button>
                <button 
                    onClick={() => setViewPeriod('MONTH')}
                    className={`flex-1 py-1.5 rounded-md text-sm font-bold transition-all ${viewPeriod === 'MONTH' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}
                >
                    Oy
                </button>
             </div>
             <div className="flex items-center gap-2 border border-slate-200 rounded-lg px-3 py-2">
                 <Calendar size={16} className="text-slate-400"/>
                 <input 
                    type="date"
                    value={dateFilter}
                    onChange={e => setDateFilter(e.target.value)}
                    className="bg-transparent text-sm font-bold text-slate-700 outline-none w-full"
                 />
             </div>
        </div>
      </div>

      {/* Expenses List */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-lg">Xarajatlar Tarixi</h3>
            <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input 
                    type="text" 
                    placeholder="Qidiruv..." 
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-red-100"
                />
            </div>
        </div>

        <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                        <th className="px-6 py-4 font-bold">Kategoriya</th>
                        <th className="px-6 py-4 font-bold">Izoh</th>
                        <th className="px-6 py-4 font-bold">Sana</th>
                        <th className="px-6 py-4 font-bold text-right">Summa</th>
                        <th className="px-6 py-4 font-bold text-right">Amal</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {filteredExpenses.length === 0 ? (
                        <tr>
                            <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                                <Filter size={48} className="mx-auto mb-3 opacity-20"/>
                                <p>Xarajatlar topilmadi.</p>
                            </td>
                        </tr>
                    ) : (
                        filteredExpenses.map(item => (
                            <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                <td className="px-6 py-4">
                                    <span className="inline-block px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-sm font-bold">
                                        {EXPENSE_CATEGORIES.find(c => c.id === item.category)?.label || item.category}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-slate-600 font-medium">
                                    {item.description || '-'}
                                </td>
                                <td className="px-6 py-4 text-slate-500 text-sm">
                                    {new Date(item.date).toLocaleDateString()}
                                </td>
                                <td className="px-6 py-4 text-right font-bold text-slate-800">
                                    {item.amount.toLocaleString()} UZS
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <button 
                                        onClick={() => onDeleteExpense(item.id)}
                                        className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
      </div>

      {/* ADD MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl animate-fade-in p-6">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-slate-800">Xarajat Qo'shish</h3>
                    <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">Summa (UZS)</label>
                        <div className="relative">
                            <input 
                                type="number" 
                                required
                                value={formData.amount || ''}
                                onChange={e => setFormData({...formData, amount: parseFloat(e.target.value)})}
                                className="w-full pl-4 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-xl text-lg font-bold outline-none focus:ring-2 focus:ring-red-100"
                                placeholder="0"
                            />
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">UZS</div>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">Kategoriya</label>
                        <div className="grid grid-cols-2 gap-2">
                            {EXPENSE_CATEGORIES.map(cat => (
                                <button
                                    key={cat.id}
                                    type="button"
                                    onClick={() => setFormData({...formData, category: cat.id})}
                                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                                        formData.category === cat.id 
                                        ? 'bg-slate-800 text-white shadow-md' 
                                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                    }`}
                                >
                                    {cat.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">Sana</label>
                        <input 
                            type="date"
                            required
                            value={formData.date}
                            onChange={e => setFormData({...formData, date: e.target.value})}
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-red-100 font-medium"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1">Izoh (Ixtiyoriy)</label>
                        <input 
                            type="text"
                            value={formData.description}
                            onChange={e => setFormData({...formData, description: e.target.value})}
                            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-red-100 font-medium"
                            placeholder="Masalan: Yanvar oyi ijarasi"
                        />
                    </div>

                    <div className="pt-4">
                        <button 
                            type="submit"
                            className="w-full py-3 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 shadow-lg shadow-red-200 transition-all active:scale-95 flex items-center justify-center gap-2"
                        >
                            <Save size={18} /> Saqlash
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}
    </div>
  );
};

export default Expenses;