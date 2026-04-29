import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';


const LoginAdmin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    });

    if (error) {
      setError("Credenciales incorrectas o problema de conexión.");
      setLoading(false);
    } else {
      
      navigate('/admin-dashboard'); 
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl p-10 border border-slate-100">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-black italic tracking-tighter">
            <span className="text-[#1860FA]">HUMOR</span>
            <span className="text-[#D82727]">ADMIN</span>
          </h2>
          <p className="text-slate-400 text-sm font-bold mt-2 uppercase tracking-widest">Acceso Restringido</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <input
              type="email"
              placeholder="Correo electrónico"
              className="w-full bg-slate-50 rounded-2xl px-6 py-4 outline-none font-bold focus:ring-2 focus:ring-[#1860FA] transition-all"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <input
              type="password"
              placeholder="Contraseña"
              className="w-full bg-slate-50 rounded-2xl px-6 py-4 outline-none font-bold focus:ring-2 focus:ring-[#1860FA] transition-all"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <p className="text-[#D82727] text-sm font-bold text-center animate-pulse">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#1860FA] text-white font-black py-5 rounded-2xl hover:bg-blue-700 transition-all shadow-lg active:scale-95 disabled:bg-slate-300"
          >
            {loading ? "VERIFICANDO..." : "INGRESAR AL PANEL"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginAdmin;