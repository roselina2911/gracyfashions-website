'use client';

import { useRouter } from 'next/navigation';

export default function AdminLogoutButton({ className }: { className?: string }) {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  };

  return (
    <button
      onClick={handleLogout}
      className={className ?? 'text-red-600 hover:text-red-700 font-medium'}
    >
      Logout
    </button>
  );
}
