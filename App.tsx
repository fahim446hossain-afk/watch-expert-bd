
import React, { useState, useEffect, useCallback } from 'react';
import { Product, Customer, Sale, AppView, Expense, Shop, Transfer, AuthUser, User, SaleItem, ServiceRecord } from './types';
import { db } from './services/dbService';
import { syncService } from './services/syncService';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import Sales from './components/Sales';
import Invoice from './components/Invoice';
import Expenses from './components/Expenses';
import Reports from './components/Reports';
import CustomerDetails from './components/CustomerDetails';
import Customers from './components/Customers';
import WarrantyRegistry from './components/WarrantyRegistry';
import Transfers from './components/Transfers';
import Settings from './components/Settings';
import ExchangeWizard from './components/ExchangeWizard';
import Login from './components/Login';
import ServiceHub from './components/ServiceHub';
import { DEFAULT_SYSTEM_INSTRUCTION } from './services/geminiService';
import { LogoIcon } from './components/LogoIcon';

const AUTH_KEY = 'chronos_auth_session';

const App: React.FC = () => {
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [exchangeSourceSale, setExchangeSourceSale] = useState<Sale | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [activeInvoice, setActiveInvoice] = useState<Sale | null>(null);

  const [shops] = useState<Shop[]>([
    { id: 's1', name: 'Main Branch (Bashundhara)', location: 'Level 4, Block A', contact: '017XXXXXXXX', tagline: 'Watch Sales & Service', manager: 'Habib Ullah', fullAddress: 'Bashundhara City Shopping Mall, Dhaka' },
    { id: 's2', name: 'Dhanmondi Outlet', location: 'Shimanto Square', contact: '018XXXXXXXX', tagline: 'Premium Collection', manager: 'Md. Fahim', fullAddress: 'Shimanto Square, Dhanmondi, Dhaka' },
    { id: 's3', name: 'Uttara Hub', location: 'Zamzam Tower', contact: '019XXXXXXXX', tagline: 'Elite Timepieces', manager: 'Rahat Ahmed', fullAddress: 'Zamzam Tower, Sector 13, Uttara' }
  ]);

  const [shopSettings, setShopSettings] = useState({
    name: 'Watch Expert BD',
    phone: '017XXXXXXXX',
    tagline: 'Watch Sales and Service',
    address: 'Bashundhara City, Dhaka',
    customLogo: '',
    aiSettings: { systemInstruction: DEFAULT_SYSTEM_INSTRUCTION }
  });

  const refreshDataFromDB = useCallback(async () => {
    const [p, s, c, e, t, sv] = await Promise.all([
      db.getAll<Product>('products'),
      db.getAll<Sale>('sales'),
      db.getAll<Customer>('customers'),
      db.getAll<Expense>('expenses'),
      db.getAll<Transfer>('transfers'),
      db.getAll<ServiceRecord>('services')
    ]);
    setProducts(p || []);
    setSales((s || []).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    setCustomers(c || []);
    setExpenses(e || []);
    setTransfers(t || []);
    setServices(sv || []);
  }, []);

  useEffect(() => {
    const initApp = async () => {
      try {
        await db.init();
        await refreshDataFromDB();
        
        const u = await db.getAll<User>('users');
        const st = await db.getAll<any>('settings');

        if (u.length === 0) {
          const defaultAdmin = { id: 'admin-001', name: 'Habib Ullah', role: 'OWNER' as const, email: 'admin' };
          await db.save('users', defaultAdmin);
          setUsers([defaultAdmin]);
        } else {
          setUsers(u);
        }

        if (st.length > 0) {
          const saved = st[0];
          setShopSettings({
            name: saved.shopName || 'Watch Expert BD',
            phone: saved.shopPhone || '017XXXXXXXX',
            tagline: saved.shopTagline || 'Watch Sales and Service',
            address: saved.shopAddress || 'Bashundhara City, Dhaka',
            customLogo: saved.customLogo || '',
            aiSettings: saved.aiSettings || { systemInstruction: DEFAULT_SYSTEM_INSTRUCTION }
          });
        }

        const session = localStorage.getItem(AUTH_KEY);
        if (session) setAuthUser(JSON.parse(session));

        setIsLoaded(true);
        syncService.syncAll();
      } catch (err) {
        console.error("Database initialization failed:", err);
      }
    };
    initApp();
  }, [refreshDataFromDB]);

  useEffect(() => {
    const handleOnline = () => { setIsOnline(true); syncService.syncAll(); };
    const handleOffline = () => setIsOnline(false);
    const handleSyncComplete = () => refreshDataFromDB();

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('app-sync-complete', handleSyncComplete);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('app-sync-complete', handleSyncComplete);
    };
  }, [refreshDataFromDB]);

  const handleAddService = async (service: Omit<ServiceRecord, 'id' | 'serviceNumber' | 'status'>) => {
    const id = 'sv-' + Date.now();
    const serviceNumber = 'JOB-' + Date.now().toString().slice(-6);
    
    const cleanName = service.customerName.trim().toUpperCase();
    const cleanPhone = service.customerPhone.trim();

    let existingCustomer = customers.find(c => 
      (cleanPhone && c.phone === cleanPhone) || 
      c.name.trim().toUpperCase() === cleanName
    );

    let finalCustomerId = '';

    if (existingCustomer) {
      finalCustomerId = existingCustomer.id;
      const updatedCustomer: Customer = {
        ...existingCustomer,
        purchaseHistory: existingCustomer.purchaseHistory || [],
        serviceHistory: [...(existingCustomer.serviceHistory || []), id]
      };
      setCustomers(prev => prev.map(c => c.id === updatedCustomer.id ? updatedCustomer : c));
      await db.save('customers', updatedCustomer);
      await syncService.queueSync({ type: 'CUSTOMER', action: 'UPDATE', payload: updatedCustomer });
    } else {
      finalCustomerId = 'cust-' + Date.now();
      const newCustomer: Customer = {
        id: finalCustomerId,
        name: cleanName,
        phone: cleanPhone,
        address: '',
        totalPurchase: 0,
        purchaseHistory: [],
        serviceHistory: [id]
      };
      setCustomers(prev => [newCustomer, ...prev]);
      await db.save('customers', newCustomer);
      await syncService.queueSync({ type: 'CUSTOMER', action: 'CREATE', payload: newCustomer });
    }

    const newService: ServiceRecord = { ...service, id, serviceNumber, status: 'Pending', customerId: finalCustomerId };
    setServices(prev => [newService, ...prev]);
    await db.save('services', newService);
    syncService.queueSync({ type: 'SERVICE', action: 'CREATE', payload: newService });
  };

  const handleUpdateService = async (updatedService: ServiceRecord) => {
    setServices(prev => prev.map(s => s.id === updatedService.id ? updatedService : s));
    await db.save('services', updatedService);
    syncService.queueSync({ type: 'SERVICE', action: 'UPDATE', payload: updatedService });
  };

  const handleUpdateServiceStatus = async (id: string, status: ServiceRecord['status']) => {
    const service = services.find(s => s.id === id);
    if (!service) return;
    const updated = { ...service, status };
    handleUpdateService(updated);
  };

  const handleStartExchange = (sale: Sale) => {
    setExchangeSourceSale(sale);
    setActiveInvoice(null);
    setActiveView('exchange_wizard');
  };

  const handleAddSale = async (data: Omit<Sale, 'id' | 'invoiceNumber'>, returnedItems?: SaleItem[]) => {
    const saleId = 's' + Math.random().toString(36).substr(2, 9);
    const prefix = data.isExchange ? 'EXC-' : 'INV-';
    const invoiceNumber = `${prefix}${Date.now().toString().slice(-6)}`;
    
    const newSale: Sale = { 
      ...data, 
      id: saleId, 
      invoiceNumber, 
      isSynced: false, 
      paymentStatus: 'Paid',
      returnedItems: returnedItems || data.returnedItems || [] 
    };
    
    setSales(prev => [newSale, ...prev]);
    await db.save('sales', newSale);
    
    const updatedProducts = products.map(p => {
        let currentStock = p.stock;
        const soldItem = data.items.find(si => si.product.id === p.id);
        if (soldItem) currentStock -= soldItem.qty;
        
        const finalReturns = returnedItems || data.returnedItems;
        if (finalReturns) {
            const returned = finalReturns.find(ri => ri.product.id === p.id);
            if (returned) currentStock += returned.qty;
        }
        return { ...p, stock: currentStock };
    });
    
    setProducts(updatedProducts);
    await db.saveAll('products', updatedProducts);

    const cleanName = (data.customerName || '').trim().toUpperCase();
    const cleanPhone = (data.customerPhone || '').trim();

    const existingCustomer = customers.find(c => 
      (cleanPhone && c.phone === cleanPhone) || 
      c.name.trim().toUpperCase() === cleanName
    );
    
    if (existingCustomer) {
      const updatedCustomer: Customer = {
        ...existingCustomer,
        totalPurchase: existingCustomer.totalPurchase + data.grandTotal,
        purchaseHistory: [...(existingCustomer.purchaseHistory || []), saleId],
        serviceHistory: existingCustomer.serviceHistory || []
      };
      setCustomers(prev => prev.map(c => c.id === updatedCustomer.id ? updatedCustomer : c));
      await db.save('customers', updatedCustomer);
      await syncService.queueSync({ type: 'CUSTOMER', action: 'UPDATE', payload: updatedCustomer });
    } else if (cleanName && cleanName !== "WALK-IN CUSTOMER") {
      const newCustomer: Customer = {
        id: data.customerId || 'cust-' + Date.now(),
        name: cleanName,
        phone: cleanPhone,
        address: (data.customerAddress || '').trim().toUpperCase(),
        totalPurchase: data.grandTotal,
        purchaseHistory: [saleId],
        serviceHistory: []
      };
      setCustomers(prev => [newCustomer, ...prev]);
      await db.save('customers', newCustomer);
      await syncService.queueSync({ type: 'CUSTOMER', action: 'CREATE', payload: newCustomer });
    }

    await syncService.queueSync({ type: 'SALE', action: 'CREATE', payload: newSale });
    setActiveInvoice(newSale);
  };

  const handleAddTransfer = async (data: Omit<Transfer, 'id' | 'transferNumber'>) => {
    const transferId = 'trf-' + Date.now();
    const transferNumber = `TRF-${Math.floor(100000 + Math.random() * 900000)}`;
    const newTransfer: Transfer = { ...data, id: transferId, transferNumber, status: 'Pending' };

    setTransfers(prev => [newTransfer, ...prev]);
    await db.save('transfers', newTransfer);

    const updatedProducts = products.map(p => {
      const item = data.items.find(it => it.product.id === p.id);
      return item ? { ...p, stock: p.stock - item.qty } : p;
    });

    setProducts(updatedProducts);
    await db.saveAll('products', updatedProducts);
    await syncService.queueSync({ type: 'TRANSFER', action: 'CREATE', payload: newTransfer });
  };

  const handleLogout = () => {
    setAuthUser(null);
    localStorage.removeItem(AUTH_KEY);
    setActiveView('dashboard');
  };

  if (!isLoaded) return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-950 text-white p-6">
      <div className="w-16 h-16 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mb-6"></div>
      <p className="text-[10px] font-black uppercase tracking-[0.4em]">Initializing Security Protocols...</p>
    </div>
  );

  if (!authUser) return <Login onLogin={(u) => { setAuthUser(u); localStorage.setItem(AUTH_KEY, JSON.stringify(u)); }} onRegister={(u) => { db.save('users', u); setUsers([...users, u]); }} registeredUsers={users} customLogo={shopSettings.customLogo} />;

  return (
    <div className="min-h-screen w-full flex bg-[#f8fafc] font-sans relative">
      <aside className="fixed left-6 top-6 bottom-6 w-64 bg-slate-900 rounded-[2.5rem] p-8 text-white flex flex-col shadow-2xl z-[100] no-print hidden lg:flex">
        <div className="mb-12 flex items-center space-x-4">
          <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center border border-white/10">
            <LogoIcon className="text-amber-500 w-6 h-6" customLogo={shopSettings.customLogo} />
          </div>
          <div className="overflow-hidden">
            <h1 className="text-[10px] font-black tracking-[0.2em] text-white uppercase truncate">{shopSettings.name}</h1>
            <p className="text-[8px] font-black text-amber-500/60 uppercase tracking-widest">{authUser.name}</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto pr-2 scrollbar-premium">
          <SidebarLink icon="fa-chart-pie" label="DASHBOARD" active={activeView === 'dashboard'} onClick={() => setActiveView('dashboard')} />
          <SidebarLink icon="fa-box-open" label="STOCK VAULT" active={activeView === 'inventory'} onClick={() => setActiveView('inventory')} />
          <SidebarLink icon="fa-cash-register" label="SALES HUB" active={activeView === 'sales'} onClick={() => setActiveView('sales')} />
          <SidebarLink icon="fa-wrench" label="SERVICES" active={activeView === 'services'} onClick={() => setActiveView('services')} />
          <SidebarLink icon="fa-truck-fast" label="TRANSFERS" active={activeView === 'transfers'} onClick={() => setActiveView('transfers')} />
          <SidebarLink icon="fa-shield-halved" label="WARRANTIES" active={activeView === 'warranty_registry'} onClick={() => setActiveView('warranty_registry')} />
          <SidebarLink icon="fa-users" label="REGISTRY" active={activeView === 'customers' || activeView === 'customer_details'} onClick={() => setActiveView('customers')} />
          <SidebarLink icon="fa-file-invoice-dollar" label="REPORTS" active={activeView === 'reports'} onClick={() => setActiveView('reports')} />
          <SidebarLink icon="fa-cog" label="SETTINGS" active={activeView === 'settings'} onClick={() => setActiveView('settings')} />
        </nav>
        <button onClick={handleLogout} className="mt-8 flex items-center space-x-4 p-4 text-rose-400 hover:text-rose-300 transition-colors uppercase font-black text-[10px] tracking-widest active-tap">
          <i className="fas fa-sign-out-alt"></i>
          <span>Secure Exit</span>
        </button>
      </aside>

      <main className="flex-1 lg:ml-72 flex flex-col">
        <header className="lg:hidden flex items-center justify-between px-6 py-8 bg-[#f8fafc]/80 backdrop-blur-md sticky top-0 z-50 no-print">
          <div className="flex items-center space-x-3">
            <LogoIcon className="w-7 h-7 text-slate-900" customLogo={shopSettings.customLogo} />
            <h1 className="text-[11px] font-black text-slate-900 uppercase tracking-[0.2em]">{activeView.replace('_', ' ')}</h1>
          </div>
          <div className={`px-2.5 py-1 rounded-full flex items-center space-x-1.5 border ${isOnline ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-rose-50 border-rose-100 text-rose-600'}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse'}`}></span>
            <p className="text-[8px] font-black uppercase tracking-widest">{isOnline ? 'Live' : 'Local'}</p>
          </div>
        </header>

        <div className="px-4 lg:px-10 pt-4 lg:pt-10 pb-40 lg:pb-12 flex-1">
          <div className="max-w-7xl mx-auto">
            {activeView === 'dashboard' && <Dashboard products={products} sales={sales} expenses={expenses} onNavigate={setActiveView} shopName={shopSettings.name} shopTagline={shopSettings.tagline} customLogo={shopSettings.customLogo} />}
            {activeView === 'inventory' && <Inventory products={products} onAddProduct={(p) => { const np = {...p, id: 'p'+Date.now()}; db.save('products', np); setProducts([np, ...products]); syncService.queueSync({type: 'PRODUCT', action: 'CREATE', payload: np}); }} onEditProduct={(p) => { db.save('products', p); setProducts(products.map(pr => pr.id === p.id ? p : pr)); syncService.queueSync({type: 'PRODUCT', action: 'UPDATE', payload: p}); }} onDeleteProduct={(id) => { db.delete('products', id); setProducts(products.filter(p => p.id !== id)); syncService.queueSync({type: 'PRODUCT', action: 'DELETE', payload: {id}}); }} onUpdateStock={(id, s) => { const p = products.find(prod => prod.id === id); if(p) { const np = {...p, stock: s}; db.save('products', np); setProducts(products.map(pr => pr.id === id ? np : pr)); syncService.queueSync({type: 'PRODUCT', action: 'UPDATE', payload: np}); } }} />}
            {activeView === 'sales' && <Sales sales={sales} products={products} customers={customers} onAddSale={handleAddSale} onGenerateInvoice={setActiveInvoice} onStartExchange={handleStartExchange} onVoidSale={(id) => { db.delete('sales', id); setSales(sales.filter(s => s.id !== id)); syncService.queueSync({type: 'SALE', action: 'DELETE', payload: {id}}); }} />}
            {activeView === 'customers' && <Customers customers={customers} onAddCustomer={(c) => { db.save('customers', c); setCustomers([c, ...customers]); syncService.queueSync({type: 'CUSTOMER', action: 'CREATE', payload: c}); }} onUpdateCustomer={(c) => { db.save('customers', c); setCustomers(customers.map(cust => cust.id === c.id ? c : cust)); syncService.queueSync({type: 'CUSTOMER', action: 'UPDATE', payload: c}); }} onSelectCustomer={(id) => { setSelectedCustomerId(id); setActiveView('customer_details'); }} />}
            {activeView === 'customer_details' && selectedCustomerId && (
              <CustomerDetails customer={customers.find(c => c.id === selectedCustomerId)!} sales={sales} services={services} onBack={() => setActiveView('customers')} onViewInvoice={setActiveInvoice} onExchangeSale={handleStartExchange} />
            )}
            {activeView === 'exchange_wizard' && exchangeSourceSale && (
              <ExchangeWizard sourceSale={exchangeSourceSale} products={products} onCancel={() => { setExchangeSourceSale(null); setActiveView('sales'); }} onComplete={handleAddSale} />
            )}
            {activeView === 'reports' && <Reports sales={sales} expenses={expenses} products={products} stockLogs={[]} customers={customers} services={services} onGenerateInvoice={setActiveInvoice} shopName={shopSettings.name} customLogo={shopSettings.customLogo} />}
            {activeView === 'warranty_registry' && <WarrantyRegistry sales={sales} onViewInvoice={setActiveInvoice} />}
            {activeView === 'transfers' && <Transfers transfers={transfers} products={products} shops={shops} onAddTransfer={handleAddTransfer} shopName={shopSettings.name} shopAddress={shopSettings.address} shopPhone={shopSettings.phone} customLogo={shopSettings.customLogo} shopTagline={shopSettings.tagline} authUser={authUser} />}
            {activeView === 'services' && <ServiceHub services={services} onAddService={handleAddService} onUpdateService={handleUpdateService} onUpdateStatus={handleUpdateServiceStatus} shopName={shopSettings.name} shopAddress={shopSettings.address} shopPhone={shopSettings.phone} shopTagline={shopSettings.tagline} customLogo={shopSettings.customLogo} />}
            {activeView === 'settings' && <Settings customLogo={shopSettings.customLogo} shopName={shopSettings.name} shopPhone={shopSettings.phone} shopTagline={shopSettings.tagline} shopAddress={shopSettings.address} aiSettings={shopSettings.aiSettings} onUpdateSetting={(k, v) => { setShopSettings(prev => ({...prev, [k]: v})); db.save('settings', {...shopSettings, [k]: v, id: 'singleton_settings'}); }} />}
          </div>
        </div>
      </main>

      <nav className="fixed bottom-0 left-0 right-0 lg:hidden flex justify-around items-center px-4 pt-4 pb-10 bg-slate-900/95 backdrop-blur-xl border-t border-white/10 z-[200] no-print">
        <MobileNavItem icon="fa-chart-pie" active={activeView === 'dashboard'} onClick={() => setActiveView('dashboard')} />
        <MobileNavItem icon="fa-box-open" active={activeView === 'inventory'} onClick={() => setActiveView('inventory')} />
        <MobileNavItem icon="fa-cash-register" active={activeView === 'sales'} onClick={() => setActiveView('sales')} />
        <MobileNavItem icon="fa-wrench" active={activeView === 'services'} onClick={() => setActiveView('services')} />
        <MobileNavItem icon="fa-users" active={activeView === 'customers'} onClick={() => setActiveView('customers')} />
        <MobileNavItem icon="fa-cog" active={activeView === 'settings'} onClick={() => setActiveView('settings')} />
      </nav>

      {activeInvoice && (
        <Invoice 
          sale={activeInvoice} 
          onClose={() => setActiveInvoice(null)} 
          shopName={shopSettings.name} 
          shopPhone={shopSettings.phone} 
          shopAddress={shopSettings.address}
          shopTagline={shopSettings.tagline}
          adminName={authUser?.name}
          customLogo={shopSettings.customLogo}
        />
      )}
    </div>
  );
};

const SidebarLink = ({ icon, label, active, onClick }: any) => (
  <button onClick={onClick} className={`w-full flex items-center space-x-5 p-4 rounded-2xl transition-all active-tap group ${active ? 'bg-amber-500 text-slate-900 shadow-xl' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
    <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${active ? 'bg-slate-900 text-amber-500' : 'bg-white/5 text-slate-500 group-hover:text-amber-500'}`}>
       <i className={`fas ${icon} text-sm`}></i>
    </div>
    <span className="text-[10px] font-black uppercase tracking-[0.2em]">{label}</span>
  </button>
);

const MobileNavItem = ({ icon, active, onClick }: any) => (
  <button onClick={onClick} className={`flex flex-col items-center justify-center w-10 h-10 rounded-xl active-tap transition-all ${active ? 'bg-amber-500 text-slate-900 shadow-lg' : 'text-slate-500'}`}>
    <i className={`fas ${icon} text-base`}></i>
  </button>
);

export default App;
