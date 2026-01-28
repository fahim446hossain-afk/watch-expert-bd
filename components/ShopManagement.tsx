
import React, { useState } from 'react';
import { Shop } from '../types';

interface ShopManagementProps {
  shops: Shop[];
  onAddShop: (shop: Shop) => void;
}

const ShopManagement: React.FC<ShopManagementProps> = ({ shops, onAddShop }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  // Fix: Initialized missing fields 'manager' and 'fullAddress' to satisfy Omit<Shop, 'id'>
  const [formData, setFormData] = useState<Omit<Shop, 'id'>>({ 
    name: '', 
    location: '', 
    contact: '', 
    tagline: '',
    manager: '',
    fullAddress: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddShop({ ...formData, id: 's' + Date.now() });
    // Fix: Reset all form fields including the new ones
    setFormData({ name: '', location: '', contact: '', tagline: '', manager: '', fullAddress: '' });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Shop Registry</h2>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Enterprise Locations</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-slate-900 text-white px-8 py-4 rounded-2xl text-[10px] font-black uppercase shadow-xl active-tap flex items-center">
          <i className="fas fa-plus mr-3 text-amber-500"></i> New Location
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {shops.map(shop => (
          <div key={shop.id} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-2 h-full bg-slate-900"></div>
            <h3 className="text-lg font-black text-slate-900 uppercase mb-2">{shop.name}</h3>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6">{shop.tagline}</p>
            <div className="space-y-2 text-[10px] font-black uppercase text-slate-500">
               <div className="flex items-center"><i className="fas fa-location-dot w-6 text-amber-500"></i> {shop.location}</div>
               <div className="flex items-center"><i className="fas fa-phone w-6 text-amber-500"></i> {shop.contact}</div>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[600] flex items-center justify-center p-6">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <form onSubmit={handleSubmit} className="bg-white p-10 rounded-[3rem] w-full max-w-lg z-10 shadow-2xl space-y-6 relative animate-fade-in">
             <h3 className="text-2xl font-black text-slate-900 uppercase">Register Shop</h3>
             <div className="space-y-4">
                <input required className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl font-bold" placeholder="SHOP NAME" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                <input required className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl font-bold" placeholder="LOCATION" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} />
                <input required className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl font-bold" placeholder="CONTACT" value={formData.contact} onChange={e => setFormData({...formData, contact: e.target.value})} />
                <input required className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl font-bold" placeholder="TAGLINE" value={formData.tagline} onChange={e => setFormData({...formData, tagline: e.target.value})} />
                {/* Fix: Added inputs for manager and fullAddress */}
                <input required className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl font-bold" placeholder="MANAGER" value={formData.manager} onChange={e => setFormData({...formData, manager: e.target.value})} />
                <input required className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl font-bold" placeholder="FULL ADDRESS" value={formData.fullAddress} onChange={e => setFormData({...formData, fullAddress: e.target.value})} />
             </div>
             <button type="submit" className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black uppercase">Create Location</button>
          </form>
        </div>
      )}
    </div>
  );
};

export default ShopManagement;
