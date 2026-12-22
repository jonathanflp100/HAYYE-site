import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Skeleton } from '../../components/ui/skeleton';
import { Switch } from '../../components/ui/switch';
import { MoneyConfirmDialog } from '../../components/admin/MoneyConfirmDialog';

interface AppSettingRow {
  key: string;
  value: unknown;
}

export const SettingsPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [releaseDays, setReleaseDays] = useState('14');
  const [commOnProfPurchases, setCommOnProfPurchases] = useState(false);
  const [minPayout, setMinPayout] = useState('50');
  const [supportWhatsapp, setSupportWhatsapp] = useState('');

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('app_settings')
        .select('key, value')
        .in('key', [
          'commission_release_days',
          'commission_on_professional_purchases',
          'min_payout',
          'support_whatsapp',
        ]);

      if (error) {
        toast.error(error.message);
        return;
      }

      const map = new Map<string, unknown>();
      if (Array.isArray(data)) {
        (data as AppSettingRow[]).forEach((row) => map.set(row.key, row.value));
      }

      if (map.has('commission_release_days')) {
        setReleaseDays(String(map.get('commission_release_days') ?? 14));
      }
      if (map.has('commission_on_professional_purchases')) {
        setCommOnProfPurchases(Boolean(map.get('commission_on_professional_purchases')));
      } else {
        setCommOnProfPurchases(false);
      }
      if (map.has('min_payout')) {
        setMinPayout(String(map.get('min_payout') ?? 50));
      }
      if (map.has('support_whatsapp')) {
        setSupportWhatsapp(String(map.get('support_whatsapp') ?? ''));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSaveSettings = async () => {
    if (!supabase) return;
    setSaving(true);
    try {
      const rows = [
        {
          key: 'commission_release_days',
          value: Math.max(0, Number.parseInt(releaseDays, 10) || 0),
        },
        {
          key: 'commission_on_professional_purchases',
          value: Boolean(commOnProfPurchases),
        },
        {
          key: 'min_payout',
          value: Math.max(0, Number.parseFloat(minPayout) || 0),
        },
        {
          key: 'support_whatsapp',
          value: supportWhatsapp.trim(),
        },
      ];

      const { error } = await supabase
        .from('app_settings')
        .upsert(rows, { onConflict: 'key' });

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success('Configurações salvas com sucesso!');
      setConfirmOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Parâmetros financeiros e suporte (app_settings)</CardTitle>
          <CardDescription>
            Valores globais armazenados em formato jsonb na tabela app_settings.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="set-days">Prazo de liberação de comissão (dias)</Label>
                  <Input
                    id="set-days"
                    type="number"
                    min="0"
                    value={releaseDays}
                    onChange={(e) => setReleaseDays(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-min-payout">Saque mínimo (R$)</Label>
                  <Input
                    id="set-min-payout"
                    type="number"
                    step="0.01"
                    min="0"
                    value={minPayout}
                    onChange={(e) => setMinPayout(e.target.value)}
                  />
                </div>
              </div>

              <div className="rounded-lg border border-[#163A2B]/10 bg-[#FBF8F2] p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#163A2B]">
                    Comissão sobre compras de profissionais
                  </p>
                  <p className="text-xs text-[#163A2B]/65">
                    Padrão: desativado (false). Ative somente se compras com tabela profissional também gerarem comissão.
                  </p>
                </div>
                <Switch
                  checked={commOnProfPurchases}
                  onCheckedChange={setCommOnProfPurchases}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="set-whatsapp">WhatsApp de suporte</Label>
                <Input
                  id="set-whatsapp"
                  value={supportWhatsapp}
                  onChange={(e) => setSupportWhatsapp(e.target.value)}
                  placeholder="5511999999999"
                />
              </div>

              <Button type="button" onClick={() => setConfirmOpen(true)} disabled={saving}>
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Salvar configurações
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <MoneyConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirmar alteração de parâmetros financeiros"
        description="As alterações de prazo de liberação, saque mínimo e regra de comissão em compras profissionais afetam cálculos futuros da plataforma. Deseja salvar?"
        confirmLabel="Salvar parâmetros"
        loading={saving}
        onConfirm={handleSaveSettings}
      />
    </div>
  );
};
