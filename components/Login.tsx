import React, { useState } from 'react';
import { Lock, ChevronRight, ShieldCheck, User, Briefcase, ChevronLeft } from 'lucide-react';
import { UserRole } from '../types';

interface LoginProps {
  onLogin: (role: UserRole) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [step, setStep] = useState<'PROFILE_SELECT' | 'PIN_ENTRY'>('PROFILE_SELECT');
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const handleProfileSelect = (role: UserRole) => {
      setSelectedRole(role);
      setStep('PIN_ENTRY');
      setError(false);
      setPin('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Hardcoded demo PINs
    const correctPin = selectedRole === 'ADMIN' ? '7777' : '1234';

    if (pin === correctPin) {
      if (selectedRole) onLogin(selectedRole);
    } else {
      setError(true);
      setPin('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 opacity-20">
         <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] bg-indigo-600 rounded-full blur-[120px]"></div>
         <div className="absolute top-[40%] -right-[10%] w-[40%] h-[40%] bg-purple-600 rounded-full blur-[100px]"></div>
      </div>

      <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl p-8 w-full max-w-md relative z-10 border border-white/20 transition-all duration-300">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-500/30">
            <Lock size={28} />
          </div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">ABR POS</h1>
          <p className="text-slate-400 text-xs mt-1">Tizimga kirish</p>
        </div>

        {step === 'PROFILE_SELECT' ? (
            <div className="space-y-4 animate-fade-in">
                <p className="text-center text-sm font-bold text-slate-500 mb-6 uppercase tracking-wider">Kimsiz?</p>
                
                <button 
                    onClick={() => handleProfileSelect('CASHIER')}
                    className="w-full bg-white border-2 border-slate-100 hover:border-indigo-500 hover:bg-indigo-50 p-4 rounded-2xl flex items-center gap-4 transition-all group"
                >
                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                        <User size={24} />
                    </div>
                    <div className="text-left">
                        <div className="font-bold text-slate-800 text-lg">Kassir</div>
                        <div className="text-xs text-slate-400">Sotuv va Ombor</div>
                    </div>
                    <ChevronRight className="ml-auto text-slate-300 group-hover:text-indigo-500" />
                </button>

                <button 
                    onClick={() => handleProfileSelect('ADMIN')}
                    className="w-full bg-white border-2 border-slate-100 hover:border-purple-500 hover:bg-purple-50 p-4 rounded-2xl flex items-center gap-4 transition-all group"
                >
                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                        <Briefcase size={24} />
                    </div>
                    <div className="text-left">
                        <div className="font-bold text-slate-800 text-lg">Rahbar (Boss)</div>
                        <div className="text-xs text-slate-400">To'liq boshqaruv</div>
                    </div>
                    <ChevronRight className="ml-auto text-slate-300 group-hover:text-purple-600" />
                </button>
            </div>
        ) : (
            <form onSubmit={handleSubmit} className="space-y-6 animate-slide-up">
                <div className="flex items-center justify-between mb-4">
                    <button 
                        type="button" 
                        onClick={() => { setStep('PROFILE_SELECT'); setPin(''); setError(false); }}
                        className="text-sm text-slate-500 flex items-center gap-1 hover:text-slate-800"
                    >
                        <ChevronLeft size={16} /> Ortga
                    </button>
                    <span className="text-xs font-bold px-2 py-1 bg-slate-100 rounded text-slate-500">
                        {selectedRole === 'ADMIN' ? 'RAHBAR' : 'KASSIR'}
                    </span>
                </div>

                <div className="relative">
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 text-center">PIN Kodni Kiriting</label>
                    <input
                    type="password"
                    value={pin}
                    onChange={(e) => {
                        setPin(e.target.value);
                        setError(false);
                    }}
                    className={`w-full text-center text-4xl tracking-[1em] font-black py-4 border-b-2 bg-transparent outline-none transition-all placeholder:tracking-normal ${error ? 'border-red-500 text-red-600' : 'border-slate-200 focus:border-indigo-600 text-slate-800'}`}
                    placeholder="••••"
                    maxLength={4}
                    autoFocus
                    />
                </div>

                {error && (
                    <div className="bg-red-50 text-red-600 text-sm text-center font-bold py-3 rounded-xl animate-shake">
                    PIN kod noto'g'ri.
                    </div>
                )}

                <button
                    type="submit"
                    className={`w-full text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95 shadow-xl text-lg ${
                        selectedRole === 'ADMIN' ? 'bg-purple-600 hover:bg-purple-700 shadow-purple-200' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
                    }`}
                >
                    Kirish <ChevronRight size={20} />
                </button>
            </form>
        )}

        <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <p className="text-slate-300 text-[10px] mt-1">Default PINs: Kassir (1234) • Rahbar (7777)</p>
        </div>
      </div>
    </div>
  );
};

export default Login;