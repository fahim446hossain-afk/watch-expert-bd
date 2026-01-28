import React, { useState } from 'react';
import { LogoIcon } from './LogoIcon';
import { AuthUser, User, UserRole } from '../types';

interface LoginProps {
  onLogin: (user: AuthUser) => void;
  onRegister: (user: User) => void;
  registeredUsers: User[];
  customLogo?: string;
}

const Login: React.FC<LoginProps> = ({ onLogin, onRegister, registeredUsers, customLogo }) => {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserRole>('STAFF');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    setTimeout(() => {
      const user = registeredUsers.find(u => u.email.toLowerCase() === username.toLowerCase());
      if (user) {
        if (password === 'admin' || password === 'staff' || password.length >= 4) {
          onLogin({
            username: user.email,
            name: user.name,
            role: user.role
          });
        } else {
          setError('Invalid password. Min 4 characters required.');
          setIsLoading(false);
        }
      } else {
        setError('User not found. Check your credentials or sign up.');
        setIsLoading(false);
      }
    }, 800);
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    if (username.length < 3) {
      setError('Username must be at least 3 characters.');
      setIsLoading(false);
      return;
    }

    const existing = registeredUsers.find(u => u.email.toLowerCase() === username.toLowerCase());
    if (existing) {
      setError('Username already taken.');
      setIsLoading(false);
      return;
    }

    setTimeout(() => {
      const newUser: User = {
        id: 'user-' + Date.now(),
        name: fullName,
        role: role,
        email: username,
        assignedShopId: ''
      };
      onRegister(newUser);
      setIsRegisterMode(false);
      setIsLoading(false);
      setError('Registration successful! Please login.');
      setUsername(newUser.email);
    }, 800);
  };

  return (
    <div className="fixed inset-0 bg-[#f8fafc] flex items-center justify-center p-6 z-[999]">
      <div className="absolute inset-0 bg-slate-900 opacity-[0.02] pointer-events-none"></div>
      <div className="w-full max-w-md bg-white rounded-[3.5rem] shadow-[0_40px_100px_-20px_rgba(15,23,42,0.15)] border border-slate-100 p-10 md:p-14 animate-fade-in relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-amber-500"></div>
        
        <div className="flex flex-col items-center text-center space-y-8">
          <div className="w-16 h-16 bg-slate-900 rounded-[1.5rem] flex items-center justify-center shadow-2xl relative">
            <LogoIcon className="w-8 h-8 text-amber-500" customLogo={customLogo} />
            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-amber-500 rounded-full border-4 border-white flex items-center justify-center">
              <i className="fas fa-lock text-[6px] text-slate-900"></i>
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-black text-slate-900 uppercase tracking-tight">Watch Expert BD</h1>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em]">
              {isRegisterMode ? 'Create New Profile' : 'Sales and Service Center'}
            </p>
          </div>

          <form onSubmit={isRegisterMode ? handleRegisterSubmit : handleLoginSubmit} className="w-full space-y-4 pt-4">
            {isRegisterMode && (
              <div className="relative group">
                <i className="fas fa-id-card absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-amber-500 transition-colors"></i>
                <input 
                  type="text" 
                  required
                  className="w-full pl-14 pr-6 py-5 bg-slate-50 border-2 border-slate-100 rounded-[1.8rem] text-sm font-black uppercase outline-none focus:bg-white focus:border-amber-500 transition-all shadow-sm text-slate-900"
                  placeholder="FULL NAME"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            )}

            <div className="relative group">
              <i className="fas fa-user absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-amber-500 transition-colors"></i>
              <input 
                type="text" 
                required
                className="w-full pl-14 pr-6 py-5 bg-slate-50 border-2 border-slate-100 rounded-[1.8rem] text-sm font-black uppercase outline-none focus:bg-white focus:border-amber-500 transition-all shadow-sm text-slate-900"
                placeholder="USERNAME"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="relative group">
              <i className="fas fa-key absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-amber-500 transition-colors"></i>
              <input 
                type="password" 
                required
                className="w-full pl-14 pr-6 py-5 bg-slate-50 border-2 border-slate-100 rounded-[1.8rem] text-sm font-black outline-none focus:bg-white focus:border-amber-500 transition-all shadow-sm text-slate-900"
                placeholder="PASSWORD"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {isRegisterMode && (
              <div className="relative group">
                <i className="fas fa-user-shield absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-amber-500 transition-colors"></i>
                <select 
                  className="w-full pl-14 pr-6 py-5 bg-slate-50 border-2 border-slate-100 rounded-[1.8rem] text-xs font-black uppercase outline-none focus:bg-white focus:border-amber-500 transition-all shadow-sm appearance-none text-slate-900"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                >
                  <option value="STAFF">Staff Access</option>
                  <option value="MANAGER">Manager Access</option>
                  <option value="OWNER">Owner Access</option>
                </select>
              </div>
            )}

            {error && (
              <div className={`p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest border transition-all text-center ${error.includes('successful') ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-500 border-rose-100 animate-pulse'}`}>
                {error}
              </div>
            )}

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full py-6 bg-slate-900 text-white rounded-[2rem] font-black uppercase text-[12px] tracking-[0.2em] shadow-2xl active-tap hover:bg-slate-800 transition-all flex items-center justify-center"
            >
              {isLoading ? (
                <i className="fas fa-circle-notch animate-spin text-amber-500"></i>
              ) : (
                <>{isRegisterMode ? 'Authorize Registration' : 'Authorize Entry'} <i className="fas fa-arrow-right ml-3 text-amber-500"></i></>
              )}
            </button>
          </form>

          <div className="w-full pt-4">
            <button 
              onClick={() => { setIsRegisterMode(!isRegisterMode); setError(''); }}
              className="text-[10px] font-black text-indigo-500 uppercase tracking-widest hover:underline active-tap"
            >
              {isRegisterMode ? 'Back to Login Portal' : 'New Dispatcher? Sign Up Here'}
            </button>
          </div>

          <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest pt-4">
            Security Protocol v3.2.1 • Authenticity Guaranteed
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;