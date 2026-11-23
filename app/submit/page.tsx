"use client";
import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import { Send, CheckCircle2, AlertCircle, Loader2, Bot, Layers, Zap, Flame, Clock, ShieldCheck, ArrowRight, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { AppType } from '@/types';

type SubmissionPlan = 'free' | 'priority' | 'featured';

function SubmitFormContent() {
  const searchParams = useSearchParams();
  const paymentStatus = searchParams.get('payment');
  const paidPlan = searchParams.get('plan');
  const paidProduct = searchParams.get('product');

  const supabase = createClient();
  const [appType, setAppType] = useState<AppType>('ai_software');
  const [selectedPlan, setSelectedPlan] = useState<SubmissionPlan>('priority');
  const [productName, setProductName] = useState('');
  const [repo, setRepo] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [builtWith, setBuiltWith] = useState('');
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!repo && !demoUrl) {
      setError("Please provide either a GitHub repository or a product URL.");
      setLoading(false);
      return;
    }

    if (repo && !repo.includes('github.com/')) {
      setError("Please enter a valid GitHub URL (e.g., https://github.com/owner/repo) or leave it empty if closed-source.");
      setLoading(false);
      return;
    }

    let submissionId: string | undefined;

    try {
      const { data, error: insertError } = await supabase
        .from('submissions')
        .insert([
          { 
            repo: repo.trim() || (demoUrl.trim() ? `web/${demoUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}` : 'unknown/product'), 
            submitter_name: `${name.trim() || 'Anonymous'}${productName ? ` [${productName}]` : ''}${builtWith ? ` (Built with: ${builtWith})` : ''}`,
            submitter_contact: `${contact.trim() || 'N/A'} | Plan: ${selectedPlan.toUpperCase()} | Type: ${appType} | Demo: ${demoUrl}`,
            status: 'pending',
            notes: `Selected Plan: ${selectedPlan.toUpperCase()}`
          }
        ])
        .select('id')
        .single();

      if (!insertError && data) {
        submissionId = data.id;
      }
    } catch (err: any) {
      console.warn("Database notice:", err);
    }

    if (selectedPlan === 'priority' || selectedPlan === 'featured') {
      try {
        const checkoutRes = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            plan: selectedPlan,
            productName: productName.trim() || 'AI Product',
            repo: repo.trim(),
            demoUrl: demoUrl.trim(),
            email: contact.trim(),
            submissionId,
          }),
        });

        const checkoutData = await checkoutRes.json();

        if (checkoutData.url) {
          window.location.href = checkoutData.url;
          return;
        } else {
          console.warn("Checkout error:", checkoutData.error);
          setSuccess(true);
        }
      } catch (checkoutErr) {
        console.error("Redirect to checkout failed:", checkoutErr);
        setSuccess(true);
      } finally {
        setLoading(false);
      }
    } else {
      setSuccess(true);
      setLoading(false);
    }
  };

  if (paymentStatus === 'success') {
    const isFeatured = paidPlan === 'featured';
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center space-y-6">
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center border border-white/10">
            {isFeatured ? <Flame className="text-zinc-300" size={28} /> : <Zap className="text-zinc-300" size={28} />}
          </div>
        </div>
        <div className="space-y-3">
          <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
            Payment confirmed · {isFeatured ? '48h featured' : 'Priority review'}
          </p>
          <h1 className="text-3xl font-semibold text-white tracking-tight">
            {paidProduct ? `"${decodeURIComponent(paidProduct)}" is in review` : 'Submission received'}
          </h1>
          <p className="text-zinc-400 text-sm max-w-md mx-auto leading-relaxed">
            {isFeatured 
              ? 'Your product is in the priority queue and will be featured on the homepage and directory for 48 hours.'
              : 'Our team will review and index your product within 24 hours.'}
          </p>
        </div>
        <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/agents" className="px-6 py-2.5 bg-white text-black font-medium rounded-md hover:bg-zinc-200 transition-colors text-sm">
            View directory
          </Link>
          <Link href="/" className="px-6 py-2.5 bg-zinc-800 border border-white/10 rounded-md hover:bg-zinc-700 transition-colors text-white text-sm">
            Go home
          </Link>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center space-y-6">
        <div className="flex justify-center">
          <div className="w-14 h-14 bg-zinc-800 rounded-full flex items-center justify-center border border-white/10">
            <CheckCircle2 className="text-zinc-300" size={28} />
          </div>
        </div>
        <div className="space-y-3">
          <h1 className="text-3xl font-semibold text-white tracking-tight">Submission received</h1>
          <p className="text-zinc-400 text-sm">
            Your product is queued for community review.
          </p>
        </div>
        <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/agents" className="px-6 py-2.5 bg-white text-black font-medium rounded-md hover:bg-zinc-200 transition-colors text-sm">
            Explore directory
          </Link>
          <button 
            onClick={() => { setSuccess(false); setProductName(''); setRepo(''); setDemoUrl(''); setBuiltWith(''); }} 
            className="px-6 py-2.5 bg-zinc-800 border border-white/10 rounded-md hover:bg-zinc-700 transition-colors text-white text-sm"
          >
            Submit another
          </button>
        </div>
      </div>
    );
  }

  const inputClass = "w-full bg-zinc-900 border border-white/[0.08] rounded-md px-3.5 py-2.5 focus:outline-none focus:border-white/20 transition-colors text-sm text-white placeholder:text-zinc-600";

  return (
    <div className="max-w-5xl mx-auto py-10 px-4 space-y-10">
      <header className="space-y-2 border-b border-white/[0.08] pb-8">
        <h1 className="text-3xl font-semibold text-white tracking-tight">
          Submit a product
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl">
          List your AI-built software or agent on MoltPulse and reach 10k+ builders and early adopters.
        </p>
      </header>

      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Listing tier</h2>
          <p className="text-xs text-zinc-500 mt-1">Choose standard review or a faster path to launch</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div 
            onClick={() => setSelectedPlan('free')}
            className={`p-5 rounded-xl border cursor-pointer transition-colors flex flex-col justify-between ${
              selectedPlan === 'free'
                ? 'bg-zinc-900 border-white/25'
                : 'bg-[#111113] border-white/[0.08] hover:border-white/15'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">Standard</span>
                <Clock size={15} className="text-zinc-500" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-semibold text-white">$0</span>
              </div>
              <p className="text-xs text-zinc-500">Community queue for open-source and hobby projects.</p>
              <ul className="space-y-1.5 pt-1 text-xs text-zinc-400">
                <li>Review in 7–14 days</li>
                <li>Directory listing once approved</li>
                <li>Community voting & Pulse score</li>
              </ul>
            </div>
            <div className="pt-5">
              <div className={`w-full py-2 rounded-md text-center text-xs font-medium ${selectedPlan === 'free' ? 'bg-white text-black' : 'bg-zinc-800 text-zinc-400'}`}>
                {selectedPlan === 'free' ? 'Selected' : 'Choose Standard'}
              </div>
            </div>
          </div>

          <div 
            onClick={() => setSelectedPlan('priority')}
            className={`p-5 rounded-xl border cursor-pointer transition-colors relative flex flex-col justify-between ${
              selectedPlan === 'priority'
                ? 'bg-zinc-900 border-white/25'
                : 'bg-[#111113] border-white/[0.08] hover:border-white/15'
            }`}
          >
            <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded bg-white text-black text-[10px] font-medium">
              Recommended
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">Priority</span>
                <Zap size={15} className="text-zinc-400" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-semibold text-white">$10</span>
                <span className="text-xs text-zinc-500">one-time</span>
              </div>
              <p className="text-xs text-zinc-500">Faster review so you can start getting users sooner.</p>
              <ul className="space-y-1.5 pt-1 text-xs text-zinc-400">
                <li>24-hour review</li>
                <li>Pulse Score on listing</li>
                <li>Embed badge for GitHub README</li>
                <li>Full stack & capabilities indexed</li>
              </ul>
            </div>
            <div className="pt-5">
              <div className={`w-full py-2 rounded-md text-center text-xs font-medium ${selectedPlan === 'priority' ? 'bg-white text-black' : 'bg-zinc-800 text-zinc-400'}`}>
                {selectedPlan === 'priority' ? 'Selected' : 'Choose Priority ($10)'}
              </div>
            </div>
          </div>

          <div 
            onClick={() => setSelectedPlan('featured')}
            className={`p-5 rounded-xl border cursor-pointer transition-colors relative flex flex-col justify-between ${
              selectedPlan === 'featured'
                ? 'bg-zinc-900 border-white/25'
                : 'bg-[#111113] border-white/[0.08] hover:border-white/15'
            }`}
          >
            <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded bg-zinc-700 text-white text-[10px] font-medium border border-white/10">
              Launch boost
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">Featured</span>
                <Flame size={15} className="text-zinc-400" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-semibold text-white">$21</span>
                <span className="text-xs text-zinc-500">one-time</span>
              </div>
              <p className="text-xs text-zinc-500">Homepage and directory placement for 48 hours.</p>
              <ul className="space-y-1.5 pt-1 text-xs text-zinc-400">
                <li>Pinned on homepage for 48 hours</li>
                <li>Everything in Priority</li>
                <li>Featured listing badge</li>
                <li>Higher directory placement</li>
              </ul>
            </div>
            <div className="pt-5">
              <div className={`w-full py-2 rounded-md text-center text-xs font-medium ${selectedPlan === 'featured' ? 'bg-white text-black' : 'bg-zinc-800 text-zinc-400'}`}>
                {selectedPlan === 'featured' ? 'Selected' : 'Choose Featured ($21)'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-10 bg-[#111113] p-6 lg:p-10 rounded-xl border border-white/[0.08]">
        <div className="lg:col-span-2 space-y-6">
          <div className="space-y-4">
             <h2 className="text-lg font-semibold text-white">Why list here?</h2>
             <ul className="space-y-4 text-zinc-400 text-sm">
                <li className="flex gap-3">
                  <span className="w-6 h-6 rounded-md bg-zinc-800 flex-shrink-0 flex items-center justify-center text-xs text-zinc-300 font-medium">1</span>
                  <span>Reach builders looking for AI software and autonomous agents.</span>
                </li>
                <li className="flex gap-3">
                  <span className="w-6 h-6 rounded-md bg-zinc-800 flex-shrink-0 flex items-center justify-center text-xs text-zinc-300 font-medium">2</span>
                  <span>Show your demo, stack, and how the product was built.</span>
                </li>
                <li className="flex gap-3">
                  <span className="w-6 h-6 rounded-md bg-zinc-800 flex-shrink-0 flex items-center justify-center text-xs text-zinc-300 font-medium">3</span>
                  <span>Get a Pulse Score, rankings, and community votes.</span>
                </li>
             </ul>
          </div>

          <div className="p-4 bg-zinc-900 rounded-lg border border-white/[0.06] flex items-start gap-3 text-xs text-zinc-400">
            <ShieldCheck size={18} className="text-zinc-500 flex-shrink-0 mt-0.5" />
            <span>Checkout is handled securely by Dodo Payments (cards, Apple Pay, Google Pay). You will be redirected if you choose Priority or Featured.</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-3 space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-medium uppercase tracking-wider text-zinc-500">Category</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: 'ai_software', label: 'AI-built software', icon: Sparkles },
                { id: 'autonomous_agent', label: 'Autonomous agent', icon: Bot },
                { id: 'task_bot', label: 'Task bot', icon: Layers },
              ].map(t => {
                const Icon = t.icon;
                const isSelected = appType === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAppType(t.id as AppType)}
                    className={`flex items-center gap-1.5 p-2.5 rounded-md border text-xs font-medium transition-colors ${
                      isSelected 
                        ? 'bg-zinc-800 border-white/20 text-white' 
                        : 'bg-zinc-900 border-white/[0.06] text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    <Icon size={13} className="text-zinc-400" />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300">Product name *</label>
            <input 
              required
              type="text"
              placeholder="e.g. ArtCraft, OpenClaw"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300 flex items-center justify-between">
              <span>Demo or website URL</span>
              <span className="text-xs text-zinc-500 font-normal">Recommended</span>
            </label>
            <input 
              type="url"
              placeholder="https://yourapp.com"
              value={demoUrl}
              onChange={(e) => setDemoUrl(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300">GitHub repository</label>
            <input 
              type="text"
              placeholder="https://github.com/owner/repo"
              value={repo}
              onChange={(e) => setRepo(e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-zinc-300">Built with</label>
            <input 
              type="text"
              placeholder="e.g. Cursor, Claude, LangGraph"
              value={builtWith}
              onChange={(e) => setBuiltWith(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-zinc-300">Your name</label>
              <input 
                type="text"
                placeholder="Optional"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-zinc-300">Email or X handle *</label>
              <input 
                required
                type="text"
                placeholder="you@email.com or @handle"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-md flex items-center gap-3 text-red-400 text-sm">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <button 
            disabled={loading}
            type="submit"
            className="w-full py-3 rounded-md font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2 bg-white text-black hover:bg-zinc-200 text-sm"
          >
            {loading ? (
              <Loader2 className="animate-spin" size={18} />
            ) : (
              <>
                {selectedPlan === 'free' ? <Send size={16} /> : <ArrowRight size={16} />}
                <span>
                  {selectedPlan === 'featured' && 'Continue to checkout · $21'}
                  {selectedPlan === 'priority' && 'Continue to checkout · $10'}
                  {selectedPlan === 'free' && 'Submit for review'}
                </span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function SubmitPage() {
  return (
    <Suspense fallback={<div className="max-w-4xl mx-auto py-20 text-center text-zinc-500 text-sm">Loading…</div>}>
      <SubmitFormContent />
    </Suspense>
  );
}
