'use client';

import { use, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { PetArt } from '@/components/pets/pet-art';
import { Delete } from 'lucide-react';
import { useVerifyChildPin } from '@/lib/hooks/useChildPin';
import { useSound } from '@/lib/hooks/useSound';
import { useKidT } from '@/lib/i18n/kid';
import { forgetFamilyCodeIf, isInvalidFamilyCodeError, rememberFamilyCode } from '@/lib/kid/remembered-family';

export default function KidLoginWithFamilyPage({
  params,
}: {
  params: Promise<{ familyCode: string }>;
}) {
  const { familyCode } = use(params);
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const router = useRouter();
  const verifyMutation = useVerifyChildPin(familyCode);
  const { playClick, playError, playRoutineComplete } = useSound();
  const t = useKidT();

  const handleNumberClick = (num: number) => {
    if (pin.length < 6) {
      playClick();
      setPin(pin + num);
      setError(null);
    }
  };

  const handleDelete = () => {
    if (pin.length > 0) {
      playClick();
      setPin(pin.slice(0, -1));
      setError(null);
    }
  };

  const handleClear = () => {
    playClick();
    setPin('');
    setError(null);
  };

  const verifyPin = async (pinToVerify: string) => {
    try {
      const result = await verifyMutation.mutateAsync(pinToVerify);
      if (result.success && result.child) {
        playRoutineComplete();
        const sessionData = {
          child: result.child,
          kidToken: result.kidToken,
          familyCode,
          timestamp: Date.now(),
          expiresIn: 8 * 60 * 60 * 1000,
        };
        localStorage.setItem('kidMode', JSON.stringify(sessionData));
        rememberFamilyCode(familyCode);
        router.push(`/kid/${result.child.id}`);
      }
    } catch (err: any) {
      playError();
      const wrongCode = isInvalidFamilyCodeError(err?.message);
      // The parent changed the code: drop it so the next visit asks for the new one.
      if (wrongCode) forgetFamilyCodeIf(familyCode);
      setError(wrongCode ? t('pin.wrongLink') : t('pin.tryAgain'));
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
      setPin('');
    }
  };

  // PINs are 4-6 digits, so a 4-digit entry may not be finished: it waits
  // for Go!, like the iOS and Android apps. Six digits can only be complete.
  useEffect(() => {
    if (pin.length === 6) {
      const pinToVerify = pin;
      const timer = setTimeout(() => verifyPin(pinToVerify), 300);
      return () => clearTimeout(timer);
    }
  }, [pin]);

  const handleGo = () => {
    if (pin.length >= 4 && !verifyMutation.isPending) {
      playClick();
      void verifyPin(pin);
    }
  };

  return (
    <main id="main-content" className="kid-mode-bg relative isolate flex min-h-screen items-center justify-center p-3 text-white"
      style={{ background: 'linear-gradient(135deg, var(--hero-fill), var(--hero-secondary-fill))', color: 'var(--hero-foreground)' }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[url('/home/family-hills.svg')] bg-[length:100%_60%] bg-bottom bg-no-repeat" />
      <div className="w-full max-w-sm">
        <header className="mb-4 flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold">ChoreStar</p>
            <h1 className="my-1 text-3xl font-black">{error ? t('pin.oops') : t('pin.welcome')}</h1>
            <p className="text-lg" aria-live="polite">{error || t('pin.enterPin')}</p>
          </div>
          <PetArt species="pup" stage="kid" mood="happy" showHabitat={false} className="h-auto w-1/4 shrink-0" />
        </header>

        <motion.div
          animate={isShaking ? { x: [-10, 10, -10, 10, 0] } : {}}
          transition={{ duration: 0.5 }}
          className="flex justify-center gap-4 mb-5"
        >
          {Array.from({ length: Math.max(4, pin.length) }, (_, index) => index).map((index) => (
            <motion.div
              key={index}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: index * 0.05 }}
              className={`w-5 h-5 rounded-full transition-all duration-300 ${
                index < pin.length
                  ? 'bg-white scale-110 shadow-lg shadow-white/50'
                  : 'bg-white/30 border-2 border-white/50'
              }`}
            />
          ))}
        </motion.div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <motion.button
              key={num}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleNumberClick(num)}
              className="kid-button aspect-square rounded-2xl bg-white text-4xl font-black text-purple-600 shadow-lg hover:shadow-xl transition-shadow"
            >
              {num}
            </motion.button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {/* Clear turns into Go! once the PIN could be complete, so it sits
              where a kid's thumb already is (below the pad it can scroll off). */}
          {pin.length >= 4 ? (
            <motion.button
              key="go"
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleGo}
              disabled={verifyMutation.isPending}
              data-testid="kid-pin-go"
              className="kid-button aspect-square rounded-2xl bg-green-500 text-white text-2xl font-black shadow-lg hover:shadow-xl transition-shadow flex items-center justify-center disabled:opacity-60"
            >
              {t('pin.go')}
            </motion.button>
          ) : (
            <motion.button
              key="clear"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleClear}
              className="kid-button aspect-square rounded-2xl bg-red-500 text-white text-xl font-bold shadow-lg hover:shadow-xl transition-shadow flex items-center justify-center"
            >
              {t('pin.clear')}
            </motion.button>
          )}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => handleNumberClick(0)}
            className="kid-button aspect-square rounded-2xl bg-white text-4xl font-black text-purple-600 shadow-lg hover:shadow-xl transition-shadow"
          >
            0
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleDelete}
            aria-label={t('pin.deleteDigit')}
            className="kid-button aspect-square rounded-2xl bg-orange-500 text-white shadow-lg hover:shadow-xl transition-shadow flex items-center justify-center"
          >
            <Delete className="w-10 h-10" aria-hidden="true" />
          </motion.button>
        </div>

        <AnimatePresence>
          {verifyMutation.isPending && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="text-center mt-8 text-white text-lg font-bold"
            >
              {t('pin.checking')}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          onClick={() => router.push('/kid-login?change=1')}
          className="mt-3 py-3 underline underline-offset-4 text-sm font-semibold mx-auto block"
        >
          {t('pin.differentFamily')}
        </motion.button>
      </div>
    </main>
  );
}
