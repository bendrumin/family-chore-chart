'use client';

import { useDaylight } from '@/lib/hooks/use-daylight'
import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, MotionConfig } from 'framer-motion';
import { Play, LogOut, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRoutines } from '@/lib/hooks/useRoutines';
import { KidChores } from '@/components/kid/kid-chores';
import { KidStats } from '@/components/kid/kid-stats';
import { KidVacationCard } from '@/components/kid/kid-vacation-card';
import { KidGoalCard, KidStore } from '@/components/kid/kid-wallet';
import { KidChallenges } from '@/components/kid/kid-challenges';
import { KidMoney } from '@/components/kid/kid-money';
import { KidPet } from '@/components/kid/kid-pet';
import { useKidWallet } from '@/lib/hooks/use-kid-wallet';
import { getRoutineIcon } from '@/lib/constants/routine-icons';
import { useKidT, useKidTemplateString } from '@/lib/i18n/kid';
import { isOnVacation, type VacationWindow } from '@/lib/utils/schedule';
import { kidLoginPath } from '@/lib/kid/remembered-family';
import { avatarHex } from '@/lib/utils/avatar-color'

interface ChildData {
  id: string;
  name: string;
  avatar_color: string | null;
  avatar_url: string | null;
  avatar_file: string | null;
  /** Short-lived signed URL for an uploaded photo. Minted server-side, since the
   *  bucket is private and kids are not authenticated Supabase users. */
  avatar_signed_url?: string | null;
}

