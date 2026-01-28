
import React, { useRef } from 'react';

interface SettingsProps {
  customLogo: string;
  shopName: string;
  shopPhone: string;
  onUpdateSetting: (key: string, value: string) => void;
}

const SettingsView: React.FC<SettingsProps> = ({ customLogo, shopName, shopPhone, onUpdateSetting }) => {
  return (
    <div className="space-y-8 animate-fade-in max-w-2xl mx-auto px-1 pb-20">
      <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-8">
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight uppercase">Shop Identity</h2>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Branding & Registry Config</p>
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase text-slate-400 ml-1 tracking-widest">Shop Name</label>
            <input 
              type="text" 
              className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl text-sm font-bold focus:border-amber-500 outline-none"
              value={shopName}
              onChange={(e) => onUpdateSetting('shopName', e.target.value)}
            />
          </div>

          <div className="p-8 bg-slate-50 rounded-[2rem] border border-slate-100 flex flex-col items-center">
             <div className="w-24 h-24 bg-white rounded-2xl shadow-inner mb-4 flex items-center justify-center overflow-hidden">
               {customLogo ? <img src={customLogo} className="object-contain" /> : <i className="fas fa-image text-slate-100 text-3xl"></i>}
             </div>
             <button className="text-[10px] font-black uppercase text-amber-600 tracking-widest">Update Logo</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsView;
