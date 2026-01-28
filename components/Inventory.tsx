import React, { useState, useMemo, useEffect } from 'react';
import { Product } from '../types';
import { 
  generateProductBarcode, 
  getBarcodeSVG, 
  downloadBarcodeImage 
} from '../utils/barcodeUtils';

interface InventoryProps {
  products: Product[];
  onAddProduct: (product: Omit<Product, 'id'>) => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onUpdateStock: (id: string, newStock: number) => void;
  shopName?: string;
}

type SortOption = 'brand-asc' | 'brand-desc' | 'value-asc' | 'value-desc';

const Inventory: React.FC<InventoryProps> = ({ products, onAddProduct, onEditProduct, onDeleteProduct, shopName = "WATCH EXPERT BD" }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('brand-asc');
  const [isManuallyEdited, setIsManuallyEdited] = useState(false);
  const [printFormat, setPrintFormat] = useState<'a4' | 'a5'>('a4');
  
  const [formData, setFormData] = useState<Omit<Product, 'id'>>({
    brand: '', model: '', cost: 0, mrp: 0, stock: 0, warranty: '1 Year', warrantyType: 'Movement', barcode: ''
  });

  useEffect(() => {
    if (!editingProduct && !isManuallyEdited && formData.brand && formData.model) {
      const suggested = generateProductBarcode(formData.brand, formData.model);
      setFormData(prev => ({ ...prev, barcode: suggested }));
    }
  }, [formData.brand, formData.model, editingProduct, isManuallyEdited]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return products.filter(p => 
      `${p.brand} ${p.model}`.toLowerCase().includes(query) || 
      (p.barcode && p.barcode.toLowerCase().includes(query))
    );
  }, [products, searchQuery]);

  const groupedByBrand = useMemo(() => {
    const map: Record<string, { items: Product[], totalValuation: number, totalStock: number }> = {};
    for (const p of filteredProducts) {
      const normalizedBrand = p.brand.trim().toUpperCase();
      if (!map[normalizedBrand]) {
        map[normalizedBrand] = { items: [], totalValuation: 0, totalStock: 0 };
      }
      map[normalizedBrand].items.push(p);
      map[normalizedBrand].totalValuation += (p.cost * p.stock);
      map[normalizedBrand].totalStock += p.stock;
    }
    return map;
  }, [filteredProducts]);

  const sortedBrands = useMemo(() => {
    return Object.keys(groupedByBrand).sort((a, b) => {
      if (sortBy === 'brand-asc') return a.localeCompare(b);
      if (sortBy === 'brand-desc') return b.localeCompare(a);
      if (sortBy === 'value-desc') return groupedByBrand[b].totalValuation - groupedByBrand[a].totalValuation;
      return groupedByBrand[a].totalValuation - groupedByBrand[b].totalValuation;
    });
  }, [groupedByBrand, sortBy]);

  const handlePrintVault = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const isA5 = printFormat === 'a5';
    const pageWidth = isA5 ? '148mm' : '210mm';
    const pageHeight = isA5 ? '210mm' : '297mm';

    const maxRows = isA5 ? 22 : 32;
    const rowsHtml = products.slice(0, maxRows).map((p, idx) => `
      <tr style="border-bottom: 1px solid #f1f5f9;">
        <td style="padding: 8px 5px; font-weight: 800; font-size: ${isA5 ? '8px' : '10px'}; color: #94a3b8;">${idx + 1}</td>
        <td style="padding: 8px 5px; font-weight: 900; text-transform: uppercase; font-size: ${isA5 ? '8px' : '10px'};">${p.brand}</td>
        <td style="padding: 8px 5px; font-size: ${isA5 ? '8px' : '10px'};">${p.model}</td>
        <td style="padding: 8px 5px; text-align: center; font-weight: 900; font-size: ${isA5 ? '8px' : '10px'}; color: ${p.stock < 3 ? '#ef4444' : '#0f172a'};">${p.stock}</td>
        <td style="padding: 8px 5px; text-align: right; font-weight: 800; font-size: ${isA5 ? '8px' : '10px'};">৳${p.mrp.toLocaleString()}</td>
      </tr>
    `).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Vault Stock Registry</title>
          <style>
            @page { size: ${printFormat} portrait; margin: 0; }
            body { font-family: 'Inter', system-ui, sans-serif; color: #0f172a; margin: 0; padding: 0; width: ${pageWidth}; height: ${pageHeight}; overflow: hidden; }
            .page { padding: 10mm; height: calc(${pageHeight} - 20mm); display: flex; flex-direction: column; justify-content: space-between; box-sizing: border-box; background: white; }
            .header { display: flex; justify-content: space-between; border-bottom: 3px solid #000; padding-bottom: 3mm; margin-bottom: 3mm; align-items: flex-end; }
            h1 { font-size: ${isA5 ? '18px' : '22px'}; font-weight: 900; margin: 0; text-transform: uppercase; }
            table { width: 100%; border-collapse: collapse; }
            th { text-align: left; font-size: 8px; text-transform: uppercase; font-weight: 900; color: #94a3b8; padding: 8px; border-bottom: 1.5px solid #000; }
            .footer { text-align: center; font-size: 7px; color: #cbd5e1; font-weight: 800; text-transform: uppercase; letter-spacing: 3px; border-top: 1px solid #f1f5f9; padding-top: 3mm; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <div class="page">
            <div>
              <div class="header">
                <div>
                  <h1>VAULT REGISTRY</h1>
                  <p style="font-size: 8px; font-weight: 900; color: #f59e0b; margin: 0;">OFFICIAL ASSET AUDIT</p>
                </div>
                <div style="text-align: right;">
                   <p style="font-weight: 900; font-size: 10px; margin: 0;">${shopName.toUpperCase()}</p>
                   <p style="font-size: 7px; color: #94a3b8;">${new Date().toLocaleDateString()}</p>
                </div>
              </div>
              <table>
                <thead><tr><th>#</th><th>Brand</th><th>Model</th><th style="text-align:center;">Qty</th><th style="text-align:right;">MRP</th></tr></thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
            <div class="footer">CERTIFIED STOCK STATUS Hub • SECURE COMPLIANCE</div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setIsManuallyEdited(false);
    setFormData({ brand: '', model: '', cost: 0, mrp: 0, stock: 0, warranty: '1 Year', warrantyType: 'Movement', barcode: '' });
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setIsManuallyEdited(true); 
    setFormData({ ...product });
    setIsModalOpen(true);
  };

  const handleDownloadPhoto = (e: React.MouseEvent, p: Product | Omit<Product, 'id'>) => {
    e.stopPropagation();
    const barcode = p.barcode || generateProductBarcode(p.brand, p.model);
    downloadBarcodeImage(barcode, p.mrp, p.brand, p.model);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalBarcode = formData.barcode || generateProductBarcode(formData.brand, formData.model);
    const finalData = { ...formData, barcode: finalBarcode, brand: formData.brand.trim().toUpperCase() };
    if (editingProduct) onEditProduct({ ...finalData, id: editingProduct.id } as Product);
    else onAddProduct(finalData);
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-10 pb-20">
      {/* Header Panel */}
      <div className="p-8 md:p-12 rounded-[3.5rem] bg-slate-900 text-white shadow-2xl flex flex-col md:flex-row justify-between items-center relative overflow-hidden shrink-0 gap-6">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full -mr-32 -mt-32 blur-3xl"></div>
        <div className="relative z-10">
          <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tight font-heading leading-none">Stock Vault</h1>
          <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.4em] mt-3">Asset Registry • {products.length} Items</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-4 relative z-10 w-full md:w-auto">
          <div className="flex bg-white/5 backdrop-blur-md p-1 rounded-xl border border-white/10 shrink-0">
            <button onClick={() => setPrintFormat('a5')} className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${printFormat === 'a5' ? 'bg-amber-500 text-slate-900' : 'text-slate-400'}`}>A5</button>
            <button onClick={() => setPrintFormat('a4')} className={`px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${printFormat === 'a4' ? 'bg-amber-500 text-slate-900' : 'text-slate-400'}`}>A4</button>
          </div>
          <button onClick={handlePrintVault} className="bg-white/10 text-white px-8 py-4 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-white/20 transition-all border border-white/10 flex-1 sm:flex-none">
            <i className="fas fa-print mr-2 text-amber-500"></i> PRINT VAULT
          </button>
          <button onClick={openAddModal} className="w-14 h-14 bg-amber-500 rounded-xl flex items-center justify-center transition-all active-tap shadow-2xl shrink-0">
            <i className="fas fa-plus text-xl text-white"></i>
          </button>
        </div>
      </div>

      {/* Search Console */}
      <div className="relative group shrink-0 px-2">
        <i className="fas fa-search absolute left-8 top-1/2 -translate-y-1/2 text-slate-300"></i>
        <input 
          type="text" 
          placeholder="Search by SKU, Model or Brand..." 
          className="w-full pl-14 pr-6 py-5 bg-white border border-slate-100 rounded-[2.2rem] text-sm font-black focus:shadow-xl transition-all outline-none text-slate-900 uppercase shadow-sm" 
          value={searchQuery} 
          onChange={(e) => setSearchQuery(e.target.value)} 
        />
      </div>

      {/* Brand Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 px-2">
        {sortedBrands.map(brand => (
          <div key={brand} className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm flex flex-col hover:shadow-2xl transition-all h-auto min-h-[300px]">
            <div className="flex justify-between items-center mb-6 border-b border-slate-50 pb-4 shrink-0">
              <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">{brand}</h2>
              <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">{groupedByBrand[brand].items.length} SKUS</span>
            </div>
            <div className="space-y-4">
              {groupedByBrand[brand].items.map((p) => (
                <div key={p.id} onClick={() => openEditModal(p)} className="p-5 rounded-[1.8rem] bg-slate-50/50 border border-transparent hover:border-amber-100 hover:bg-amber-50/30 transition-all cursor-pointer flex justify-between items-center group">
                  <div className="flex-1 overflow-hidden">
                    <p className="text-[15px] font-black uppercase text-slate-800 truncate mb-1 leading-none group-hover:text-amber-600 transition-colors">{p.model}</p>
                    <div className="flex items-center space-x-2">
                       <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">STOCK: {p.stock}</span>
                       <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                       <span className="text-[9px] font-black text-indigo-500 uppercase">{p.barcode}</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4 ml-4">
                    <p className="text-base font-black text-slate-900">৳{p.mrp.toLocaleString()}</p>
                    <button onClick={(e) => handleDownloadPhoto(e, p)} className="w-10 h-10 bg-white border border-slate-100 rounded-xl flex items-center justify-center text-slate-400 hover:text-amber-600 shadow-sm active-tap"><i className="fas fa-image text-xs"></i></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[600] flex items-center justify-center p-4 md:p-10 overflow-y-auto no-print">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md animate-fade-in" onClick={() => setIsModalOpen(false)}></div>
          <div className="bg-white rounded-[3.5rem] w-full max-w-3xl z-10 animate-slide-up relative shadow-2xl my-auto">
            
            <div className="p-8 md:p-14 pb-4 flex justify-between items-start">
              <div>
                <h3 className="text-3xl font-black text-slate-900 uppercase leading-none tracking-tighter">{editingProduct ? 'Modify Asset' : 'New Vault Entry'}</h3>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mt-3">Registry Protocol v4.2</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 hover:text-rose-500 transition-all active-tap shadow-inner"><i className="fas fa-times"></i></button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-8 md:p-14 pt-4 space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Brand Identity</label>
                    <input type="text" required className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl text-base font-black uppercase focus:border-amber-500 focus:bg-white outline-none text-slate-900 transition-all" value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value.toUpperCase()})} />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Model Reference</label>
                    <input type="text" required className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl text-base font-black uppercase focus:border-amber-500 focus:bg-white outline-none text-slate-900 transition-all" value={formData.model} onChange={e => setFormData({...formData, model: e.target.value.toUpperCase()})} />
                  </div>
                </div>

                <div className="bg-slate-50 rounded-[2.5rem] p-8 border-2 border-dashed border-slate-200">
                  <div className="flex flex-col lg:flex-row gap-8 items-center">
                    <div className="flex-1 space-y-4 w-full">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase text-slate-400 ml-1 tracking-widest">Registry SKU</label>
                        <input type="text" className="w-full bg-white border border-slate-200 rounded-xl px-5 py-4 text-sm font-black text-slate-900 outline-none focus:border-amber-500 transition-all uppercase" value={formData.barcode} onChange={(e) => { setFormData({...formData, barcode: e.target.value.toUpperCase()}); setIsManuallyEdited(true); }} />
                      </div>
                      <button type="button" onClick={(e) => handleDownloadPhoto(e, formData)} className="w-full py-5 bg-amber-500 text-slate-900 rounded-xl text-[11px] font-black uppercase tracking-[0.2em] active-tap shadow-lg"><i className="fas fa-download mr-3"></i> Download Tag Photo</button>
                    </div>
                    <div className="w-full lg:w-64 bg-white p-6 rounded-3xl shadow-xl border border-slate-100 flex flex-col items-center">
                      <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest mb-4">Tag Preview</p>
                      <div className="w-full overflow-hidden flex justify-center">
                        <div dangerouslySetInnerHTML={{ __html: getBarcodeSVG(formData.barcode || 'SAMPLE', formData.mrp || 0, formData.brand || 'BRAND', formData.model || 'MODEL') }} className="scale-[0.5] origin-top" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Warranty Period</label>
                    <input 
                      type="text" 
                      required 
                      className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl text-base font-black uppercase focus:border-amber-500 focus:bg-white outline-none text-slate-900 transition-all" 
                      placeholder="e.g. 1 Year, 6 Months"
                      value={formData.warranty} 
                      onChange={e => setFormData({...formData, warranty: e.target.value.toUpperCase()})} 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-slate-400 ml-2 tracking-widest">Warranty Type</label>
                    <input 
                      type="text" 
                      required 
                      className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl text-base font-black uppercase focus:border-amber-500 focus:bg-white outline-none text-slate-900 transition-all" 
                      placeholder="e.g. Movement, Battery"
                      value={formData.warrantyType} 
                      onChange={e => setFormData({...formData, warrantyType: e.target.value.toUpperCase()})} 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 md:gap-8">
                  <div className="space-y-2"><label className="text-[10px] font-black uppercase text-slate-400 block text-center tracking-widest">Cost Unit</label><input type="number" required className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black text-center text-slate-900 outline-none focus:border-indigo-500" value={formData.cost || ''} onChange={e => setFormData({...formData, cost: Number(e.target.value)})} /></div>
                  <div className="space-y-2"><label className="text-[10px] font-black uppercase text-amber-500 block text-center tracking-widest">Retail MRP</label><input type="number" required className="w-full p-5 bg-amber-50 border-2 border-amber-200 rounded-2xl font-black text-center text-amber-600 outline-none focus:border-amber-500" value={formData.mrp || ''} onChange={e => setFormData({...formData, mrp: Number(e.target.value)})} /></div>
                  <div className="space-y-2"><label className="text-[10px] font-black uppercase text-slate-400 block text-center tracking-widest">Stock</label><input type="number" required className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl font-black text-center text-slate-900 outline-none focus:border-emerald-500" value={formData.stock || ''} onChange={e => setFormData({...formData, stock: Number(e.target.value)})} /></div>
                </div>

                <div className="flex gap-4 pt-8">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-6 text-slate-400 font-black uppercase text-[10px] tracking-widest active-tap">Abort</button>
                  <button type="submit" className="flex-[2] py-6 bg-slate-900 text-white rounded-[2rem] font-black uppercase text-[12px] tracking-widest shadow-2xl active-tap hover:bg-slate-800 transition-all flex items-center justify-center">
                    <i className="fas fa-check-circle mr-3 text-amber-500"></i> {editingProduct ? 'Commit Updates' : 'Authorize Entry'}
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