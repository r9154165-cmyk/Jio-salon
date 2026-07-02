'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, Scissors, ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState('customer');
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(30);
  const otpRefs = useRef([]);

  const isPartner = mode === 'partner';
  const accent = isPartner ? '#D4A656' : '#4C7DFF';
  const accentSoft = isPartner ? 'rgba(212,166,86,0.18)' : 'rgba(76,125,255,0.18)';
  const digits = phone.replace(/\D/g, '');
  const maskedPhone = digits.length === 10 ? `•••••${digits.slice(-5)}` : digits;

  useEffect(() => {
    if (step !== 'otp' || timer <= 0) return;
    const t = setTimeout(() => setTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [step, timer]);

  useEffect(() => {
    if (step === 'otp') {
      const t = setTimeout(() => otpRefs.current[0]?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [step]);

  const handleSendOtp = async () => {
    if (digits.length !== 10) {
      setError('Enter a valid 10-digit number');
      return;
    }
    setError('');
    setLoading(true);
    const { error: otpError } = await supabase.auth.signInWithOtp({
      phone: `+91${digits}`,
    });
    setLoading(false);
    if (otpError) {
      setError(otpError.message);
      return;
    }
    setOtp(['', '', '', '', '', '']);
    setTimer(30);
    setStep('otp');
  };

  const handleOtpChange = (i, val) => {
    const cleaned = val.replace(/\D/g, '');
    const next = [...otp];
    if (!cleaned) {
      next[i] = '';
      setOtp(next);
      return;
    }
    let idx = i;
    for (const ch of cleaned) {
      if (idx > otp.length - 1) break;
      next[idx] = ch;
      idx++;
    }
    setOtp(next);
    otpRefs.current[Math.min(idx, otp.length - 1)]?.focus();
    if (next.every((d) => d !== '')) {
      verifyOtp(next.join(''));
    }
  };

  const handleOtpKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !otp[i] && i > 0) otpRefs.current[i - 1]?.focus();
  };

  const verifyOtp = async (code) => {
    setLoading(true);
    setError('');
    const { data, error: verifyError } = await supabase.auth.verifyOtp({
      phone: `+91${digits}`,
      token: code,
      type: 'sms',
    });
    if (verifyError) {
      setLoading(false);
      setError('Invalid code. Try again.');
      return;
    }

    const userId = data.user.id;
    await supabase
      .from('profiles')
      .update({ role: mode })
      .eq('id', userId);

    setLoading(false);
    setStep('success');

    setTimeout(async () => {
      if (mode === 'partner') {
        const { data: salon } = await supabase
          .from('salons')
          .select('id')
          .eq('owner_id', userId)
          .maybeSingle();
        router.push(salon ? '/partner' : '/partner/setup');
      } else {
        router.push('/home');
      }
    }, 1100);
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden"
      style={{ background: '#0B0D10' }}
    >
      <style>{`
        .jio-focus-wrap:focus-within { border-color: ${accent} !important; box-shadow: 0 0 0 3px ${accentSoft}; }
        .jio-otp-box:focus { border-color: ${accent} !important; box-shadow: 0 0 0 3px ${accentSoft}; outline: none; }
        .jio-pill { position: absolute; top: 4px; bottom: 4px; width: calc(50% - 4px); border-radius: 9999px; background: ${accent}; transition: left 0.45s cubic-bezier(0.16,1,0.3,1), background 0.5s ease; }
        .jio-stripes { position: absolute; inset: -20%; background: repeating-linear-gradient(45deg, ${accent} 0px, ${accent} 1px, transparent 1px, transparent 46px); opacity: 0.07; animation: jioScroll 26s linear infinite; }
        @keyframes jioScroll { from { background-position: 0 0; } to { background-position: 260px 260px; } }
        .jio-check { width: 64px; height: 64px; border-radius: 9999px; background: ${accentSoft}; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.25rem; }
        .jio-pop { animation: jioPop 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards; }
        @keyframes jioPop { from { opacity: 0; transform: scale(0.6); } to { opacity: 1; transform: scale(1); } }
      `}</style>

      <div className="jio-stripes" />

      <div className="relative w-full max-w-sm">
        {step !== 'success' && (
          <div className="jio-enter jio-d1 text-center mb-9">
            <p className="text-xs uppercase mb-3" style={{ color: '#6b7280', letterSpacing: '0.22em' }}>
              {step === 'phone' ? 'Welcome back' : 'Almost there'}
            </p>
            <h1 className="font-serif text-4xl leading-none" style={{ color: '#F5F6F8' }}>Jio Salon</h1>
          </div>
        )}

        {step === 'phone' && (
          <>
            <div className="jio-enter jio-d2 relative flex p-1 rounded-full mb-7" style={{ background: '#15181D', border: '1px solid rgba(255,255,255,0.07)' }}>
              <div className="jio-pill" style={{ left: isPartner ? 'calc(50% + 2px)' : '4px' }} />
              <button onClick={() => setMode('customer')} className="relative z-10 flex-1 py-2.5 rounded-full flex items-center justify-center gap-1.5 text-sm font-semibold transition-colors duration-300" style={{ color: !isPartner ? '#0B0D10' : '#9aa1ad' }}>
                <Sparkles size={14} /> Customer
              </button>
              <button onClick={() => setMode('partner')} className="relative z-10 flex-1 py-2.5 rounded-full flex items-center justify-center gap-1.5 text-sm font-semibold transition-colors duration-300" style={{ color: isPartner ? '#0B0D10' : '#9aa1ad' }}>
                <Scissors size={14} /> Partner
              </button>
            </div>

            <p key={mode} className="jio-enter text-center text-sm mb-7" style={{ color: '#8B92A0' }}>
              {isPartner ? 'Manage your queue, from anywhere.' : 'Skip the wait. Take your seat.'}
            </p>

            <div className="jio-enter jio-d4 rounded-3xl p-6" style={{ background: 'rgba(255,255,255,0.03)', backdropFilter: 'blur(24px)', border: '1px solid rgba(255,255,255,0.09)' }}>
              <label className="block text-xs font-medium mb-2" style={{ color: '#8B92A0' }}>Phone number</label>
              <div className="jio-focus-wrap flex items-center rounded-2xl px-4 transition-all" style={{ background: '#0B0D10', border: '1px solid rgba(255,255,255,0.09)' }}>
                <span className="text-sm pr-3 border-r" style={{ color: '#9aa1ad', borderColor: 'rgba(255,255,255,0.1)' }}>+91</span>
                <input
                  type="tel" inputMode="numeric" value={phone}
                  onChange={(e) => { setPhone(e.target.value); setError(''); }}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendOtp()}
                  placeholder="98765 43210"
                  className="flex-1 bg-transparent py-3.5 px-3 text-base outline-none"
                  style={{ color: '#F5F6F8' }}
                />
              </div>
              {error && <p className="text-xs mt-2" style={{ color: '#ef6b6b' }}>{error}</p>}
              <button onClick={handleSendOtp} disabled={loading} className="w-full mt-4 py-3.5 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: accent, color: '#0B0D10' }}>
                {loading ? 'Sending...' : <>Send OTP <ArrowRight size={16} /></>}
              </button>
              <p className="text-xs text-center mt-3" style={{ color: '#5b6270' }}>We'll text you a one-time code. No password needed.</p>
            </div>
          </>
        )}

        {step === 'otp' && (
          <div className="jio-enter jio-d2">
            <button onClick={() => setStep('phone')} className="flex items-center gap-1.5 text-sm mb-6" style={{ color: '#9aa1ad' }}>
              <ArrowLeft size={15} /> Change number
            </button>
            <p className="text-sm mb-6" style={{ color: '#8B92A0' }}>Code sent to <span style={{ color: '#F5F6F8' }}>+91 {maskedPhone}</span></p>

            <div className="flex gap-2 justify-center mb-6">
              {otp.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => (otpRefs.current[i] = el)}
                  value={d}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(i, e)}
                  inputMode="numeric"
                  maxLength={1}
                  disabled={loading}
                  className="jio-otp-box text-center text-2xl font-semibold rounded-2xl"
                  style={{ width: '2.85rem', height: '3.6rem', background: '#15181D', border: '1px solid rgba(255,255,255,0.1)', color: '#F5F6F8' }}
                />
              ))}
            </div>
            {error && <p className="text-xs text-center mb-4" style={{ color: '#ef6b6b' }}>{error}</p>}

            <p className="text-center text-sm" style={{ color: '#5b6270' }}>
              {timer > 0 ? (
                <>Resend code in 0:{String(timer).padStart(2, '0')}</>
              ) : (
                <button onClick={handleSendOtp} style={{ color: accent }}>Resend code</button>
              )}
            </p>
          </div>
        )}

        {step === 'success' && (
          <div className="jio-pop text-center">
            <div className="jio-check"><Check size={28} color={accent} /></div>
            <h2 className="font-serif text-3xl mb-2" style={{ color: '#F5F6F8' }}>You're in</h2>
            <p className="text-sm" style={{ color: '#8B92A0' }}>
              {isPartner ? "Taking you to your dashboard..." : "Let's find your salon..."}
            </p>
          </div>
        )}

        {step === 'phone' && (
          <p className="jio-enter jio-d4 text-center text-xs mt-7" style={{ color: '#454b56' }}>
            By continuing, you agree to Jio Salon's Terms & Privacy Policy
          </p>
        )}
      </div>
    </div>
  );
}
