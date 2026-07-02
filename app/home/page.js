'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, MapPin, Search, Star, Scissors, Sparkles, Home, Calendar, Gift, User, X, Check } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import LiquidNav from '@/components/LiquidNav';

const NAV = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'bookings', label: 'Bookings', icon: Calendar },
  { id: 'rewards', label: 'Rewards', icon: Gift },
  { id: 'profile', label: 'Profile', icon: User },
];

const BOOKING_FEE = Number(process.env.NEXT_PUBLIC_BOOKING_FEE || 25);

function queueBadge(count) {
  const wait = count * 12;
  if (count === 0) return { label: 'Walk in now', color: '#6ee7a8', wait: 0 };
  if (wait <= 24) return { label: `${count} in queue · ~${wait} min`, color: '#6ee7a8', wait };
  if (wait <= 48) return { label: `${count} in queue · ~${wait} min`, color: '#e8b86d', wait };
  return { label: `${count} in queue · ~${wait} min`, color: '#ef6b6b', wait };
}

export default function HomePage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [salons, setSalons] = useState([]);
  const [queueCounts, setQueueCounts] = useState({});
  const [activeNav, setActiveNav] = useState('home');
  const [query, setQuery] = useState('');
  const [hasNotif, setHasNotif] = useState(true);
  const [loading, setLoading] = useState(true);
  const [sheetSalon, setSheetSalon] = useState(null);
  const [myBookings, setMyBookings] = useState([]);

  const loadSalons = useCallback(async (uid) => {
    const { data: salonRows } = await supabase.from('salons').select('*').eq('is_open', true);
    setSalons(salonRows || []);

    const { data: queueRows } = await supabase
      .from('queue_entries')
      .select('salon_id,status')
      .in('status', ['waiting', 'in-service']);

    const counts = {};
    (queueRows || []).forEach((q) => {
      counts[q.salon_id] = (counts[q.salon_id] || 0) + 1;
    });
    setQueueCounts(counts);

    if (uid) {
      const { data: bookingRows } = await supabase
        .from('bookings')
        .select('*, salons(name), queue_entries(status,service)')
        .eq('customer_id', uid)
        .order('created_at', { ascending: false });
      setMyBookings(bookingRows || []);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/login');
        return;
      }
      setUser(session.user);
      await loadSalons(session.user.id);
      setLoading(false);
    };
    init();

    const channel = supabase
      .channel('queue-public')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'queue_entries' }, () => {
        supabase.auth.getSession().then(({ data: { session } }) => {
          loadSalons(session?.user?.id);
        });
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [router, loadSalons]);

  const filtered = salons.filter((s) => {
    const q = query.toLowerCase();
    return !q || s.name.toLowerCase().includes(q) || (s.category || '').toLowerCase().includes(q);
  });

  const quickPicks = [...salons]
    .sort((a, b) => (queueCounts[a.id] || 0) - (queueCounts[b.id] || 0))
    .slice(0, 3);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0B0D10' }}>
        <p className="text-sm" style={{ color: '#5b6270' }}>Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: '#0B0D10' }}>
      <div className="max-w-md mx-auto pb-32">
        {activeNav === 'home' && (
          <>
            <div className="jio-enter jio-d1 flex items-center justify-between px-5 pt-6 pb-1">
              <div>
                <p className="text-xs" style={{ color: '#6b7280' }}>Good to see you</p>
                <h1 className="font-serif text-2xl" style={{ color: '#F5F6F8' }}>
                  {user?.phone ? `+91 ${user.phone.replace('+91', '').slice(-5).padStart(10, '•')}` : 'Hey'} 👋
                </h1>
              </div>
              <button onClick={() => setHasNotif(false)} className="relative rounded-full p-2.5 active:scale-90 transition-transform" style={{ background: '#15181D', border: '1px solid rgba(255,255,255,0.07)' }}>
                <Bell size={17} color="#9aa1ad" />
                {hasNotif && <span className="absolute top-2 right-2 w-2 h-2 rounded-full" style={{ background: '#ef6b6b' }} />}
              </button>
            </div>

            <div className="jio-enter jio-d1 px-5 mb-5 flex items-center gap-1.5 text-sm" style={{ color: '#8B92A0' }}>
              <MapPin size={14} /> Your city
            </div>

            <div className="jio-enter jio-d2 px-5 mb-8">
              <div className="flex items-center gap-3 rounded-2xl px-4 py-3.5" style={{ background: '#15181D', border: '1px solid rgba(255,255,255,0.08)' }}>
                <Search size={18} color="#6b7280" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search salons, services..."
                  className="flex-1 bg-transparent outline-none text-sm"
                  style={{ color: '#F5F6F8' }}
                />
              </div>
            </div>

            {quickPicks.length > 0 && (
              <>
                <div className="jio-enter jio-d3 px-5 mb-3">
                  <h2 className="font-serif text-lg" style={{ color: '#F5F6F8' }}>Live near you</h2>
                </div>
                <div className="jio-enter jio-d3 flex gap-3 px-5 mb-8 overflow-x-auto pb-1">
                  {quickPicks.map((s) => {
                    const badge = queueBadge(queueCounts[s.id] || 0);
                    return (
                      <button key={s.id} onClick={() => setSheetSalon(s)} className="rounded-2xl p-4 shrink-0 text-left active:scale-95 transition-transform" style={{ width: 152, background: '#15181D', border: '1px solid rgba(255,255,255,0.06)' }}>
                        <div className="rounded-xl flex items-center justify-center mb-3" style={{ height: 64, background: 'linear-gradient(135deg,#4C7DFF40,#15181D)' }}>
                          <Sparkles size={20} color="#4C7DFF" />
                        </div>
                        <h3 className="text-xs font-semibold truncate" style={{ color: '#F5F6F8' }}>{s.name}</h3>
                        <p className="text-xs mt-2 font-medium" style={{ color: badge.color }}>{badge.label}</p>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <div className="jio-enter jio-d4 px-5 mb-4 flex items-center justify-between">
              <h2 className="font-serif text-lg" style={{ color: '#F5F6F8' }}>All salons</h2>
              <span className="text-xs" style={{ color: '#6b7280' }}>{filtered.length} found</span>
            </div>
            <div className="jio-enter jio-d4 px-5 flex flex-col gap-4">
              {filtered.length === 0 ? (
                <div className="rounded-2xl p-8 text-center" style={{ background: '#15181D', border: '1px dashed rgba(255,255,255,0.1)' }}>
                  <p className="text-sm" style={{ color: '#6b7280' }}>
                    {salons.length === 0 ? 'No salons listed yet. Be the first partner!' : 'No salons match this search'}
                  </p>
                </div>
              ) : (
                filtered.map((s) => {
                  const badge = queueBadge(queueCounts[s.id] || 0);
                  return (
                    <button key={s.id} onClick={() => setSheetSalon(s)} className="flex gap-4 rounded-2xl p-3 w-full text-left active:scale-95 transition-transform" style={{ background: '#15181D', border: '1px solid rgba(255,255,255,0.06)' }}>
                      <div className="rounded-xl flex items-center justify-center shrink-0" style={{ width: 72, height: 72, background: 'linear-gradient(135deg,#4C7DFF55,#15181D)' }}>
                        <Scissors size={22} color="#4C7DFF" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold truncate" style={{ color: '#F5F6F8' }}>{s.name}</h3>
                          <span className="text-xs flex items-center gap-0.5 shrink-0" style={{ color: '#e8b86d' }}>
                            <Star size={11} fill="#e8b86d" /> {s.rating}
                          </span>
                        </div>
                        <p className="text-xs mt-0.5" style={{ color: '#6b7280' }}>{s.category} · {s.price_tier}</p>
                        <div className="flex items-center gap-1.5 mt-2">
                          <span className="w-1.5 h-1.5 rounded-full" style={{ background: badge.color }} />
                          <span className="text-xs font-medium" style={{ color: badge.color }}>{badge.label}</span>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </>
        )}

        {activeNav === 'bookings' && (
          <div className="jio-enter jio-d1 px-5 pt-6">
            <h1 className="font-serif text-2xl mb-5" style={{ color: '#F5F6F8' }}>Your bookings</h1>
            {myBookings.length === 0 ? (
              <div className="rounded-2xl p-8 text-center" style={{ background: '#15181D', border: '1px dashed rgba(255,255,255,0.1)' }}>
                <p className="text-sm" style={{ color: '#6b7280' }}>No bookings yet</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {myBookings.map((b) => (
                  <div key={b.id} className="rounded-2xl p-4" style={{ background: '#15181D', border: '1px solid rgba(76,125,255,0.3)' }}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold px-2 py-1 rounded-full" style={{ background: 'rgba(76,125,255,0.16)', color: '#4C7DFF' }}>
                        {b.queue_entries?.status === 'done' ? 'Completed' : b.queue_entries?.status === 'in-service' ? 'In service' : 'In queue'}
                      </span>
                      <span className="text-xs" style={{ color: '#6b7280' }}>{new Date(b.created_at).toLocaleDateString()}</span>
                    </div>
                    <h3 className="text-sm font-semibold" style={{ color: '#F5F6F8' }}>{b.salons?.name}</h3>
                    <p className="text-xs mt-1" style={{ color: '#6b7280' }}>{b.queue_entries?.service} · Booking fee ₹{b.booking_fee_amount} ({b.payment_status})</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeNav === 'rewards' && (
          <div className="jio-enter jio-d1 px-5 pt-6 text-center">
            <h1 className="font-serif text-2xl mb-1" style={{ color: '#F5F6F8' }}>Rewards</h1>
            <p className="text-sm mb-7" style={{ color: '#8B92A0' }}>Coming soon</p>
            <div className="rounded-3xl p-7" style={{ background: '#15181D', border: '1px solid rgba(255,255,255,0.07)' }}>
              <Gift size={36} color="#4C7DFF" className="mx-auto" />
              <p className="text-sm mt-4" style={{ color: '#8B92A0' }}>Earn points every time you book through Jio Salon</p>
            </div>
          </div>
        )}

        {activeNav === 'profile' && (
          <div className="jio-enter jio-d1 px-5 pt-6">
            <div className="flex items-center gap-4 mb-7">
              <div className="rounded-full flex items-center justify-center font-semibold text-xl" style={{ width: 56, height: 56, background: '#4C7DFF', color: '#0B0D10' }}>
                {(user?.phone || 'U').slice(-1)}
              </div>
              <div>
                <h2 className="text-base font-semibold" style={{ color: '#F5F6F8' }}>Customer</h2>
                <p className="text-xs" style={{ color: '#6b7280' }}>{user?.phone}</p>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button className="text-left px-4 py-3.5 rounded-2xl text-sm font-medium active:scale-95 transition-transform" style={{ background: '#15181D', color: '#F5F6F8', border: '1px solid rgba(255,255,255,0.06)' }}>Saved salons</button>
              <button className="text-left px-4 py-3.5 rounded-2xl text-sm font-medium active:scale-95 transition-transform" style={{ background: '#15181D', color: '#F5F6F8', border: '1px solid rgba(255,255,255,0.06)' }}>Help & Support</button>
              <button onClick={handleLogout} className="text-left px-4 py-3.5 rounded-2xl text-sm font-medium active:scale-95 transition-transform" style={{ background: '#15181D', color: '#ef6b6b', border: '1px solid rgba(255,255,255,0.06)' }}>Log out</button>
            </div>
          </div>
        )}
      </div>

      {sheetSalon && (
        <BookingSheet
          salon={sheetSalon}
          user={user}
          queueCount={queueCounts[sheetSalon.id] || 0}
          onClose={() => setSheetSalon(null)}
          onBooked={() => {
            setSheetSalon(null);
            loadSalons(user.id);
          }}
        />
      )}

      <LiquidNav items={NAV} active={activeNav} onChange={setActiveNav} accent="#4C7DFF" />
    </div>
  );
}

function BookingSheet({ salon, user, queueCount, onClose, onBooked }) {
  const [service, setService] = useState('Haircut');
  const [stage, setStage] = useState('select');
  const [error, setError] = useState('');
  const badge = queueBadge(queueCount);

  const services = ['Haircut', 'Hair Spa', 'Beard Trim', 'Facial', 'Color'];

  const confirmBooking = async () => {
    setStage('processing');
    setError('');

    const { data: queueEntry, error: queueErr } = await supabase
      .from('queue_entries')
      .insert({ salon_id: salon.id, customer_id: user.id, customer_name: user.phone || 'Customer', service, status: 'waiting' })
      .select()
      .single();

    if (queueErr) {
      setError(queueErr.message);
      setStage('select');
      return;
    }

    const { data: booking, error: bookingErr } = await supabase
      .from('bookings')
      .insert({ customer_id: user.id, salon_id: salon.id, queue_entry_id: queueEntry.id, booking_fee_amount: BOOKING_FEE })
      .select()
      .single();

    if (bookingErr) {
      setError(bookingErr.message);
      setStage('select');
      return;
    }

    const res = await fetch('/api/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: BOOKING_FEE, bookingId: booking.id }),
    });
    const data = await res.json();

    if (!data.configured) {
      setStage('done-unpaid');
      return;
    }

    const scriptLoaded = await loadRazorpayScript();
    if (!scriptLoaded || !data.order) {
      setStage('done-unpaid');
      return;
    }

    const rzp = new window.Razorpay({
      key: data.keyId,
      amount: data.order.amount,
      currency: 'INR',
      name: 'Jio Salon',
      description: `Booking fee · ${salon.name}`,
      order_id: data.order.id,
      handler: async (response) => {
        await fetch('/api/verify-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...response, bookingId: booking.id }),
        });
        setStage('done-paid');
      },
      theme: { color: '#4C7DFF' },
      modal: { ondismiss: () => setStage('done-unpaid') },
    });
    rzp.open();
  };

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center" style={{ background: 'rgba(0,0,0,0.6)' }} onClick={onClose}>
      <div className="w-full max-w-md rounded-t-3xl p-6 jio-enter" style={{ background: '#0F1116', border: '1px solid rgba(255,255,255,0.08)' }} onClick={(e) => e.stopPropagation()}>
        {(stage === 'select' || stage === 'processing') && (
          <>
            <div className="flex items-center justify-between mb-1">
              <h2 className="font-serif text-xl" style={{ color: '#F5F6F8' }}>{salon.name}</h2>
              <button onClick={onClose}><X size={20} color="#6b7280" /></button>
            </div>
            <p className="text-xs mb-5" style={{ color: badge.color }}>{badge.label}</p>

            <p className="text-xs font-medium mb-2" style={{ color: '#8B92A0' }}>Choose a service</p>
            <div className="flex flex-wrap gap-2 mb-6">
              {services.map((s) => (
                <button key={s} onClick={() => setService(s)} className="px-3.5 py-2 rounded-full text-xs font-medium" style={{ background: service === s ? '#4C7DFF' : '#15181D', color: service === s ? '#0B0D10' : '#9aa1ad', border: '1px solid rgba(255,255,255,0.07)' }}>
                  {s}
                </button>
              ))}
            </div>

            <div className="rounded-2xl p-4 mb-5" style={{ background: '#15181D' }}>
              <div className="flex justify-between text-sm mb-1">
                <span style={{ color: '#8B92A0' }}>Booking fee</span>
                <span style={{ color: '#F5F6F8' }}>₹{BOOKING_FEE}</span>
              </div>
              <p className="text-xs" style={{ color: '#5b6270' }}>Pay the service cost directly to the salon via their UPI QR. No refunds.</p>
            </div>

            {error && <p className="text-xs mb-3" style={{ color: '#ef6b6b' }}>{error}</p>}

            <button onClick={confirmBooking} disabled={stage === 'processing'} className="w-full py-3.5 rounded-2xl font-semibold text-sm disabled:opacity-60" style={{ background: '#4C7DFF', color: '#0B0D10' }}>
              {stage === 'processing' ? 'Joining queue...' : `Pay ₹${BOOKING_FEE} & join queue`}
            </button>
          </>
        )}

        {(stage === 'done-paid' || stage === 'done-unpaid') && (
          <div className="text-center py-4">
            <div className="rounded-full flex items-center justify-center mx-auto mb-4" style={{ width: 56, height: 56, background: 'rgba(76,125,255,0.18)' }}>
              <Check size={24} color="#4C7DFF" />
            </div>
            <h2 className="font-serif text-xl mb-1" style={{ color: '#F5F6F8' }}>You're in the queue</h2>
            <p className="text-xs mb-5" style={{ color: '#8B92A0' }}>
              {stage === 'done-paid' ? 'Booking fee paid. ' : ''}We'll notify you as your turn approaches.
            </p>
            <button onClick={onBooked} className="w-full py-3.5 rounded-2xl font-semibold text-sm" style={{ background: '#15181D', color: '#F5F6F8', border: '1px solid rgba(255,255,255,0.08)' }}>Done</button>
          </div>
        )}
      </div>
    </div>
  );
}

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}
