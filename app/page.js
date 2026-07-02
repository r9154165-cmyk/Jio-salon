'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';

export default function RootPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const run = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace('/login');
        return;
      }
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .maybeSingle();

      if (profile?.role === 'partner') {
        const { data: salon } = await supabase
          .from('salons')
          .select('id')
          .eq('owner_id', session.user.id)
          .maybeSingle();
        router.replace(salon ? '/partner' : '/partner/setup');
      } else {
        router.replace('/home');
      }
    };
    run();
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#0B0D10' }}>
      {checking && <p style={{ color: '#5b6270' }} className="text-sm">Loading...</p>}
    </div>
  );
}
