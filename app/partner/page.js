'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Plus, Home, Users, Wallet, User, QrCode } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import LiquidNav from '@/components/LiquidNav';

const NAV = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'queue', label: 'Queue', icon: Users },
  { id: 'earnings', label: 'Earnings', icon: Wallet },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function PartnerDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [salon, setSalon] = useState(null);
  const [queue, setQueue] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [activeNav, setActiveNav] = useState('dashboard');
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async (salonId) => {
    const { data: queueRows } = await supabase
      .from('queue_entries')
      .select('*')
      .eq('salon_id', salonId)
      .in('status', ['waiting', 'in-service'])
      .order('joined_at', { ascending: true });
    setQueue(queueRows || []);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const { data: bookingRows } = await supabase
      .from('bookings')
      .select('*')
      .eq('salon_id', salonId)
      .eq('payment_status', 'paid')
      .gte('created_at', today.toISOString());
    setBookings(bookingRows || []);
  }, []);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/login');
        return;
      }
      setUser(session.user);

      const { data: salonRow } = await supabase
        .from('salons')
        .select('*')
        .eq('owner_id', session.user.id)
        .maybeSingle();

      if (!salonRow) {
        router.replace('/partner/setup');
        return;
      }
      setSalon(salonRow);
      await loadData(salonRow.id);
      setLoading(false);
    };
    init();
  }, [router, loadData]);

  useEffect(() => {
    if (!salon) return;
    const channel = supabase
      .channel(`queue-${salon.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'queue_entries', filter: `salon_id=eq.${salon.id}` }, () => {
        loadData(salon.id);
      })
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [salon, loadData]);

  const toggleOpen = async () => {
    const newVal = !salon.is_open;
    setSalon((s) => ({ ...s, is_open: newVal }));
    await supabase.from('salons').update({ is_open: newVal }).eq('id', salon.id);
  };

  const canCallNext = !queue.some((c) => c.status === 'in-service') && queue.some((c) => c.status === 'waiting');

  const callNext = async () => {
    const next = queue.find((c) => c.status === 'waiting');
    if (!next) return;
    await supabase.from('queue_entries').update({ status: 'in-service', called_at: new Date().toISOString() }).eq('id', next.id);
  };

  const markDone = async (id) => {
    await supabase.from('queue_entries').update({ status: 'done', completed_at: new Date().toISOString() }).eq('id', id);
  };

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

  const servedToday = bookings.length;
  const revenueToday = bookings.reduce((sum, b) => sum + Number(b.booking_fee_amount || 0), 0);

  return (
    <div className="min-h-screen" style={{ background: '#0B0D10' }}>
      <div className="max-w-md mx-auto pb-32">
        {activeNav === 'dashboard' && (
          <div className="jio-enter jio-d1 px-5 pt-6">
            <div className="flex items-center justify-between mb-7">
              <div>
                <p className="text-xs" style={{ color: '#6b7280' }}>Partner Dashboard</p>
                <h1 className="font-serif text-2xl" style={{ color: '#F5F6F8' }}>{salon.name}</h1>
              </div>
              <button onClick={toggleOpen} className="flex items-center gap-2 px-3 py-2 rounded-full text-xs font-semibold active:scale-95 transition-transform" style={{ background: salon.is_open ? 'rgba(212,166,86,0.16)' : '#15181D', color: salon.is_open ? '#D4A656' : '#6b7280', border: '1px solid rgba(255,255,255,0.08)' }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: salon.is_open ? '#D4A656' : '#5b6270' }} />
                {salon.is_open ? 'Open' : 'Closed'}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3 mb-7">
              <StatCard value={`₹${revenueToday}`} sub="App revenue today" />
              <StatCard value={servedToday} sub="Booked today" />
              <StatCard value={queue.length} sub="In queue now" />
            </div>
            <div className="rounded-2xl p-4" style={{ background: '#15181D', border: '1px solid rgba(255,255,255,0.06)' }}>
              <p className="text-sm font-semibold mb-2" style={{ color: '#F5F6F8' }}>Right now</p>
              <p className="text-xs" style={{ color: '#8B92A0' }}>{queue.length} customers in queue · {queue.filter((c) => c.status === 'in-service').length} being served</p>
            </div>
          </div>
        )}

        {activeNav === 'queue' && (
          <div className="jio-enter jio-d1 px-5 pt-6">
            <div className="flex items-center justify-between mb-4">
              <h1 className="font-serif text-2xl" style={{ color: '#F5F6F8' }}>Live queue · {queue.length}</h1>
              <button onClick={callNext} disabled={!canCallNext} className="text-xs font-semibold px-3 py-1.5 rounded-full active:scale-95 transition-transform" style={{ background: canCallNext ? '#D4A656' : '#15181D', color: canCallNext ? '#0B0D10' : '#5b6270' }}>Call next</button>
            </div>
            <div className="flex flex-col gap-3 mb-5">
              {queue.length === 0 ? (
                <div className="rounded-2xl p-8 text-center" style={{ background: '#15181D', border: '1px dashed rgba(255,255,255,0.1)' }}>
                  <p className="text-sm" style={{ color: '#6b7280' }}>No one in queue right now</p>
                </div>
              ) : (
                queue.map((c) => <QueueRow key={c.id} customer={c} onDone={() => markDone(c.id)} />)
              )}
            </div>
            <AddWalkinForm salonId={salon.id} />
          </div>
        )}

        {activeNav === 'earnings' && (
          <div className="jio-enter jio-d1 px-5 pt-6">
            <h1 className="font-serif text-2xl mb-6" style={{ color: '#F5F6F8' }}>Earnings</h1>
            <div className="grid grid-cols-1 gap-3 mb-6">
              <StatCard value={`₹${revenueToday}`} sub="Jio Salon app revenue today (booking fees)" />
            </div>
            <div className="rounded-2xl p-4" style={{ background: '#15181D', border: '1px solid rgba(255,255,255,0.06)' }}>
              <p className="text-sm font-semibold mb-2" style={{ color: '#F5F6F8' }}>How you get paid</p>
              <p className="text-xs" style={{ color: '#8B92A0' }}>
                Customers pay your full service amount directly to your UPI ({salon.upi_id || 'not set'}) when they scan your QR in-store. Jio Salon never touches that money — only the small booking fee shown above.
              </p>
            </div>
          </div>
        )}

        {activeNav === 'profile' && (
          <div className="jio-enter jio-d1 px-5 pt-6">
            <div className="flex items-center gap-4 mb-7">
              <div className="rounded-full flex items-center justify-center font-semibold text-xl" style={{ width: 56, height: 56, background: '#D4A656', color: '#0B0D10' }}>
                {salon.name.charAt(0)}
              </div>
              <div>
                <h2 className="text-base font-semibold" style={{ color: '#F5F6F8' }}>{salon.name}</h2>
                <p className="text-xs" style={{ color: '#6b7280' }}>{salon.category} · {salon.address}</p>
              </div>
            </div>
            <div className="rounded-2xl p-4 mb-5 flex items-center gap-3" style={{ background: '#15181D', border: '1px solid rgba(255,255,255,0.06)' }}>
              {salon.qr_code_url ? (
                <img src={salon.qr_code_url} alt="QR" className="rounded-xl" style={{ width: 56, height: 56, objectFit: 'cover' }} />
              ) : (
                <div className="rounded-xl flex items-center justify-center" style={{ width: 56, height: 56, background: '#0B0D10' }}>
                  <QrCode size={22} color="#5b6270" />
                </div>
              )}
              <div>
                <p className="text-xs" style={{ color: '#8B92A0' }}>UPI ID</p>
                <p className="text-sm font-medium" style={{ color: '#F5F6F8' }}>{salon.upi_id || 'Not set'}</p>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button className="text-left px-4 py-3.5 rounded-2xl text-sm font-medium active:scale-95 transition-transform" style={{ background: '#15181D', color: '#F5F6F8', border: '1px solid rgba(255,255,255,0.06)' }}>Edit salon details</button>
              <button className="text-left px-4 py-3.5 rounded-2xl text-sm font-medium active:scale-95 transition-transform" style={{ background: '#15181D', color: '#F5F6F8', border: '1px solid rgba(255,255,255,0.06)' }}>Help & Support</button>
              <button onClick={handleLogout} className="text-left px-4 py-3.5 rounded-2xl text-sm font-medium active:scale-95 transition-transform" style={{ background: '#15181D', color: '#ef6b6b', border: '1px solid rgba(255,255,255,0.06)' }}>Log out</button>
            </div>
          </div>
        )}
      </div>

      <LiquidNav items={NAV} active={activeNav} onChange={setActiveNav} accent="#D4A656" />
    </div>
  );
}

function StatCard({ value, sub }) {
  return (
    <div className="rounded-2xl p-3.5 text-center" style={{ background: '#15181D', border: '1px solid rgba(255,255,255,0.06)' }}>
      <p className="font-serif text-xl" style={{ color: '#F5F6F8' }}>{value}</p>
      <p className="text-xs mt-1" style={{ color: '#6b7280' }}>{sub}</p>
    </div>
  );
}

function QueueRow({ customer, onDone }) {
  const isActive = customer.status === 'in-service';
  return (
    <div className="flex items-center gap-3 rounded-2xl p-3.5" style={{ background: isActive ? 'rgba(212,166,86,0.08)' : '#15181D', border: isActive ? '1px solid rgba(212,166,86,0.35)' : '1px solid rgba(255,255,255,0.06)' }}>
      <div className="rounded-full flex items-center justify-center font-semibold text-sm shrink-0" style={{ width: 40, height: 40, background: isActive ? '#D4A656' : '#0B0D10', color: isActive ? '#0B0D10' : '#8B92A0' }}>
        {customer.customer_name?.charAt(0)?.toUpperCase() || '?'}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold truncate" style={{ color: '#F5F6F8' }}>{customer.customer_name}</p>
        <p className="text-xs" style={{ color: '#6b7280' }}>{customer.service} · {new Date(customer.joined_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
      </div>
      {isActive ? (
        <button onClick={onDone} className="text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1 shrink-0 active:scale-95 transition-transform" style={{ background: '#D4A656', color: '#0B0D10' }}>
          <Check size={13} /> Payment received
        </button>
      ) : (
        <span className="text-xs font-medium shrink-0" style={{ color: '#5b6270' }}>Waiting</span>
      )}
    </div>
  );
}

function AddWalkinForm({ salonId }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [service, setService] = useState('Haircut');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!name.trim()) return;
    setLoading(true);
    await supabase.from('queue_entries').insert({
      salon_id: salonId,
      customer_id: null,
      customer_name: name.trim(),
      service,
      status: 'waiting',
    });
    setLoading(false);
    setName('');
    setOpen(false);
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="w-full py-3.5 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition-transform" style={{ background: 'rgba(212,166,86,0.12)', color: '#D4A656', border: '1px dashed rgba(212,166,86,0.4)' }}>
        <Plus size={16} /> Add walk-in
      </button>
    );
  }
  return (
    <div className="rounded-2xl p-4" style={{ background: '#15181D', border: '1px solid rgba(212,166,86,0.3)' }}>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer name" className="w-full bg-transparent outline-none text-sm mb-3 pb-2" style={{ color: '#F5F6F8', borderBottom: '1px solid rgba(255,255,255,0.1)' }} />
      <select value={service} onChange={(e) => setService(e.target.value)} className="w-full bg-transparent outline-none text-sm mb-4" style={{ color: '#F5F6F8' }}>
        <option style={{ color: '#000' }}>Haircut</option>
        <option style={{ color: '#000' }}>Hair Spa</option>
        <option style={{ color: '#000' }}>Facial</option>
        <option style={{ color: '#000' }}>Beard Trim</option>
      </select>
      <div className="flex gap-2">
        <button onClick={submit} disabled={loading} className="flex-1 py-2.5 rounded-xl font-semibold text-sm active:scale-95 transition-transform disabled:opacity-60" style={{ background: '#D4A656', color: '#0B0D10' }}>
          {loading ? 'Adding...' : 'Add to queue'}
        </button>
        <button onClick={() => setOpen(false)} className="px-4 py-2.5 rounded-xl text-sm" style={{ color: '#9aa1ad' }}>Cancel</button>
      </div>
    </div>
  );
}
