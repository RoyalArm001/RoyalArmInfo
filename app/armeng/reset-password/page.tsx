import { Suspense } from 'react';
import { HayLingoResetPasswordPage } from '../../../features/armeng/components/HayLingoAuthPages';

export const dynamic = 'force-dynamic';

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950" />}>
      <HayLingoResetPasswordPage />
    </Suspense>
  );
}
