import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CloudRain, Mail, Lock, User, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { api } from '../api';

const inputCls =
  'w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-12 pr-4 text-sm focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-medium';

export default function Auth({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = isLogin ? await api.login({ email, password }) : await api.register({ name, email, password });
      onLogin(res.token, res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-2 bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-white">
        <div className="hidden lg:flex flex-col justify-between p-12 bg-blue-600 text-white relative overflow-hidden">
          <div className="relative z-10">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-8 backdrop-blur-md">
              <CloudRain size={28} />
            </div>
            <h1 className="text-4xl font-black mb-6 leading-tight">
              Regional Flood <br /> Prediction Framework
            </h1>
            <p className="text-blue-100 text-lg leading-relaxed mb-8">
              A decision-support prototype that estimates regional flood risk from satellite-derived indicators using
              machine learning.
            </p>
            <div className="space-y-4">
              {['ML-based flood risk index', 'Satellite precipitation, NDVI and NDSI analysis', 'Regional risk mapping across Pakistan'].map(
                (text) => (
                  <div key={text} className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center">
                      <CheckCircle2 size={14} className="text-white" />
                    </div>
                    <span className="text-sm font-semibold opacity-90">{text}</span>
                  </div>
                )
              )}
            </div>
          </div>
          <div className="relative z-10 mt-12 pt-12 border-t border-blue-500/50">
            <p className="text-xs font-bold text-blue-200 uppercase tracking-widest mb-2">Developed for</p>
            <p className="font-bold">Muhammad Ali Jinnah University (MAJU)</p>
          </div>
          <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-blue-500 rounded-full blur-[80px] opacity-40 animate-pulse" />
        </div>

        <div className="p-8 sm:p-12 flex flex-col justify-center">
          <div className="mb-10 text-center lg:text-left">
            <h2 className="text-3xl font-black text-slate-900 mb-2">{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
            <p className="text-slate-500 font-medium">
              {isLogin ? 'Log in to access the flood prediction dashboard' : 'Registration for researchers and disaster management staff'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                  <label className="text-sm font-bold text-slate-700 block mb-2 px-1">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="enter your full name" className={inputCls} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label className="text-sm font-bold text-slate-700 block mb-2 px-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@university.edu.pk" className={inputCls} />
              </div>
            </div>

            <div>
              <label className="text-sm font-bold text-slate-700 block mb-2 px-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" className={inputCls} />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-3 p-4 bg-red-50 rounded-2xl border border-red-100">
                <AlertCircle className="text-red-500 mt-0.5 shrink-0" size={16} />
                <p className="text-xs text-red-700 font-medium">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? 'Please wait...' : isLogin ? 'Log In to Framework' : 'Complete Registration'}
              {!loading && <ArrowRight size={20} />}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-sm font-medium text-slate-500">
              {isLogin ? "Don't have an account?" : 'Already have an account?'}
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError('');
                }}
                className="ml-2 text-blue-600 font-bold hover:underline"
              >
                {isLogin ? 'Register Now' : 'Log In'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
