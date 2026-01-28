import React, { useMemo, useState } from 'react';
import { Customer } from '../types';

interface CustomersProps {
  customers: Customer[];
  onSelectCustomer: (id: string) => void;
  onAddCustomer: (customer: Customer) => void;
  onUpdateCustomer: (customer: Customer) => void;
}

type RegistryTab = 'Sales' | 'Service';

const Customers: React.FC<CustomersProps> = ({ customers, onSelectCustomer, onAddCustomer, onUpdateCustomer }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<RegistryTab>('Sales');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [formData, setFormData] = useState({ name: '', phone: '', address: '' });
  const [printFormat, setPrintFormat] = useState<'a4' | 'a5'>('a4');

  const filteredCustomers = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    const baseList = customers.filter(c => {
      // Logic fix: The 'Sales' registry should act as the global directory.
      // We only filter in 'Service' registry to show people with active jobs.
      if (activeTab === 'Service') {
        return c.serviceHistory && c.serviceHistory.length > 0;
      }
      return true; // Show all in Sales/Global Registry
    });

    if (!query) return baseList;
    return baseList.filter(c => 
      c.name.toLowerCase().includes(query) || 
      (c.phone && c.phone.includes(query))
    );
  }, [customers, searchQuery, activeTab]);

  const handlePrintRegistry = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const isA5 = printFormat === 'a5';
    const pageWidth = isA5 ? '148mm' : '210mm';
    const pageHeight = isA5 ? '210mm' : '297mm';

    const maxRecords = isA5 ? 18 : 25;
    const sortedCustomers = [...filteredCustomers].sort((a, b) => b.totalPurchase - a.totalPurchase);
    
    const rowsHtml = sortedCustomers.slice(0, maxRecords).map((c, i) => `
      <tr style="border-bottom: 1px solid #f1f5f9;">
        <td style="padding: 10px; font-weight: 800; color: #94a3b8; font-size: ${isA5 ? '9px' : '10px'};">${i + 1}</td>
        <td style="padding: 10px; font-weight: 900; text-transform: uppercase; color: #0f172a; font-size: ${isA5 ? '9px' : '10px'};">${c.name}</td>
        <td style="padding: 10px; font-weight: 800; color: #64748b; font-size: ${isA5 ? '9px' : '10px'};">${c.phone || 'GUEST'}</td>
        <td style="padding: 10px; text-align: center; font-weight: 900; color: #0f172a; font-size: ${isA5 ? '9px' : '10px'};">${(c.purchaseHistory?.length || 0) + ' TXN'}</td>
        <td style="padding: 10px; text-align: right; font-weight: 900; color: #10b981; font-size: ${isA5 ? '10px' : '11px'};">৳${(c.totalPurchase || 0).toLocaleString()}</td>
      </tr>
    `).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>${activeTab} Registry Audit</title>
          <style>
            @page { size: ${printFormat} portrait; margin: 0; }
            body { font-family: 'Inter', system-ui, sans-serif; color: #0f172a; margin: 0; padding: 0; width: ${pageWidth}; height: ${pageHeight}; overflow: hidden; }
            .page { padding: 10mm; height: calc(${pageHeight} - 20mm); display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box; background: white; }
            .header { display: flex; justify-content: space-between; border-bottom: 3px solid #000; padding-bottom: 4mm; margin-bottom: 4mm; align-items: flex-end; }
            h1 { font-size: ${isA5 ? '18px' : '24px'}; font-weight: 900; margin: 0; text-transform: uppercase; letter-spacing: -0.5px; }
            table { width: 100%; border-collapse: collapse; }
            th { text-align: left; font-size: 8px; text-transform: uppercase; font-weight: 900; color: #94a3b8; padding: 8px; border-bottom: 1px solid #000; }
            .summary { margin-top: 4mm; background: #f8fafc; padding: 12px; border-radius: 2mm; border: 1.5px solid #000; display: flex; justify-content: space-between; }
            .summary-val { font-size: 14px; font-weight: 900; color: #0f172a; }
            .footer { text-align: center; font-size: 7px; color: #cbd5e1; font-weight: 800; text-transform: uppercase; letter-spacing: 2px; border-top: 1px solid #f1f5f9; padding-top: 3mm; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <div class="page">
            <div>
              <div class="header">
                <div>
                  <h1>${activeTab.toUpperCase()} REGISTRY</h1>
                  <p style="font-size: 8px; font-weight: 900; color: #f59e0b; margin: 0;">OFFICIAL BUSINESS AUDIT LOG</p>
                </div>
                <div style="text-align: right;">
                  <div style="font-weight: 900; font-size: 11px;">WATCH EXPERT BD</div>
                </div>
              </div>
              <table>
                <thead><tr><th>#</th><th>Member Name</th><th>Contact</th><th style="text-align:center;">Activity</th><th style="text-align:right;">LTV (৳)</th></tr></thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
            <div>
              <div class="summary">
                <div><p style="font-size: 7px; font-weight: 900; color: #94a3b8; margin: 0;">Registry Size</p><p class="summary-val">${filteredCustomers.length} Members</p></div>
                <div style="text-align: right;"><p style="font-size: 7px; font-weight: 900; color: #94a3b8; margin: 0;">Net Value</p><p class="summary-val">৳${filteredCustomers.reduce((acc, c) => acc + (c.totalPurchase || 0), 0).toLocaleString()}</p></div>
              </div>
              <div class="footer">AUTHENTICATED REGISTRY SYSTEM • ${new Date().toLocaleDateString()}</div>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const openAddModal = () => {
    setEditingCustomer(null);
    setFormData({ name: '', phone: '', address: '' });
    setIsModalOpen(true);
  };

  const openEditModal = (e: React.MouseEvent, customer: Customer) => {
    e.stopPropagation();
    setEditingCustomer(customer);
    setFormData({ name: customer.name, phone: customer.phone || '', address: customer.address || '' });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    
    if (editingCustomer) {
      onUpdateCustomer({ 
        ...editingCustomer, 
        name: formData.name.trim().toUpperCase(), 
        phone: formData.phone.trim(), 
        address: formData.address.trim().toUpperCase() 
      });
    } else {
      onAddCustomer({ 
        id: 'cust-' + Date.now(), 
        name: formData.name.trim().toUpperCase(), 
        phone: formData.phone.trim(), 
        address: formData.address.trim().toUpperCase(), 
        totalPurchase: 0, 
        purchaseHistory: [],
        serviceHistory: [] 
      });
    }
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-fade-in no-print pb-20 px-1">
      <div className="bg-[#0f172a] p-8 md:p-14 rounded-[3.5rem] text-white shadow-2xl relative overflow-hidden border border-white/5 shrink-0">
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full -mr-40 -mt-40 blur-[100px] pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <h2 className="text-4xl font-black text-white uppercase tracking-tight font-heading leading-none">Client Registry</h2>
            <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.4em] mt-3">Enterprise Member Directory</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto items-center">
            <div className="flex bg-white/5 backdrop-blur-md p-1 rounded-xl border border-white/10 shrink-0">
              <button onClick={() => setPrintFormat('a5')} className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${printFormat === 'a5' ? 'bg-amber-50 text-slate-900' : 'text-slate-400'}`}>A5</button>
              <button onClick={() => setPrintFormat('a4')} className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${printFormat === 'a4' ? 'bg-amber-50 text-slate-900' : 'text-slate-400'}`}>A4</button>
            </div>
            <button type="button" onClick={handlePrintRegistry} className="flex-1 md:flex-none px-8 py-4 bg-white/10 hover:bg-white/20 text-white rounded-xl font-black uppercase text-[10px] tracking-[0.2em] transition-all border border-white/10">
              <i className="fas fa-print mr-2 text-amber-500"></i> PRINT
            </button>
            <button type="button" onClick={openAddModal} className="flex-1 md:flex-none px-8 py-4 bg-amber-50 text-[#0f172a] rounded-xl font-black uppercase text-[10px] tracking-[0.2em] shadow-2xl active-tap flex items-center justify-center hover:bg-amber-400 transition-all">
              <i className="fas fa-plus mr-2"></i> REGISTER
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 shrink-0">
        <div className="bg-white p-1.5 rounded-[1.8rem] border border-slate-100 shadow-sm flex flex-1">
          {(['Sales', 'Service'] as RegistryTab[]).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-4 rounded-[1.4rem] text-[11px] font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-slate-900 text-white shadow-xl' : 'text-slate-400 hover:text-slate-600'}`}
            >
              {tab === 'Sales' ? 'Global Directory' : 'Service Accounts'}
            </button>
          ))}
        </div>
        <div className="relative group flex-[2]">
          <i className="fas fa-search absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-amber-500 transition-colors"></i>
          <input type="text" placeholder={`Search members...`} className="w-full pl-14 pr-6 py-5 bg-white border border-slate-100 rounded-[2.2rem] text-sm font-black focus:shadow-xl transition-all outline-none uppercase shadow-sm" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCustomers.map(c => (
          <div key={c.id} onClick={() => onSelectCustomer(c.id)} className="group flex items-center justify-between p-7 bg-white border border-slate-100 rounded-[2.5rem] hover:border-amber-200 hover:bg-amber-50/10 hover:shadow-2xl transition-all cursor-pointer active-tap border-b-4 border-b-transparent hover:border-b-amber-500">
            <div className="flex items-center space-x-5 flex-1 min-w-0">
              <div className="w-16 h-16 bg-slate-50 rounded-[1.8rem] flex items-center justify-center text-slate-300 group-hover:bg-slate-900 group-hover:text-amber-500 transition-all shadow-inner font-black text-xl shrink-0">{c.name.charAt(0).toUpperCase()}</div>
              <div className="min-w-0 flex-1">
                <p className="font-black text-slate-900 text-base uppercase tracking-tight group-hover:text-amber-600 transition-colors truncate">{c.name}</p>
                <div className="flex items-center space-x-3 mt-1">
                   <p className="text-[10px] text-slate-400 font-bold tracking-widest uppercase flex items-center"><i className="fas fa-phone mr-2 text-amber-500/50"></i>{c.phone || 'GUEST'}</p>
                   <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                   <p className={`text-[10px] font-black uppercase ${activeTab === 'Sales' ? 'text-indigo-500' : 'text-emerald-500'}`}>
                    {`${c.purchaseHistory?.length || 0} TXN`}
                   </p>
                </div>
              </div>
            </div>
            <button onClick={(e) => openEditModal(e, c)} className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-300 hover:bg-slate-900 hover:text-amber-500 transition-all active-tap shrink-0"><i className="fas fa-pencil text-[10px]"></i></button>
          </div>
        ))}
        {filteredCustomers.length === 0 && (
          <div className="col-span-full py-32 text-center bg-white rounded-[3rem] border-2 border-dashed border-slate-100 opacity-50">
             <i className="fas fa-users-slash text-5xl mb-6 text-slate-200"></i>
             <p className="text-[10px] font-black uppercase tracking-widest">No matching registry records found</p>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[1000] flex items-end md:items-center justify-center p-0 md:p-6 overflow-hidden">
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md animate-fade-in" onClick={() => setIsModalOpen(false)}></div>
          <div className="bg-white rounded-t-[4rem] md:rounded-[4rem] w-full max-w-xl z-[1010] shadow-2xl relative animate-slide-up max-h-[94vh] flex flex-col overflow-hidden">
            
            <div className="p-10 md:p-14 pb-4 flex justify-between items-start shrink-0">
              <div>
                <h3 className="text-3xl font-black text-[#0f172a] uppercase leading-none tracking-tighter">{editingCustomer ? 'Modify profile' : 'Create Record'}</h3>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-3">Registry Protocol v4.2</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 active-tap"><i className="fas fa-times text-xl"></i></button>
            </div>
            
            <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
              <div className="p-10 md:p-14 pt-4 perfect-scroll scrollbar-premium flex-1 space-y-8 overflow-y-auto min-h-0">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">Client Name</label>
                  <input required type="text" className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] text-base font-black uppercase outline-none focus:bg-white focus:border-amber-500 transition-all" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="ENTER FULL NAME..." />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">Mobile Digits (Optional)</label>
                  <input type="tel" className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] text-base font-black uppercase outline-none focus:bg-white focus:border-amber-500 transition-all" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="01XXXXXXXXX" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">Registry Address (Optional)</label>
                  <textarea rows={3} className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-[2.5rem] text-base font-black uppercase outline-none focus:bg-white focus:border-amber-500 transition-all resize-none" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} placeholder="LOCATION DETAILS..." />
                </div>
              </div>
              
              <div className="p-10 md:p-14 pt-4 border-t border-slate-50 bg-white shrink-0">
                <div className="flex gap-4">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-6 text-slate-400 font-black uppercase text-[10px] tracking-widest active-tap">Abort</button>
                  <button type="submit" className="flex-[2] py-6 bg-[#0f172a] text-white rounded-[2rem] font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl active-tap hover:bg-slate-800 transition-all flex items-center justify-center">
                    {editingCustomer ? 'COMMIT UPDATES' : 'AUTHORIZE REGISTRY'} <i className="fas fa-check-circle ml-3 text-amber-500"></i>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customers;