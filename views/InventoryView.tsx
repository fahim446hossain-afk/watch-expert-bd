
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Product } from '../models/types';

interface InventoryProps {
  products: Product[];
  onAddProduct: (product: Omit<Product, 'id'>) => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onUpdateStock: (id: string, newStock: number) => void;
}

const InventoryView: React.FC<InventoryProps> = ({ products, onAddProduct, onEditProduct, onDeleteProduct, onUpdateStock }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [viewingProduct, setViewingProduct] = useState<Product | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  
  // Fixed: Added barcode property to match Omit<Product, 'id'>
  const [formData, setFormData] = useState<Omit<Product, 'id'>>({
    brand: '', model: '', cost: 0, mrp: 0, stock: 0, warranty: '1 Year', warrantyType: 'Brand Warranty', barcode: ''
  });

  const filteredProducts = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return products;
    return products.filter(p => `${p.brand} ${p.model}`.toLowerCase().includes(query));
  }, [products, searchQuery]);

  const brands = useMemo(() => {
    const b = Array.from(new Set(filteredProducts.map(p => p.brand)));
    return b.sort();
  }, [filteredProducts]);

  return (
    <div className="animate-fade-in space-y-6 pb-24 px-1">
      <div className="p-6 rounded-[2rem] bg-slate-900 text-white shadow-xl flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black tracking-tight leading-none mb-1 uppercase">Vault Stock</h1>
          <p className="text-sm font-medium text-white/60">Inventory Registry</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center active-tap">
          <i className="fas fa-plus"></i>
        </button>
      </div>

      <div className="relative group">
        <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-slate-300"></i>
        <input 
          ref={searchInputRef}
          type="text" 
          placeholder="Filter SKU / Model..." 
          className="w-full pl-12 pr-4 py-4 bg-white border border-slate-100 rounded-[1.5rem] text-sm font-bold focus:border-amber-500 outline-none shadow-sm"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {brands.map(brand => (
          <div key={brand} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-50 pb-2">{brand}</h3>
            <div className="space-y-3">
              {filteredProducts.filter(p => p.brand === brand).map(p => (
                <div key={p.id} className="flex justify-between items-center group cursor-pointer" onClick={() => { setViewingProduct(p); setIsViewOpen(true); }}>
                  <p className="text-sm font-bold text-slate-900 truncate flex-1 uppercase tracking-tighter group-hover:text-amber-600 transition-colors">{p.model}</p>
                  <div className="text-right">
                    <p className="text-xs font-black text-slate-900">৳{p.mrp.toLocaleString()}</p>
                    <p className={`text-[9px] font-bold uppercase ${p.stock < 3 ? 'text-rose-500' : 'text-slate-400'}`}>{p.stock} units</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default InventoryView;
