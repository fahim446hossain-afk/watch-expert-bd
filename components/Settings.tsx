
import React, { useState, useRef, useEffect } from 'react';
import { AiSettings } from '../types';

interface SettingsProps {
  customLogo: string;
  shopName: string;
  shopPhone: string;
  shopTagline: string;
  shopAddress: string;
  aiSettings: AiSettings;
  onUpdateSetting: (key: string, value: any) => void;
}

const Settings: React.FC<SettingsProps> = ({ 
  customLogo, 
  shopName, 
  shopPhone, 
  shopTagline, 
  shopAddress, 
  aiSettings, 
  onUpdateSetting 
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Local buffer state to prevent lag on every keystroke
  const [localState, setLocalState] = useState({
    name: shopName,
    phone: shopPhone,
    tagline: shopTagline,
    address: shopAddress,
    systemInstruction: aiSettings.systemInstruction
  });

  // Sync with props if they change externally
  useEffect(() => {
    setLocalState({
      name: shopName,
      phone: shopPhone,
      tagline: shopTagline,
      address: shopAddress,
      systemInstruction: aiSettings.systemInstruction
    });
  }, [shopName, shopPhone, shopTagline, shopAddress, aiSettings]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      onUpdateSetting('customLogo', base64);
      setIsUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    
    // Update all settings in the parent state
    onUpdateSetting('name', localState.name);
    onUpdateSetting('phone', localState.phone);
    onUpdateSetting('tagline', localState.tagline);
    onUpdateSetting('address', localState.address);
    onUpdateSetting('aiSettings', { 
      ...aiSettings, 
      systemInstruction: localState.systemInstruction 
    });

    // Simulate save duration for better UX feedback
    setTimeout(() => {
      setIsSaving(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    }, 600);
  };

  return (
    <div className="space-y-10 animate-fade-in max-w-5xl mx-auto px-1 pb-40">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 px-2">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase font-heading">Enterprise Config</h2>
          <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.4em] mt-2">Authenticated System Settings v4.2</p>
        </div>
        <button 
          onClick={handleSaveAll}
          disabled={isSaving}
          className={`px-10 py-5 rounded-[2rem] font-black text-[11px] uppercase tracking-[0.2em] shadow-2xl active-tap transition-all flex items-center justify-center min-w-[220px] ${
            saveSuccess 
            ? 'bg-emerald-500 text-white' 
            : 'bg-slate-900 text-white hover:bg-slate-800'
          }`}
        >
          {isSaving ? (
            <i className="fas fa-circle-notch animate-spin mr-3"></i>
          ) : saveSuccess ? (
            <><i className="fas fa-check-circle mr-3"></i> Config Secured</>
          ) : (
            <><i className="fas fa-save mr-3 text-amber-500"></i> Save Registry Config</>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-8">
          <div className="bg-white p-8 md:p-12 rounded-[3.5rem] border border-slate-100 shadow-sm space-y-10">
            <div>
              <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight mb-6 flex items-center">
                <span className="w-1.5 h-6 bg-amber-500 rounded-full mr-3"></span>
                Shop Identity Registry
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1 tracking-widest">Business Name</label>
                  <input 
                    type="text"
                    className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-2xl text-sm font-black uppercase outline-none text-slate-900 focus:bg-white focus:border-amber-500 transition-all shadow-inner"
                    value={localState.name}
                    onChange={(e) => setLocalState({...localState, name: e.target.value})}
                    placeholder="E.G. WATCH EXPERT BD"
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1 tracking-widest">Official Tagline</label>
                  <input 
                    type="text"
                    className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-2xl text-sm font-black uppercase outline-none text-slate-900 focus:bg-white focus:border-amber-500 transition-all shadow-inner"
                    value={localState.tagline}
                    onChange={(e) => setLocalState({...localState, tagline: e.target.value})}
                    placeholder="E.G. PREMIUM WATCH SALES & SERVICE"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase text-slate-400 ml-1 tracking-widest">Primary Contact</label>
                <input 
                  type="text"
                  className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-2xl text-sm font-black outline-none text-slate-900 focus:bg-white focus:border-amber-500 transition-all shadow-inner"
                  value={localState.phone}
                  onChange={(e) => setLocalState({...localState, phone: e.target.value})}
                  placeholder="01XXXXXXXXX"
                />
              </div>
              <div className="space-y-3">
                <label className="text-[10px] font-black uppercase text-slate-400 ml-1 tracking-widest">Physical Registry Address</label>
                <textarea 
                  rows={2}
                  className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-2xl text-sm font-bold outline-none text-slate-900 focus:bg-white focus:border-amber-500 resize-none transition-all shadow-inner"
                  value={localState.address}
                  onChange={(e) => setLocalState({...localState, address: e.target.value})}
                  placeholder="LOCATION DETAILS..."
                />
              </div>
            </div>
          </div>

          <div className="bg-slate-900 p-8 md:p-12 rounded-[3.5rem] text-white shadow-2xl space-y-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full -mr-32 -mt-32 blur-3xl"></div>
            <h3 className="text-lg font-black text-white uppercase tracking-tight flex items-center relative z-10">
              <span className="w-1.5 h-6 bg-indigo-500 rounded-full mr-3"></span>
              AI Core Instructions
            </h3>
            <div className="space-y-2 relative z-10">
              <label className="text-[10px] font-black uppercase text-slate-500 ml-1 tracking-widest">Logic Protocol</label>
              <textarea 
                rows={10} 
                className="w-full p-6 bg-black/40 border border-white/5 rounded-[2.5rem] text-[13px] font-medium text-slate-300 focus:border-amber-500 focus:text-white outline-none resize-none transition-all leading-relaxed" 
                value={localState.systemInstruction} 
                onChange={(e) => setLocalState({...localState, systemInstruction: e.target.value})} 
              />
            </div>
            <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest text-center italic">Advanced users only. Modifying this affects assistant behavior.</p>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-8">
          <div className="bg-white p-10 rounded-[4rem] border border-slate-100 shadow-sm flex flex-col items-center space-y-10">
            <div className="relative group">
              <div className="w-64 h-64 rounded-full border-8 border-slate-50 p-6 flex items-center justify-center overflow-hidden transition-all group-hover:border-amber-100 bg-white">
                <div className="w-full h-full rounded-full flex items-center justify-center overflow-hidden">
                  {customLogo ? (
                    <img src={customLogo} className="max-w-full max-h-full object-contain p-2" alt="Shop Logo" />
                  ) : (
                    <i className="fas fa-image text-7xl text-slate-100"></i>
                  )}
                </div>
              </div>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-4 right-4 w-14 h-14 bg-slate-900 text-white rounded-2xl flex items-center justify-center shadow-xl border-4 border-white active-tap"
              >
                <i className="fas fa-camera"></i>
              </button>
            </div>
            
            <div className="text-center space-y-4 w-full">
              <h4 className="text-xl font-black text-slate-900 uppercase tracking-tighter">Asset Branding</h4>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Logo appears on all authenticated receipts and invoices.</p>
              <button 
                onClick={() => fileInputRef.current?.click()} 
                className="w-full p-6 bg-slate-100 text-slate-900 rounded-[2rem] font-black text-[11px] uppercase tracking-[0.2em] active-tap hover:bg-slate-200 transition-all"
              >
                {isUploading ? "Uploading Registry..." : "Update Brand Identity"}
              </button>
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
          </div>

          <div className="bg-indigo-600 p-10 rounded-[3.5rem] text-white shadow-xl relative overflow-hidden group">
             <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl group-hover:scale-110 transition-transform"></div>
             <p className="text-[10px] font-black text-white/50 uppercase tracking-[0.4em] mb-4">Registry Health</p>
             <div className="flex items-center justify-between">
                <div>
                  <p className="text-4xl font-black tracking-tighter leading-none">100%</p>
                  <p className="text-[9px] font-bold uppercase tracking-widest mt-2 opacity-60">Database Synchronized</p>
                </div>
                <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center">
                  <i className="fas fa-database text-2xl"></i>
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