export default function KidDashboardPage({ params }: { params: Promise<{ childId: string }> }) {
  const { childId } = use(params);
  const router = useRouter();
  const t = useKidT()
  const tpl = useKidTemplateString();
  const { sky } = useDaylight()
  const [child, setChild] = useState<ChildData | null>(null);
  const [kidToken, setKidToken] = useState<string | null>(null);
  // Bumped whenever a chore is ticked so the stats strip refetches.
  const [statsVersion, setStatsVersion] = useState(0);
  // The family's vacation window (migration 019), from /api/kid/child. Null
  // when there is none, when the endpoint predates the field, or when the
  // fetch fails — all of which mean the normal dashboard.
  const [vacation, setVacation] = useState<VacationWindow | null>(null);

  const { data: routines, isLoading } = useRoutines(childId);
  // Balance, goal, and store. Refetches whenever a chore is ticked (money
  // moves) or a wallet action completes.
  const { wallet, refresh: refreshWallet } = useKidWallet(kidToken, statsVersion);

  // Load child data from localStorage with expiry check
  useEffect(() => {
    const kidModeData = localStorage.getItem('kidMode');
    if (!kidModeData) {
      router.push('/kid-login'); // No session - go to base page to enter family code
      return;
    }

    try {
      const sessionData = JSON.parse(kidModeData);

      // Check if session has expired (8 hours)
      if (sessionData.timestamp && sessionData.expiresIn) {
        const now = Date.now();
        const sessionAge = now - sessionData.timestamp;

        if (sessionAge > sessionData.expiresIn) {
          // Session expired, clear and redirect (with family code if we have it)
          const familyCode = sessionData.familyCode;
          localStorage.removeItem('kidMode');
          router.push(familyCode ? `/kid-login/${familyCode}?message=Session expired` : '/kid-login?message=Session expired');
          return;
        }
      }

      if (sessionData.kidToken) setKidToken(sessionData.kidToken);
      const childData = sessionData.child || sessionData; // Support both new and old format
      if (childData.id !== childId) {
        const familyCode = sessionData.familyCode;
        router.push(familyCode ? `/kid-login/${familyCode}` : '/kid-login');
        return;
      }
      setChild(childData);

      // A signed URL captured at login expires well before the session does, so
      // re-mint on every load. Authorized by the kid token, not by childId.
      void (async () => {
        try {
          const kidToken = sessionData.kidToken
          if (!kidToken) return
          const res = await fetch('/api/kid/child', {
            headers: { Authorization: `Bearer ${kidToken}` },
            cache: 'no-store',
          })
          if (!res.ok) return
          const fresh = await res.json()
          if (fresh?.child?.id === childId) {
            setChild(fresh.child)
            setVacation(fresh.vacation ?? null)
          }
        } catch {
          // Decoration only — keep whatever the session already had.
        }
      })()
    } catch (error) {
      // Invalid session data, clear and redirect
      localStorage.removeItem('kidMode');
      router.push('/kid-login');
    }
  }, [childId, router]);

  const handleLogout = () => {
    let familyCode: string | null = null;
    try {
      familyCode = JSON.parse(localStorage.getItem('kidMode') ?? '{}').familyCode ?? null;
    } catch {
      // Unreadable session: the bare page falls back to the remembered code.
    }
    localStorage.removeItem('kidMode');
    router.push(kidLoginPath(familyCode));
  };

  const handlePlayRoutine = (routineId: string) => {
    router.push(`/kid/${childId}/routine/${routineId}`);
  };

  if (!child) {
    return (
      <div className="min-h-screen flex items-center justify-center kid-mode-bg">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="text-8xl"
        >
          ⭐
        </motion.div>
      </div>
    );
  }

  const activeRoutines = routines?.filter((r) => r.is_active) || [];

  // Vacation covering today: the chore list and routines rest behind a
  // celebratory card. The goal, stats, and store stay available.
  const onVacationToday = vacation ? isOnVacation(new Date(), [vacation]) : false;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen kid-mode-bg p-4 md:p-8">
        {/* Header */}
        <div
          data-sky={sky}
          className="kid-landscape mx-auto mb-6 grid max-w-6xl grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-3xl bg-black/15 bg-bottom bg-no-repeat p-5 shadow-lg md:p-8"
        >
          {/* Avatar — photo, then preset image, then emoji, then initial.
              avatar_file holds a single EMOJI, not a URL. It was previously fed
              into url(), which rendered nothing AND suppressed the initial, so an
              emoji avatar showed up here as an empty coloured circle. */}
          {(() => {
            const imageUrl = child.avatar_signed_url || child.avatar_url
            const emoji = !imageUrl && child.avatar_file ? child.avatar_file : null
            return (
              <div
                className="size-12 shrink-0 rounded-full flex items-center justify-center text-3xl font-black text-white ring-4 ring-white/30 shadow-lg sm:size-20 sm:text-4xl"
                style={{
                  backgroundColor: avatarHex(child.avatar_color) || '#6366f1',
                  backgroundImage: imageUrl ? `url(${imageUrl})` : undefined,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                {emoji ?? (!imageUrl ? child.name.charAt(0).toUpperCase() : null)}
              </div>
            )
          })()}

          <motion.div
            className="col-span-2 row-start-2 min-w-0 [overflow-wrap:anywhere] sm:col-span-1 sm:col-start-2 sm:row-start-1"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', duration: 0.6, bounce: 0.5 }}
          >
            <motion.h1
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-[clamp(1.25rem,6vw,1.5rem)] leading-tight sm:text-4xl font-black text-white sm:mb-1"
            >
              {t('dash.hi', { name: child.name })}
            </motion.h1>

            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="hidden sm:block sm:text-lg text-white font-semibold"
            >
              {t('dash.ready')}
            </motion.p>
          </motion.div>

          {/* Logout Button */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="col-start-2 row-start-1 ms-auto sm:col-start-3">
            <Button
              onClick={handleLogout}
              variant="ghost"
              className="text-white bg-black/20 hover:bg-black/30 rounded-xl gap-2 min-h-11 min-w-11 px-3"
            >
              <LogOut className="w-5 h-5" />
              <span className="text-sm">{t('dash.logout')}</span>
            </Button>
          </motion.div>
        </div>

        {/* Vacation covering today: the celebration takes the chores' place. */}
        {kidToken && onVacationToday && vacation && (
          <KidVacationCard kidToken={kidToken} endsOn={vacation.ends_on} />
        )}

        <div className="mx-auto grid max-w-6xl items-start gap-x-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className={onVacationToday ? "hidden" : "min-w-0"}>
            {kidToken && !onVacationToday && (
              <KidChores
                kidToken={kidToken}
                iconTint={avatarHex(child.avatar_color) ?? undefined}
                onChanged={() => setStatsVersion(v => v + 1)}
              />
            )}

            {/* Routines Grid — resting during a vacation, like the chores */}
            {!onVacationToday && (
              <div className="max-w-2xl mx-auto mb-8">
                {isLoading ? (
                  <div className="flex items-center justify-center py-20" role="status" aria-live="polite">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      className="text-8xl"
                    >
                      ⭐
                    </motion.div>
                    <span className="sr-only">{t('dash.loadingRoutines')}</span>
                  </div>
                ) : activeRoutines.length === 0 ? (
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-center rounded-3xl bg-black/10 p-6"
                  >
                    <div className="text-4xl mb-3">📋</div>
                    <h2 className="text-2xl font-black text-white mb-2">{t('dash.noRoutinesTitle')}</h2>
                    <p className="text-xl text-white">{t('dash.noRoutinesBody')}</p>
                  </motion.div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 [&>*:only-child]:col-span-full">
                    {activeRoutines.map((routine, index) => {
                      const IconComponent = getRoutineIcon(routine.icon).icon;
                      const completedToday = routine.completedToday === true;

                      return (
                        <motion.div
                          key={routine.id}
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{
                            delay: 0.1 * index,
                            type: 'spring',
                            duration: 0.6,
                            bounce: 0.4,
                          }}
                        >
                          <motion.button
                            whileHover={{ scale: 1.05, y: -5 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handlePlayRoutine(routine.id)}
                            className="w-full bg-white rounded-3xl p-5 shadow-lg hover:shadow-xl transition-all text-start relative overflow-hidden"
                          >
                            {/* Background Pattern */}
                            <div
                              className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-10"
                              style={{
                                backgroundColor: routine.color,
                                transform: 'translate(30%, -30%)',
                              }}
                            />

                            {/* Icon */}
                            <div
                              className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 relative z-10"
                              style={{
                                backgroundColor: `${routine.color}20`,
                              }}
                            >
                              {IconComponent && (
                                <IconComponent className="w-10 h-10" style={{ color: routine.color, strokeWidth: 2.5 }} />
                              )}
                            </div>

                            {/* Routine Name */}
                            <h3 className="text-2xl font-black mb-2 relative z-10 break-words" style={{ color: routine.color }}>
                              {tpl(routine.name)}
                            </h3>

                            {/* Steps Count */}
                            <p className="text-gray-600 font-bold mb-4 relative z-10">
                              {t('dash.steps', { count: routine.routine_steps?.length || 0 })}
                            </p>

                            {/* Play Button */}
                            <div className="flex flex-wrap items-center justify-between gap-2 relative z-10">
                              <div
                                className="flex items-center gap-2 font-black text-lg"
                                style={{ color: routine.color }}
                              >
                                <Play className="w-6 h-6" fill={routine.color} />
                                {t('dash.start')}
                              </div>

                              {/* Reward */}
                              <div className="bg-yellow-100 px-3 py-1 rounded-full">
                                <span className="text-yellow-700 font-black text-sm">+{routine.reward_cents}¢</span>
                              </div>
                            </div>

                            {/* Completed Badge */}
                            {completedToday && (
                              <div className="absolute top-4 end-4 bg-green-500 text-white px-3 py-1 rounded-full flex items-center gap-1 text-sm font-bold">
                                <CheckCircle2 className="w-4 h-4" />
                                {t('dash.doneBadge')}
                              </div>
                            )}
                          </motion.button>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
          <div className={onVacationToday ? "min-w-0 lg:col-span-2" : "min-w-0"}>
            {/* Star Pets (migration 034): the pet that grows from what the kid
                does. Free families get the basic pet; renders nothing when a
                parent switched pets off. Refetches after every tick. */}
            {kidToken && <KidPet kidToken={kidToken} refreshKey={statsVersion} />}

            {/* Spend / Save / Give jars, screen-time minutes and money news
                (Premium). Renders nothing for a free family. */}
            {kidToken && wallet && <KidMoney wallet={wallet} />}

            {/* What the money is FOR: the goal the kid is saving toward. */}
            {kidToken && wallet && (
              <KidGoalCard kidToken={kidToken} wallet={wallet} onChanged={refreshWallet} />
            )}

            {/* Family challenges (Premium): the team goal shared with siblings.
                Renders nothing when there is none. Refetches after every tick. */}
            {kidToken && <KidChallenges kidToken={kidToken} refreshKey={statsVersion} />}

            {/* The kid's own numbers: streak, this week's money, badges. The parent
                dashboard has always had these; the kid never saw them. */}
            {kidToken && <KidStats kidToken={kidToken} childName={child.name} refreshKey={statsVersion} />}

            {/* Things money cannot buy, priced by the family. */}
            {kidToken && wallet && (
              <KidStore kidToken={kidToken} wallet={wallet} onChanged={refreshWallet} />
            )}
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
