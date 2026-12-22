import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { computeDailyProgress } from '../lib/careHelpers';
import { useAuth } from './useAuth';
import type { CarePlan, CarePlanItem, HabitLog } from '../types';

export interface CareProgressSummary {
  loading: boolean;
  hasConsent: boolean;
  hasResponse: boolean;
  activePlan: CarePlan | null;
  percent: number;
  completedCount: number;
  totalItems: number;
}

export function useCareProgress(): CareProgressSummary & { refresh: () => Promise<void> } {
  const { user } = useAuth();
  const [state, setState] = useState<CareProgressSummary>({
    loading: true,
    hasConsent: false,
    hasResponse: false,
    activePlan: null,
    percent: 0,
    completedCount: 0,
    totalItems: 0,
  });

  const load = useCallback(async () => {
    if (!supabase || !user) {
      setState((prev) => ({ ...prev, loading: false }));
      return;
    }

    try {
      const [consentRes, respRes, planRes] = await Promise.all([
        supabase
          .from('consent_records')
          .select('id')
          .eq('user_id', user.id)
          .eq('consent_type', 'dados_saude')
          .eq('granted', true)
          .limit(1),
        supabase
          .from('questionnaire_responses')
          .select('id')
          .eq('user_id', user.id)
          .limit(1),
        supabase
          .from('care_plans')
          .select('*')
          .eq('user_id', user.id)
          .eq('status', 'ativo')
          .limit(1),
      ]);

      const hasConsent = Boolean(consentRes.data && consentRes.data.length > 0);
      const hasResponse = Boolean(respRes.data && respRes.data.length > 0);
      const activePlan =
        planRes.data && planRes.data.length > 0 ? (planRes.data[0] as CarePlan) : null;

      if (!activePlan) {
        setState({
          loading: false,
          hasConsent,
          hasResponse,
          activePlan: null,
          percent: 0,
          completedCount: 0,
          totalItems: 0,
        });
        return;
      }

      const [itemsRes, logsRes] = await Promise.all([
        supabase.from('care_plan_items').select('*').eq('care_plan_id', activePlan.id),
        supabase.from('habit_logs').select('*').eq('user_id', user.id),
      ]);

      const items = Array.isArray(itemsRes.data) ? (itemsRes.data as CarePlanItem[]) : [];
      const logs = Array.isArray(logsRes.data) ? (logsRes.data as HabitLog[]) : [];
      const daily = computeDailyProgress(items, logs);

      setState({
        loading: false,
        hasConsent,
        hasResponse,
        activePlan,
        percent: daily.percent,
        completedCount: daily.completedCount,
        totalItems: daily.totalItems,
      });
    } catch {
      setState((prev) => ({ ...prev, loading: false }));
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, refresh: load };
}
