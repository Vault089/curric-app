'use client';

import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { Label } from '@/components/ui/label';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  // The saved theme is only known in the browser.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className="space-y-6 p-4 md:p-8">
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
      <div className="grid max-w-xl gap-2 rounded-lg border bg-background p-6">
        <Label htmlFor="theme">Theme</Label>
        <select
          id="theme"
          className="rounded-md border bg-background px-3 py-2 text-sm"
          value={mounted ? theme : 'system'}
          onChange={(e) => setTheme(e.target.value)}
        >
          <option value="system">Same as my device</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </div>
    </div>
  );
}
