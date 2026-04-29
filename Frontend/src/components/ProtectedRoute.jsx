import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient'; 


const ProtectedRoute = ({ children }) => {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
   
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setLoading(false);
    };

    checkSession();

    // Escuchamos cambios en la autenticación (por si se desloguea)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-[#1860FA] border-t-transparent rounded-full animate-spin"></div>
          <p className="font-black italic text-slate-400 text-xs tracking-[0.3em]">VERIFICANDO ACCESO...</p>
        </div>
      </div>
    );
  }

  // Si no hay sesión, lo mandamos al login secreto que definiste en App.jsx
  if (!session) {
    return <Navigate to="/panel-hparanaense-teo" />;
  }

 
  return children;
};

export default ProtectedRoute;