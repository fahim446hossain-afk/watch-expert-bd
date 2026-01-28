
import React, { useState } from 'react';
import { User, Shop, UserRole } from '../types';

interface UserManagementProps {
  users: User[];
  shops: Shop[];
  onAddUser: (user: User) => void;
}

const UserManagement: React.FC<UserManagementProps> = ({ users, shops, onAddUser }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<Omit<User, 'id'>>({ name: '', role: 'STAFF', email: '', assignedShopId: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddUser({ ...formData, id: 'u' + Date.now() });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">User Access Control</h2>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Manage Roles & Assignments</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-slate-900 text-white px-8 py-4 rounded-2xl text-[10px] font-black uppercase shadow-xl active-tap flex items-center">
          <i className="fas fa-user-plus mr-3 text-amber-500"></i> New User
        </button>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50">
            <tr>
              <th className="p-6 text-[10px] font-black uppercase text-slate-400">User Details</th>
              <th className="p-6 text-[10px] font-black uppercase text-slate-400 text-center">Role</th>
              <th className="p-6 text-[10px] font-black uppercase text-slate-400 text-right">Shop Assignment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {users.map(u => (
              <tr key={u.id}>
                <td className="p-6">
                   <p className="text-sm font-black text-slate-900">{u.name}</p>
                   <p className="text-xs font-bold text-slate-400">{u.email}</p>
                </td>
                <td className="p-6 text-center">
                   <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase ${u.role === 'OWNER' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
                      {u.role}
                   </span>
                </td>
                <td className="p-6 text-right text-xs font-bold uppercase text-slate-500">
                   {u.assignedShopId ? shops.find(s => s.id === u.assignedShopId)?.name : 'Enterprise-wide'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[600] flex items-center justify-center p-6">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <form onSubmit={handleSubmit} className="bg-white p-10 rounded-[3rem] w-full max-w-lg z-10 shadow-2xl space-y-6 animate-fade-in relative">
             <h3 className="text-2xl font-black text-slate-900 uppercase">Authorize User</h3>
             <div className="space-y-4">
                <input required className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl font-bold" placeholder="FULL NAME" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                <input required className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl font-bold" placeholder="EMAIL" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                <select className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl font-bold" value={formData.role} onChange={e => setFormData({...formData, role: e.target.value as UserRole})}>
                  <option value="STAFF">Staff (Sales Only)</option>
                  <option value="MANAGER">Manager (Shop Admin)</option>
                  <option value="OWNER">Owner (Super Admin)</option>
                </select>
                {formData.role !== 'OWNER' && (
                  <select className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl font-bold" value={formData.assignedShopId} onChange={e => setFormData({...formData, assignedShopId: e.target.value})}>
                    <option value="">Select Shop Assignment</option>
                    {shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                )}
             </div>
             <button type="submit" className="w-full py-5 bg-slate-900 text-white rounded-2xl font-black uppercase">Provision Access</button>
          </form>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
