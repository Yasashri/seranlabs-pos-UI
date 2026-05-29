import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

const Unauthorized: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-6 text-center antialiased">
      <div className="w-16 h-16 bg-red-950/30 border border-red-900/50 rounded-2xl flex items-center justify-center mb-6 text-red-500 shadow-xl shadow-red-950/20">
        <ShieldAlert className="w-9 h-9" />
      </div>
      <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">Access Denied</h1>
      <p className="text-zinc-400 max-w-sm mb-8 text-sm font-medium leading-relaxed">
        You do not possess the required role permissions to view this system page. Please contact your store administrator.
      </p>
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 px-6 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-zinc-300 hover:text-white hover:bg-zinc-800/80 hover:border-zinc-700/50 font-semibold transition-all duration-200"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Go Back</span>
      </button>
    </div>
  );
};

export default Unauthorized;
