'use client';

import { useAuthStore } from '@/store/auth';
import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Sidebar from '@/components/Sidebar';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, hydrated, hydrate } = useAuthStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-mist">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!useAuthStore.getState().token) {
    if (pathname !== '/login') window.location.href = '/login';
    return null;
  }

  return (
    <div className="min-h-screen bg-mist">
      <Sidebar />
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <header className="sticky top-0 z-20 bg-white border-b border-sky-200">
          <div className="flex items-center justify-between px-6 py-4">
            <h1 className="text-xl font-semibold text-ink">
              {usePathname().split('/').slice(-1)[0] || 'Dashboard'}
            </h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted hidden sm:block">
                Joy Ministries Admin
              </span>
            </div>
          </div>
        </header>
        <main className="flex-1 p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}