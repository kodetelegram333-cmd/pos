import React, { useState, useRef } from 'react';
import { StoreSettings } from '../types';
import { Save, Printer, Type, MapPin, FileText, Upload, Image as ImageIcon, Trash2, QrCode } from 'lucide-react';

interface SettingsProps {
  settings: StoreSettings;
  onSaveSettings: (settings: StoreSettings) => void;
}

const Settings: React.FC<SettingsProps> = ({ settings, onSaveSettings }) => {
  const [formData, setFormData] = useState<StoreSettings>(settings);
  const [showSuccess, setShowSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const qrInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(formData);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, logoUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };
  
  const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, qrCodeUrl: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const removeLogo = () => {
      setFormData(prev => ({ ...prev, logoUrl: '' }));
      if(fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeQr = () => {
      setFormData(prev => ({ ...prev, qrCodeUrl: '' }));
      if(qrInputRef.current) qrInputRef.current.value = '';
  };

  return (
    <div className="p-6 md:p-8 h-full overflow-y-auto bg-slate-50">
      <h2 className="text-3xl font-bold text-slate-800 mb-6">Tizim Sozlamalari</h2>

      <div className="max-w-2xl mx-auto">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* General Store Info */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
             <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg">
                    <MapPin size={20} />
                </div>
                <div>
                    <h3 className="text-lg font-bold text-slate-800">Umumiy Ma'lumotlar</h3>
                    <p className="text-sm text-slate-500">Chekda chiqadigan ma'lumotlar.</p>
                </div>
             </div>
             
             <div className="space-y-4">
                
                <div className="flex gap-6 flex-wrap md:flex-nowrap">
                    {/* Logo Upload */}
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-slate-700 mb-2">Do'kon Logotipi</label>
                        <div className="flex items-center gap-4">
                            {formData.logoUrl ? (
                                <div className="relative group">
                                    <img src={formData.logoUrl} alt="Logo Preview" className="w-24 h-24 object-contain border border-slate-200 rounded-xl bg-slate-50 p-2" />
                                    <button 
                                        type="button" 
                                        onClick={removeLogo}
                                        className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full shadow-md hover:bg-red-600 transition-colors"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            ) : (
                                <div className="w-24 h-24 bg-slate-100 border-2 border-dashed border-slate-300 rounded-xl flex items-center justify-center text-slate-400">
                                    <ImageIcon size={32} />
                                </div>
                            )}
                            
                            <div>
                                <input 
                                    type="file" 
                                    ref={fileInputRef}
                                    onChange={handleLogoUpload} 
                                    accept="image/*" 
                                    className="hidden" 
                                />
                                <button 
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                >
                                    <Upload size={16} /> Logotip
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* QR Code Upload */}
                    <div className="flex-1">
                        <label className="block text-sm font-medium text-slate-700 mb-2">QR Kod (To'lov/Telegram)</label>
                        <div className="flex items-center gap-4">
                            {formData.qrCodeUrl ? (
                                <div className="relative group">
                                    <img src={formData.qrCodeUrl} alt="QR Preview" className="w-24 h-24 object-contain border border-slate-200 rounded-xl bg-slate-50 p-2" />
                                    <button 
                                        type="button" 
                                        onClick={removeQr}
                                        className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full shadow-md hover:bg-red-600 transition-colors"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            ) : (
                                <div className="w-24 h-24 bg-slate-100 border-2 border-dashed border-slate-300 rounded-xl flex items-center justify-center text-slate-400">
                                    <QrCode size={32} />
                                </div>
                            )}
                            
                            <div>
                                <input 
                                    type="file" 
                                    ref={qrInputRef}
                                    onChange={handleQrUpload} 
                                    accept="image/*" 
                                    className="hidden" 
                                />
                                <button 
                                    type="button"
                                    onClick={() => qrInputRef.current?.click()}
                                    className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                                >
                                    <Upload size={16} /> QR Yuklash
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Do'kon Nomi (Chek sarlavhasi)</label>
                    <input 
                        type="text" 
                        required
                        value={formData.storeName}
                        onChange={e => setFormData({...formData, storeName: e.target.value})}
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Manzil / Qo'shimcha</label>
                    <input 
                        type="text" 
                        value={formData.storeAddress}
                        onChange={e => setFormData({...formData, storeAddress: e.target.value})}
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                        placeholder="Masalan: Shahar Markazi, 42-do'kon"
                    />
                </div>
                 <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Chekosti Xabari</label>
                    <input 
                        type="text" 
                        value={formData.receiptFooter}
                        onChange={e => setFormData({...formData, receiptFooter: e.target.value})}
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                        placeholder="Masalan: Xaridingiz uchun rahmat!"
                    />
                </div>
             </div>
          </div>

          {/* Sticker Configuration */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
             <div className="flex items-center gap-3 mb-6 border-b border-slate-100 pb-4">
                <div className="p-2 bg-orange-100 text-orange-600 rounded-lg">
                    <Printer size={20} />
                </div>
                <div>
                    <h3 className="text-lg font-bold text-slate-800">Etiketka (Stiker) Sozlamalari</h3>
                    <p className="text-sm text-slate-500">Mahsulot stikeri formatini sozlash.</p>
                </div>
             </div>

             <div className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Stiker Sarlavhasi</label>
                    <div className="flex gap-4 items-start">
                        <div className="flex-1">
                             <input 
                                type="text" 
                                required
                                value={formData.stickerName}
                                onChange={e => setFormData({...formData, stickerName: e.target.value})}
                                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                            />
                            <p className="text-xs text-slate-400 mt-1">Bu matn har bir stikerning yuqori qismida chiqadi.</p>
                        </div>
                        {/* Preview */}
                        <div className="w-40 h-28 border border-slate-200 rounded-xl bg-white p-2 flex flex-col items-center justify-center shadow-sm opacity-90 scale-90 origin-top text-center relative overflow-hidden">
                            <div className="w-full font-black text-xs uppercase text-black mb-1.5">{formData.stickerName}</div>
                            
                            <div className="w-full text-left px-2 mb-1">
                                <span className="text-[6px] font-bold uppercase text-gray-500 block">Nomi</span>
                                <span className="text-[10px] font-bold text-black block leading-tight">Mahsulot Nomi</span>
                            </div>

                            <div className="text-[12px] font-black text-black">199 000 UZS</div>
                            <div className="mt-auto h-4 w-24 bg-black/10"></div>
                        </div>
                    </div>
                </div>
             </div>
          </div>

          <div className="flex justify-end pt-4">
            <button 
                type="submit" 
                className="flex items-center gap-2 px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95"
            >
                <Save size={20} />
                Saqlash
            </button>
          </div>
        </form>

        {showSuccess && (
            <div className="fixed bottom-8 right-8 bg-green-600 text-white px-6 py-3 rounded-xl shadow-2xl animate-fade-in flex items-center gap-3">
                <Save size={20} /> Sozlamalar Saqlandi!
            </div>
        )}
      </div>
    </div>
  );
};

export default Settings;