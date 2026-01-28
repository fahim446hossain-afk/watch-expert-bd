// Fixed truncated file and added missing default export
import React, { useState } from 'react';
import { ServiceRecord, PaymentMethod } from '../types';
import { getSystemDate, formatCurrency } from '../utils/formatters';
import { LogoIcon } from './LogoIcon';

interface ServiceHubProps {
  services: ServiceRecord[];
  onAddService: (service: Omit<ServiceRecord, 'id' | 'serviceNumber' | 'status'>) => void;
  onUpdateService: (service: ServiceRecord) => void;
  onUpdateStatus: (id: string, status: ServiceRecord['status']) => void;
  shopName: string;
  shopAddress: string;
  shopPhone: string;
  shopTagline: string;
  customLogo?: string;
}

const ServiceHub: React.FC<ServiceHubProps> = ({ 
  services, 
  onAddService,
  onUpdateService,
  onUpdateStatus,
  shopName,
  shopAddress,
  shopPhone,
  shopTagline,
  customLogo
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceRecord | null>(null);
  const [printFormat] = useState<'a4' | 'a5'>('a5');
  const [formData, setFormData] = useState<{
    customerName: string;
    customerPhone: string;
    brand: string;
    model: string;
    issue: string;
    amountReceived: number;
    paymentMethod: PaymentMethod;
    date: string;
  }>({
    customerName: '',
    customerPhone: '',
    brand: '',
    model: '',
    issue: '',
    amountReceived: 0,
    paymentMethod: 'Cash',
    date: getSystemDate()
  });

  const paymentMethods: PaymentMethod[] = [
    'Cash', 'Bkash', 'Nagad', 'Rocket', 'Upay', 
    'Card - VISA', 'Card - Master', 'Card - AMEX', 
    'Bank Transfer', 'Due'
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingService) {
      onUpdateService({ ...editingService, ...formData });
      setEditingService(null);
    } else {
      onAddService(formData);
    }
    setFormData({
      customerName: '',
      customerPhone: '',
      brand: '',
      model: '',
      issue: '',
      amountReceived: 0,
      paymentMethod: 'Cash',
      date: getSystemDate()
    });
    setIsModalOpen(false);
  };

  const handleEdit = (svc: ServiceRecord) => {
    setEditingService(svc);
    setFormData({
      customerName: svc.customerName,
      customerPhone: svc.customerPhone,
      brand: svc.brand,
      model: svc.model,
      issue: svc.issue,
      amountReceived: svc.amountReceived,
      paymentMethod: svc.paymentMethod,
      date: svc.date
    });
    setIsModalOpen(true);
  };

  const handlePrintReceipt = (svc: ServiceRecord) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const isA5 = printFormat === 'a5';
    const pageWidth = isA5 ? '148mm' : '210mm';
    const pageHeight = isA5 ? '210mm' : '297mm';

    // Reduced logo size in service print
    const logoHtml = customLogo ? `<img src="${customLogo}" style="max-height: 8mm; max-width: 30mm; object-fit: contain; margin-bottom: 2mm; display: block; margin-left: auto;" />` : '';

    printWindow.document.write(`
      <html>
        <head>
          <title>Service_${svc.serviceNumber}</title>
          <style>
            @page { size: ${printFormat} portrait; margin: 0; }
            body { font-family: 'Inter', sans-serif; margin: 0; padding: 0; width: ${pageWidth}; height: ${pageHeight}; color: #000; background: #fff; overflow: hidden; }
            .page { padding: 12mm; height: calc(${pageHeight} - 24mm); display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box; position: relative; }
            
            .watermark {
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%) rotate(-45deg);
                font-size: 80px;
                font-weight: 900;
                color: rgba(245, 158, 11, 0.08);
                pointer-events: none;
                z-index: 0;
                border: 12px solid rgba(245, 158, 11, 0.08);
                padding: 10px 40px;
                border-radius: 20px;
                text-transform: uppercase;
                letter-spacing: 10px;
                white-space: nowrap;
            }

            .content-layer { position: relative; z-index: 10; width: 100%; height: 100%; display: flex; flex-direction: column; justify-content: space-between; }
            
            .header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 6mm; border-bottom: 6px solid #000; padding-bottom: 5mm; }
            .invoice-label { font-size: 42px; font-weight: 900; letter-spacing: -2px; text-transform: uppercase; margin: 0; line-height: 0.8; color: #000; }
            .shop-info { text-align: right; color: #000; }
            .shop-name { font-size: 16px; font-weight: 900; margin: 0; text-transform: uppercase; }
            .shop-tag { font-size: 8px; font-weight: 700; margin: 0; text-transform: uppercase; }
            .shop-meta { font-size: 8px; font-weight: 600; margin: 1mm 0 0 0; text-transform: uppercase; }
            
            .meta-row { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 5mm; }
            .billing-info { font-size: 10px; color: #000; }
            .billing-label { font-weight: 900; text-transform: uppercase; font-size: 8px; border-bottom: 2px solid #000; display: inline-block; margin-bottom: 4px; }
            .summary-block { text-align: right; color: #000; }
            .total-due-val { font-size: 28px; font-weight: 900; margin: 0; letter-spacing: -1px; line-height: 1; }

            .job-card { border: 2.5px solid #000; margin-top: 3mm; padding: 5mm; position: relative; z-index: 10; }
            .job-header { font-weight: 900; text-transform: uppercase; font-size: 12px; margin-bottom: 4mm; border-bottom: 1px solid #eee; padding-bottom: 2mm; }
            .job-detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; margin-bottom: 4mm; }
            .label { font-weight: 900; text-transform: uppercase; font-size: 8px; color: #666; margin-bottom: 1px; }
            .value { font-weight: 800; text-transform: uppercase; font-size: 12px; margin-bottom: 2mm; }
            .issue-box { background: #f8fafc; padding: 4mm; border: 1px solid #000; border-radius: 1mm; margin: 3mm 0; }
            
            .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: auto; color: #000; padding-top: 5mm; }
            .signature { border-top: 2.5px solid #000; width: 45mm; text-align: center; padding-top: 2mm; font-size: 9px; font-weight: 900; text-transform: uppercase; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <div class="page">
            <div class="watermark">SERVICE JOB</div>
            <div class="content-layer">
                <div>
                  <div class="header">
                    <h1 class="invoice-label">SERVICE</h1>
                    <div class="shop-info">
                      ${logoHtml}
                      <p class="shop-name">${shopName}</p>
                      <p class="shop-tag">${shopTagline}</p>
                      <p class="shop-meta">MOB: ${shopPhone}</p>
                      <p class="shop-meta" style="font-size: 7px; max-width: 60mm; margin-left: auto;">${shopAddress}</p>
                    </div>
                  </div>

                  <div class="meta-row">
                    <div class="billing-info">
                      <span class="billing-label">CLIENT REGISTRY :</span>
                      <p style="font-weight: 900; margin: 2px 0; font-size: 14px;">${svc.customerName}</p>
                      <p style="margin: 0; font-weight: 700;">TEL: ${svc.customerPhone}</p>
                    </div>
                    <div class="summary-block">
                      <p style="font-size: 8px; font-weight: 900;">SERVICE FEE</p>
                      <p class="total-due-val">৳${svc.amountReceived.toLocaleString()}</p>
                      <div style="font-size: 9px; font-weight: 900; margin-top: 4px;">
                        NO: ${svc.serviceNumber} | DATE: ${svc.date}
                      </div>
                    </div>
                  </div>

                  <div class="job-card">
                    <div class="job-header">Technical Registry Details</div>
                    <div class="job-detail-grid">
                      <div>
                        <div class="label">Asset Identity</div>
                        <div class="value" style="font-size: 16px;">${svc.brand} ${svc.model}</div>
                      </div>
                      <div style="text-align: right;">
                        <div class="label">Registry Status</div>
                        <div class="value">${svc.status.toUpperCase()}</div>
                      </div>
                    </div>
                    
                    <div class="label">Job Description / Reported Issue</div>
                    <div class="issue-box">
                      <div style="font-size: 11px; font-weight: 700; color: #000; line-height: 1.5;">${svc.issue}</div>
                    </div>

                    <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-top: 4mm;">
                       <div>
                          <div class="label">Settlement Channel</div>
                          <div class="value" style="margin-bottom:0;">${svc.paymentMethod.toUpperCase()}</div>
                       </div>
                       <div style="text-align: right;">
                          <div style="display: inline-block; border: 2.5px solid #000; padding: 4px 10px; font-weight: 900; font-size: 10px;">
                             AUTH: RECEIVED
                          </div>
                       </div>
                    </div>
                  </div>

                  <div style="margin-top: 6mm; font-size: 9px; line-height: 1.5; font-weight: 700;">
                    <p style="font-weight: 900; text-decoration: underline; margin-bottom: 2px;">SERVICE TERMS:</p>
                    1. Present this original registry for pickup.<br/>
                    2. 30 days warranty on the specific repair mentioned above.<br/>
                    3. Chronos Registry is not responsible for data or physical wear during repair.
                  </div>
                </div>

                <div class="footer">
                  <div style="font-size: 14px; font-weight: 900; max-width: 45mm;">AUTHENTICATED SERVICE HUB</div>
                  <div class="signature">
                    AUTHORIZED SIGNATORY<br/>
                    <span style="font-size: 7px; font-weight: 900; color: #666;">CHRONOS REGISTRY SYSTEM</span>
                  </div>
                </div>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 px-2">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter uppercase font-heading">Service Hub</h2>
          <p className="text-[11px] font-black text-slate-400 uppercase tracking-[0.4em] mt-2">Maintenance & Repair Registry</p>
        </div>
        <button onClick={() => { setEditingService(null); setIsModalOpen(true); }} className="bg-slate-900 text-white px-10 py-5 rounded-[2rem] text-[11px] font-black uppercase tracking-[0.2em] shadow-2xl active-tap flex items-center transition-all hover:bg-slate-800">
          <i className="fas fa-plus mr-3 text-amber-500"></i> Register Job
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 px-2">
        {services.length > 0 ? services.map(svc => (
          <div key={svc.id} className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-2xl transition-all">
            <div className={`absolute top-0 right-0 w-2 h-full ${svc.status === 'Delivered' ? 'bg-emerald-500' : svc.status === 'Ready' ? 'bg-indigo-500' : 'bg-amber-500'}`}></div>
            <div className="flex justify-between items-start mb-6">
               <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">{svc.serviceNumber}</span>
               <div className="flex items-center space-x-2">
                  <button onClick={() => handlePrintReceipt(svc)} className="w-10 h-10 rounded-xl bg-slate-50 text-slate-400 hover:text-slate-900 flex items-center justify-center transition-colors shadow-inner"><i className="fas fa-print text-sm"></i></button>
                  <select 
                    value={svc.status} 
                    onChange={(e) => onUpdateStatus(svc.id, e.target.value as any)}
                    className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest outline-none border-none cursor-pointer ${svc.status === 'Delivered' ? 'bg-emerald-100 text-emerald-700' : svc.status === 'Ready' ? 'bg-indigo-100 text-indigo-700' : 'bg-amber-100 text-amber-700'}`}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Ready">Ready</option>
                    <option value="Delivered">Delivered</option>
                  </select>
               </div>
            </div>
            <h3 className="text-xl font-black text-slate-900 uppercase mb-1 tracking-tight truncate leading-none group-hover:text-amber-600 transition-colors">{svc.brand} {svc.model}</h3>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6">{svc.customerName}</p>
            <div className="bg-slate-50 p-6 rounded-[2rem] mb-6 border border-slate-100 shadow-inner min-h-[80px] flex items-center">
               <p className="text-sm font-bold text-slate-600 italic leading-relaxed">"{svc.issue}"</p>
            </div>
            <div className="flex justify-between items-center pt-4 border-t border-slate-50">
               <div className="space-y-0.5">
                  <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest">Service Fee</p>
                  <p className="text-2xl font-black text-slate-900 tracking-tighter leading-none">{formatCurrency(svc.amountReceived)}</p>
               </div>
               <button onClick={() => handleEdit(svc)} className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-300 hover:text-slate-900 flex items-center justify-center transition-all active-tap shadow-inner"><i className="fas fa-edit text-sm"></i></button>
            </div>
          </div>
        )) : (
          <div className="col-span-full py-40 text-center bg-white rounded-[4rem] border-2 border-dashed border-slate-100 opacity-50">
             <i className="fas fa-wrench text-6xl mb-6 text-slate-200"></i>
             <p className="text-[12px] font-black uppercase tracking-[0.4em] text-slate-300 italic">No maintenance jobs in registry</p>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[1000] flex items-end md:items-center justify-center p-0 md:p-6 overflow-hidden">
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md animate-fade-in" onClick={() => setIsModalOpen(false)}></div>
          <div className="bg-white rounded-t-[4rem] md:rounded-[4rem] w-full max-w-2xl z-[1010] shadow-2xl relative animate-slide-up max-h-[96vh] flex flex-col overflow-hidden">
             
             <div className="p-10 md:p-14 pb-4 flex justify-between items-start shrink-0">
                <div>
                   <h3 className="text-3xl font-black text-slate-900 uppercase leading-none tracking-tighter">{editingService ? 'Modify Registry' : 'New Service Job'}</h3>
                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mt-3">Registry Protocol v4.2</p>
                </div>
                <button type="button" onClick={() => setIsModalOpen(false)} className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 hover:text-rose-500 transition-all active-tap flex items-center justify-center shadow-inner"><i className="fas fa-times text-xl"></i></button>
             </div>
             
             <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
                <div className="p-10 md:p-14 pt-4 perfect-scroll scrollbar-premium flex-1 space-y-8 overflow-y-auto">
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-2">
                         <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">Client Name</label>
                         <input required className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] text-sm font-black uppercase text-slate-950 outline-none focus:bg-white focus:border-amber-500 transition-all shadow-inner" value={formData.customerName} onChange={e => setFormData({...formData, customerName: e.target.value.toUpperCase()})} placeholder="FULL NAME..." />
                      </div>
                      <div className="space-y-2">
                         <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">Contact Digits</label>
                         <input required className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] text-sm font-black text-slate-950 outline-none focus:bg-white focus:border-amber-500 transition-all shadow-inner" value={formData.customerPhone} onChange={e => setFormData({...formData, customerPhone: e.target.value})} placeholder="01XXXXXXXXX" />
                      </div>
                      <div className="space-y-2">
                         <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">Asset Brand</label>
                         <input required className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] text-sm font-black uppercase text-slate-950 outline-none focus:bg-white focus:border-amber-500 transition-all shadow-inner" value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value.toUpperCase()})} placeholder="E.G. ROLEX" />
                      </div>
                      <div className="space-y-2">
                         <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">Model Reference</label>
                         <input required className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] text-sm font-black uppercase text-slate-950 outline-none focus:bg-white focus:border-amber-500 transition-all shadow-inner" value={formData.model} onChange={e => setFormData({...formData, model: e.target.value.toUpperCase()})} placeholder="E.G. SUBMARINER" />
                      </div>
                   </div>
                   
                   <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">Job Description / Reported Issue</label>
                      <textarea required className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-[2.5rem] text-sm font-bold text-slate-950 outline-none resize-none focus:bg-white focus:border-amber-500 transition-all shadow-inner" rows={3} value={formData.issue} onChange={e => setFormData({...formData, issue: e.target.value})} placeholder="DESCRIBE THE ISSUE..." />
                   </div>
                   
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-2">
                         <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">Fee Received (৳)</label>
                         <input type="number" required className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] text-xl font-black text-indigo-600 outline-none focus:bg-white focus:border-indigo-500 transition-all shadow-inner" value={formData.amountReceived || ''} onChange={e => setFormData({...formData, amountReceived: Number(e.target.value)})} placeholder="0" />
                      </div>
                      <div className="space-y-2">
                         <label className="text-[10px] font-black uppercase text-slate-400 ml-4 tracking-widest">Settlement Channel</label>
                         <div className="relative">
                            <select className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] text-xs font-black uppercase text-slate-950 outline-none focus:bg-white focus:border-amber-500 transition-all appearance-none cursor-pointer shadow-inner" value={formData.paymentMethod} onChange={e => setFormData({...formData, paymentMethod: e.target.value as any})}>
                               {paymentMethods.map(m => <option key={m} value={m}>{m}</option>)}
                            </select>
                            <i className="fas fa-chevron-down absolute right-6 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none text-xs"></i>
                         </div>
                      </div>
                   </div>
                </div>
                
                <div className="p-10 md:p-14 pt-4 border-t border-slate-50 bg-white shrink-0">
                   <div className="flex gap-4">
                      <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-6 text-slate-400 font-black uppercase text-[10px] tracking-widest active-tap">Abort</button>
                      <button type="submit" className="flex-[2] py-6 bg-slate-900 text-white rounded-[2rem] font-black uppercase text-[11px] tracking-[0.2em] shadow-2xl active-tap hover:bg-slate-800 transition-all flex items-center justify-center">
                        <i className="fas fa-check-circle mr-3 text-amber-500"></i> {editingService ? 'COMMIT UPDATES' : 'AUTHORIZE ENTRY'}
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

export default ServiceHub;