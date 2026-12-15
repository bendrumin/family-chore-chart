'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { FloatingSparkles } from '@/components/kid/floating-sparkles';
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
    <div className="min-h-screen flex items-center justify-center p-4 kid-mode-bg">
      <div className="w-full max-w-md">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', duration: 0.6 }}
          className="text-center"
        >
          <div className="text-8xl mb-6">👋</div>
          <h1 className="text-4xl font-black text-white mb-2">{t('login.title')}</h1>
          <p className="text-xl text-white mb-8">
            {t('login.subtitle')}
          </p>
          <p className="text-sm text-white/90 mb-6">
            {t('login.linkHint')}<br />
            <code className="bg-white/20 px-2 py-1 rounded">chorestar.app/kid-login/abc12345</code>
          </p>
        </motion.div>

        <motion.form
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          <div>
            <Label htmlFor="familyCode" className="text-white font-semibold">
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
              className="mt-2 h-14 text-lg font-mono bg-white/90"
              maxLength={12}
            />
            <div aria-live="polite" aria-atomic="true">
              {error && (
                <p role="alert" className="text-red-200 text-sm mt-2">{error}</p>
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

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-8 text-center text-white/90 text-sm"
        >
          {t('login.parentsHint')}
        </motion.p>

        <FloatingSparkles />
      </div>
    </div>
  );
}
