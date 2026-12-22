'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';

export default function WorkflowsIndexPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/?tab=workflows');
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 space-y-3 bg-canvas text-fg-muted font-mono">
      <RefreshCw className="h-6 w-6 animate-spin text-accent" />
      <p className="text-xs uppercase tracking-widest">[ OPENING WORKFLOWS... ]</p>
    </div>
  );
}
