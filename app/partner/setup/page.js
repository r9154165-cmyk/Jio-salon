'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Upload, Check } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

const CATEGORIES = ['Unisex Salon', 'Barber Shop', 'Beauty Parlour', 'Spa & Wellness'];

export default function PartnerSetupPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [address, setAddress] = useState('');
  const [upiId, setUpiId] = useState('');
  const [qrFile, setQrFile] = useState(null);
  const [qrPreview, setQrPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.replace('/login');
        return;
      }
      setUser(session.user);
    });
  }, [router]);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQrFile(file);
    setQrPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async () => {
    if (!name.trim() || !address.trim() || !upiId.trim()) {
      setError('Please fill in salon name, address, and UPI ID');
      return;
    }
    setLoading(true);
    setError('');

    let qrUrl = null;
    if (qrFile) {
      const ext = qrFile.name.split('.').pop();
      const path = `${user.id}-${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabase.storage.from('salon-qr-codes').upload(path, qrFile);
      if (uploadErr) {
        setError(uploadErr.message);
        setLoading(false);
        return;
      }
      const { data: pub } = supabase.storage.from('salon-qr-codes').getPublicUrl(path);
      qrUrl = pub.publicUrl;
    }

    const { error: insertErr } = await supabase.from('salons').insert({
      owner_id: user.id,
      name: name.trim(),
      category,
      address: address.trim(),
      upi_id: upiId.trim(),
      qr_code_url: qrUrl,
    });

    setLoading(false);
    if (insertErr) {
      setError(insertErr.message);
      return;
    }
    router.replace('/partner');
  };

  return (
    <div className="min-h-screen px-5 py-8" style={{ background: '#0B0D10' }}>
      <div className="max-w-md mx-auto">
        <div className="jio-enter jio-d1 mb-8 text-center">
          <p className="text-xs uppercase mb-2" style={{ color: '#6b7280', letterSpacing: '0.2em' }}>Partner setup</p>
          <h1 className="font-serif text-2xl" style={{ color: '#F5F6F8' }}>List your salon</h1>
        </div>

        <div className="jio-enter jio-d2 flex flex-col gap-4">
          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: '#8B92A0' }}>Salon name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Glamour Studio" className="w-full rounded-2xl px-4 py-3.5 text-sm outline-none" style={{ background: '#15181D', border: '1px solid rgba(255,255,255,0.09)', color: '#F5F6F8' }} />
          </div>

          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: '#8B92A0' }}>Category</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button key={c} onClick={() => setCategory(c)} className="px-3.5 py-2 rounded-full text-xs font-medium" style={{ background: category === c ? '#D4A656' : '#15181D', color: category === c ? '#0B0D10' : '#9aa1ad', border: '1px solid rgba(255,255,255,0.07)' }}>
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: '#8B92A0' }}>Address</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Shop no., street, area" className="w-full rounded-2xl px-4 py-3.5 text-sm outline-none" style={{ background: '#15181D', border: '1px solid rgba(255,255,255,0.09)', color: '#F5F6F8' }} />
          </div>

          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: '#8B92A0' }}>UPI ID (GPay / PhonePe / Paytm)</label>
            <input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="yourname@upi" className="w-full rounded-2xl px-4 py-3.5 text-sm outline-none" style={{ background: '#15181D', border: '1px solid rgba(255,255,255,0.09)', color: '#F5F6F8' }} />
          </div>

          <div>
            <label className="block text-xs font-medium mb-2" style={{ color: '#8B92A0' }}>Upload your UPI QR code</label>
            <label className="flex flex-col items-center justify-center gap-2 rounded-2xl py-8 cursor-pointer" style={{ background: '#15181D', border: '1px dashed rgba(212,166,86,0.4)' }}>
              {qrPreview ? (
                <img src={qrPreview} alt="QR preview" className="rounded-xl" style={{ width: 96, height: 96, objectFit: 'cover' }} />
              ) : (
                <>
                  <Upload size={22} color="#D4A656" />
                  <span className="text-xs" style={{ color: '#9aa1ad' }}>Tap to upload QR screenshot</span>
                </>
              )}
              <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
            </label>
          </div>

          {error && <p className="text-xs" style={{ color: '#ef6b6b' }}>{error}</p>}

          <button onClick={handleSubmit} disabled={loading} className="w-full mt-2 py-3.5 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-60" style={{ background: '#D4A656', color: '#0B0D10' }}>
            {loading ? 'Creating...' : <>List my salon <Check size={16} /></>}
          </button>
          <p className="text-xs text-center" style={{ color: '#5b6270' }}>
            No fees for the first year. Customers pay a small booking fee — your service payment comes directly to you via this QR.
          </p>
        </div>
      </div>
    </div>
  );
}
