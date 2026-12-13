
import React, { useState } from 'react';
import { getUsers } from '../services/storage';
import { User } from '../types';
import { LogIn } from 'lucide-react';

interface LoginProps {
  onLogin: (user: User) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const users = getUsers();
    const user = users.find(u => u.username === username && u.password === password);
    
    if (user) {
      onLogin(user);
    } else {
      setError('غلط صارف نام یا پاس ورڈ (Invalid credentials)');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4 font-['Noto_Nastaliq_Urdu']">
      <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md border-t-4 border-red-800">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-red-800 mb-2">SmartResult</h1>
          <p className="text-gray-600">براہ کرم لاگ ان کریں</p>
        </div>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4 text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-right mb-2 font-bold text-gray-700">صارف کا نام (Username)</label>
            <input 
              type="text" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-red-800 text-right"
              dir="ltr"
              placeholder="admin / teacher"
            />
          </div>
          
          <div>
            <label className="block text-right mb-2 font-bold text-gray-700">پاس ورڈ (Password)</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 border rounded focus:outline-none focus:ring-2 focus:ring-red-800 text-right"
              dir="ltr"
              placeholder="123"
            />
          </div>

          <button 
            type="submit" 
            className="w-full bg-red-800 text-white p-3 rounded font-bold hover:bg-red-900 transition flex items-center justify-center gap-2"
          >
            <LogIn size={20} />
            لاگ ان
          </button>
        </form>
        
        <div className="mt-6 text-center text-sm text-gray-500">
          <p>ڈیفالٹ ایڈمن: admin / 123</p>
          <p>ڈیفالٹ ٹیچر: teacher / 123</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
