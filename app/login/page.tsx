'use client';

import { useState, Suspense } from 'react';
import { createClient } from '@/utils/supabase/client';
import { Github, ArrowRight, Loader2 } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(searchParams.get('error'));
  const [message, setMessage] = useState<string | null>(null);

  const supabase = createClient();

  const handleManualAuth = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setMessage(null);

    if (!supabase) {
      setError('Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local');
      setIsLoading(false);
      return;
    }

    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const fullName = formData.get('fullName') as string;

    if (!email || !password) {
      setError('Email and password are required');
      setIsLoading(false);
      return;
    }

    if (isLogin) {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setError(error.message);
      } else {
        router.push('/');
        router.refresh();
      }
    } else {
      if (!fullName) {
        setError('Full name is required for sign up');
        setIsLoading(false);
        return;
      }

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          }
        }
      });

      if (error) {
        setError(error.message);
      } else {
        setMessage('Check your email to verify your account. If confirmations are disabled, you can sign in now.');
        setIsLogin(true);
      }
    }

    setIsLoading(false);
  };

  const handleOAuth = async (provider: 'github' | 'google') => {
    if (!supabase) {
      setError('Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local');
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setError(error.message);
    }
  };

  const inputClass = "w-full bg-zinc-900 border border-white/[0.08] rounded-md px-3.5 py-2.5 text-white placeholder:text-zinc-600 focus:outline-none focus:border-white/20 transition-colors text-sm";

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-8 py-12">
      <div className="text-center space-y-3">
        <div className="w-12 h-12 bg-white rounded-lg mx-auto flex items-center justify-center mb-6">
            <span className="text-black font-semibold text-xl">M</span>
        </div>
        <h1 className="text-3xl font-semibold text-white tracking-tight">
          {isLogin ? 'Sign in' : 'Create account'}
        </h1>
        <p className="text-zinc-400 text-sm max-w-sm mx-auto">
          Vote on agents, track favorites, and join the MoltPulse community.
        </p>
      </div>

      <div className="w-full max-w-md bg-[#111113] p-6 md:p-8 rounded-xl border border-white/[0.08] space-y-5">
        
        <div className="flex p-1 bg-zinc-900 rounded-md border border-white/[0.06]">
            <button 
                onClick={() => { setIsLogin(true); setError(null); setMessage(null); }}
                className={`flex-1 py-2 text-sm font-medium rounded transition-colors ${isLogin ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
                Sign in
            </button>
            <button 
                onClick={() => { setIsLogin(false); setError(null); setMessage(null); }}
                className={`flex-1 py-2 text-sm font-medium rounded transition-colors ${!isLogin ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
            >
                Create account
            </button>
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-md text-red-400 text-sm text-center">
            {error}
          </div>
        )}

        {message && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-md text-emerald-400 text-sm text-center">
            {message}
          </div>
        )}

        <form onSubmit={handleManualAuth} className="space-y-4">
          {!isLogin && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-zinc-500 uppercase tracking-wider">Full name</label>
                <input 
                  type="text" 
                  name="fullName" 
                  placeholder="Jane Doe"
                  className={inputClass}
                />
              </div>
          )}
          
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-500 uppercase tracking-wider">Email</label>
            <input 
              type="email" 
              name="email" 
              placeholder="you@example.com"
              required
              className={inputClass}
            />
          </div>
          
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-zinc-500 uppercase tracking-wider">Password</label>
            <input 
              type="password" 
              name="password" 
              placeholder="••••••••"
              required
              className={inputClass}
            />
          </div>
          
          <div className="pt-1">
            <button 
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 bg-white text-black font-medium py-2.5 rounded-md hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              {isLoading ? <Loader2 size={16} className="animate-spin" /> : null}
              {isLogin ? 'Sign in' : 'Create account'}
              {!isLoading && <ArrowRight size={16} />}
            </button>
          </div>
        </form>

        <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-white/[0.08]" />
            </div>
            <div className="relative flex justify-center text-xs uppercase tracking-wider">
                <span className="bg-[#111113] px-3 text-zinc-600">Or continue with</span>
            </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button 
            type="button"
            onClick={() => handleOAuth('github')}
            className="w-full flex items-center justify-center gap-2 bg-zinc-900 text-white font-medium py-2.5 rounded-md hover:bg-zinc-800 transition-colors border border-white/[0.08] text-sm"
          >
            <Github size={16} />
            GitHub
          </button>

          <button 
            type="button"
            onClick={() => handleOAuth('google')}
            className="w-full flex items-center justify-center gap-2 bg-zinc-900 text-white font-medium py-2.5 rounded-md hover:bg-zinc-800 transition-colors border border-white/[0.08] text-sm"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden={true}><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
            Google
          </button>
        </div>

        <p className="text-center text-[11px] text-zinc-600 pt-1">
          By continuing, you agree to our Terms of Service.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-[70vh]"><Loader2 className="animate-spin text-zinc-500" size={32} /></div>}>
      <LoginContent />
    </Suspense>
  );
}
