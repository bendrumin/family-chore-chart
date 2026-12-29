'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useKidT } from '@/lib/i18n/kid';
import { forgetFamilyCode, kidLoginPath, rememberedFamilyCode } from '@/lib/kid/remembered-family';

export default function KidLoginPage() {
  const [familyCode, setFamilyCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const t = useKidT();
  // Hidden until we know there is no remembered family to jump to, so a
  // sibling on a shared tablet never sees the code form flash past.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('change')) {
      forgetFamilyCode();
      setReady(true);
      return;
    }
    const code = rememberedFamilyCode();
    if (code) {
      const message = params.get('message');
      router.replace(kidLoginPath(code) + (message ? `?message=${encodeURIComponent(message)}` : ''));
      return;
    }
    setReady(true);
  }, [router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = familyCode.trim().toLowerCase();
    if (!code) {
      setError(t('login.noCode'));
      return;
    }
    setError(null);
    router.push(`/kid-login/${encodeURIComponent(code)}`);
  };

  if (!ready) return <div className="min-h-screen kid-mode-bg" aria-hidden />;

  return (
    <AuthShell title={t('login.title')} subtitle={t('login.subtitle')} footer={t('login.parentsHint')}>
      <motion.form
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        <div>
          <Label htmlFor="familyCode" className="font-semibold">
            {t('login.codeLabel')}
          </Label>
          <Input
            id="familyCode"
            type="text"
            value={familyCode}
            onChange={(e) => {
              setFamilyCode(e.target.value);
              setError(null);
            }}
            placeholder={t('login.codePlaceholder')}
            className="mt-2 h-14 text-lg font-mono"
            maxLength={12}
          />
          <div aria-live="polite" aria-atomic="true">
            {error && (
              <p role="alert" className="text-red-700 dark:text-red-300 text-sm mt-2">{error}</p>
            )}
          </div>
        </div>
        <Button
          type="submit"
          variant="gradient"
          size="lg"
          className="w-full h-14 text-xl font-bold text-white"
        >
          {t('login.continue')}
        </Button>
      </motion.form>

      <p className="mt-5 text-center text-sm text-gray-600 dark:text-gray-300">
        {t('login.linkHint')}<br />
        <code className="mt-1 inline-block break-all rounded-lg bg-indigo-50 p-2 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">chorestar.app/kid-login/abc12345</code>
      </p>
    </AuthShell>
  );
}
