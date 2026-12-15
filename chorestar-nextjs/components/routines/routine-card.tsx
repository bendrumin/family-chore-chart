'use client';

import { useState, memo } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Edit, Trash2, Play, CheckCircle2, Circle, Volume2, Timer, Copy } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { CopyToKidsDialog } from '@/components/children/copy-to-kids-dialog';
import { ROUTINE_ICONS, type RoutineIconKey } from '@/lib/constants/routine-icons';
import { useDeleteRoutine } from '@/lib/hooks/useRoutines';
import { toast } from 'sonner';
import { playSound } from '@/lib/utils/sound';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';

interface RoutineCardProps {
  routine: {
    id: string;
    child_id?: string;
    name: string;
    type: 'morning' | 'bedtime' | 'afterschool' | 'custom';
    icon: string;
    color: string;
    reward_cents: number;
    is_active: boolean;
    auto_read_aloud?: boolean;
    target_duration_seconds?: number | null;
    routine_steps?: Array<{
      id: string;
      title: string;
      icon: string;
      order_index: number;
      image_url?: string | null;
    }>;
  };
  completedToday?: boolean;
  onEdit: () => void;
  onPlay?: () => void;
  showActions?: boolean;
}

export const RoutineCard = memo(function RoutineCard({
  routine,
  completedToday = false,
  onEdit,
  onPlay,
  showActions = true,
}: RoutineCardProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showCopy, setShowCopy] = useState(false);
  const deleteMutation = useDeleteRoutine();
  const queryClient = useQueryClient();

  const handleCopy = async (childIds: string[]): Promise<boolean> => {
    try {
      const res = await fetch(`/api/routines/${routine.id}/copy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ childIds }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not copy the routine');
      queryClient.invalidateQueries({ queryKey: ['routines'] });
      playSound('success');
      const list = (n: string[]) => (n.length === 1 ? n[0] : `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}`);
      const names: string[] = (data.kidNames ?? []).filter(Boolean);
      const skipped: string[] = (data.skippedNames ?? []).filter(Boolean);
      if (names.length === 0) {
        toast.info(skipped.length ? `${list(skipped)} already ${skipped.length === 1 ? 'has' : 'have'} ${routine.name}.` : 'Nothing to copy.');
        return true;
      }
      toast.success(`${routine.name} copied to ${list(names)}.${skipped.length ? ` ${list(skipped)} already had it.` : ''}`, {
        description: data.photosDropped
          ? "Step pictures weren't copied: adding pictures to steps needs Premium. The steps show their icons instead."
          : undefined,
      });
      return true;
    } catch (error: any) {
      playSound('error');
      toast.error(error.message || 'Could not copy the routine');
      return false;
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteMutation.mutateAsync(routine.id);
      playSound('success');
      toast.success('Routine deleted successfully');
    } catch (error: any) {
      playSound('error');
      toast.error(error.message || 'Failed to delete routine');
    } finally {
      setIsDeleting(false);
    }
  };

  const IconComponent = ROUTINE_ICONS[routine.icon as RoutineIconKey]?.icon;
  const stepCount = routine.routine_steps?.length || 0;

  const typeLabels = {
    morning: 'Morning',
    bedtime: 'Bedtime',
    afterschool: 'After School',
    custom: 'Custom',
  };

  return (
    <Card
      className="relative overflow-hidden border border-gray-200 dark:border-gray-700 shadow-md rounded-xl"
      style={{
        // Fades to the theme's card colour, not white, so dark mode has no white band.
        background: `linear-gradient(180deg, ${routine.color}15 0%, ${routine.color}08 50%, var(--card-bg) 100%)`,
      }}
    >
      {/* Completed Badge */}
      {completedToday && (
        <div className="absolute top-3 right-3 z-10">
          <Badge className="bg-gradient-to-r from-green-500 to-emerald-500 text-white gap-1 px-2.5 py-1 shadow-md font-semibold rounded-lg text-xs">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Done
          </Badge>
        </div>
      )}

      <div className="p-5">
        {/* Header */}
        <div className="flex items-start gap-3.5 mb-4">
          {/* Icon */}
          <div
            className="flex-shrink-0 w-16 h-16 rounded-xl flex items-center justify-center shadow-md"
            style={{
              background: `linear-gradient(180deg, ${routine.color} 0%, ${routine.color}dd 100%)`,
            }}
          >
            {IconComponent && <IconComponent className="w-8 h-8 text-white" />}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold mb-1.5 truncate text-gray-900 dark:text-gray-100">{routine.name}</h3>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge
                variant="outline"
                className="text-xs font-semibold rounded-lg px-2.5 py-0.5 border-2"
                style={{
                  borderColor: `${routine.color}40`,
                  backgroundColor: `${routine.color}08`,
                  color: routine.color
                }}
              >
                {typeLabels[routine.type]}
              </Badge>
              <span className="text-xs font-medium text-gray-600 dark:text-gray-400">{stepCount} steps</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-md" style={{
                backgroundColor: `${routine.color}15`,
                color: routine.color
              }}>
                +{routine.reward_cents}¢
              </span>
            </div>
          </div>
        </div>

        {/* Steps Preview */}
        {stepCount > 0 && (
          <div className="mb-4">
            <div className="flex items-center gap-1.5 flex-wrap">
              {routine.routine_steps?.slice(0, 5).map((step, index) => {
                const StepIcon = ROUTINE_ICONS[step.icon as RoutineIconKey]?.icon;
                return (
                  <div
                    key={step.id}
                    className="w-9 h-9 rounded-lg bg-white dark:bg-gray-800 shadow-sm flex items-center justify-center border border-gray-200 dark:border-gray-700"
                    style={{ borderLeftWidth: '3px', borderLeftColor: routine.color }}
                    title={step.title}
                  >
                    {step.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={step.image_url} alt="" className="w-full h-full rounded-md object-cover" />
                    ) : StepIcon ? (
                      <StepIcon className="w-4 h-4" style={{ color: routine.color }} />
                    ) : (
                      <Circle className="w-3.5 h-3.5" style={{ color: routine.color }} />
                    )}
                  </div>
                );
              })}
              {stepCount > 5 && (
                <div
                  className="w-9 h-9 rounded-lg bg-white dark:bg-gray-800 shadow-sm flex items-center justify-center text-xs font-bold border border-gray-200 dark:border-gray-700"
                  style={{ color: routine.color }}
                >
                  +{stepCount - 5}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Kid-friendly helpers (migration 032) */}
        {(routine.auto_read_aloud || !!routine.target_duration_seconds) && (
          <div className="flex items-center gap-2 flex-wrap mb-4 text-xs font-medium text-gray-600 dark:text-gray-400">
            {routine.auto_read_aloud && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800">
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" /> Reads aloud
              </span>
            )}
            {!!routine.target_duration_seconds && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800">
                <Timer className="w-3.5 h-3.5" aria-hidden="true" /> Finish in {Math.round(routine.target_duration_seconds / 60)} min
              </span>
            )}
          </div>
        )}

        {/* Actions */}
        {showActions && (
          <div className="flex items-center gap-2">
            {onPlay && (
              <Button
                onClick={onPlay}
                disabled={completedToday}
                className="flex-1 gap-2 font-semibold rounded-lg shadow-sm"
                style={{
                  background: completedToday
                    ? undefined
                    : `linear-gradient(180deg, ${routine.color} 0%, ${routine.color}dd 100%)`,
                  color: 'white',
                }}
              >
                <Play className="w-4 h-4" />
                {completedToday ? 'Done' : 'Start'}
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={onEdit}
              aria-label={`Edit ${routine.name}`}
              className="gap-1 rounded-lg font-medium border-gray-300 dark:border-gray-600"
            >
              <Edit className="w-3.5 h-3.5" />
            </Button>

            {routine.child_id && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCopy(true)}
                aria-label={`Copy ${routine.name} to other kids`}
                title="Copy to other kids"
                className="gap-1 rounded-lg font-medium border-gray-300 dark:border-gray-600"
              >
                <Copy className="w-3.5 h-3.5" />
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowDeleteConfirm(true)}
              disabled={isDeleting}
              aria-label={`Delete ${routine.name}`}
              className="gap-1 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg font-medium border-gray-300 dark:border-gray-600"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        )}
      </div>

      {/* Active Indicator */}
      {!routine.is_active && (
        <div className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center">
          <Badge variant="secondary">Inactive</Badge>
        </div>
      )}

      {routine.child_id && (
        <CopyToKidsDialog
          open={showCopy}
          onOpenChange={setShowCopy}
          excludeChildIds={[routine.child_id]}
          title={`Copy "${routine.name}"`}
          description="Each kid gets their own copy with every step, timer and reward. They run it and earn on their own, and you can edit each copy separately."
          onCopy={handleCopy}
        />
      )}

      <ConfirmationDialog
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        onConfirm={handleDelete}
        title={`Delete "${routine.name}"?`}
        description="This cannot be undone."
        confirmText="Delete"
        variant="danger"
        isLoading={isDeleting}
      />
    </Card>
  );
})
