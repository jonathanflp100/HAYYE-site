import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  Bell,
  CheckCircle2,
  Clock,
  Copy,
  FileUp,
  Loader2,
  LogOut,
  MapPin,
  Plus,
  ShieldCheck,
  Trash2,
  User,
  XCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatCep, getRoleLabel } from '../lib/format';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import type { Address } from '../types';
import { AppShell } from '../components/AppShell';

interface NotifPrefs {
  orders: boolean;
  contents: boolean;
  care: boolean;
}

const DEFAULT_PREFS: NotifPrefs = {
  orders: true,
  contents: true,
  care: true,
};

export const ProfilePage: React.FC = () => {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);

  const [addrLabel, setAddrLabel] = useState('Casa');
  const [addrCep, setAddrCep] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrNumber, setAddrNumber] = useState('');
  const [addrComplement, setAddrComplement] = useState('');
  const [addrDistrict, setAddrDistrict] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');

  // Professional verification state
  const [profession, setProfession] = useState('');
  const [council, setCouncil] = useState('');
  const [registration, setRegistration] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [submittingProf, setSubmittingProf] = useState(false);

  // Notification preferences
  const prefsKey = user ? `hayye_notif_prefs_${user.id}` : 'hayye_notif_prefs';
  const [notifPrefs, setNotifPrefs] = useState<NotifPrefs>(() => {
    try {
      const raw = localStorage.getItem(prefsKey);
      if (!raw) return DEFAULT_PREFS;
      return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
    } catch {
      return DEFAULT_PREFS;
    }
  });

  const loadAddresses = useCallback(async () => {
    if (!supabase || !user) {
      setLoadingAddresses(false);
      return;
    }
    setLoadingAddresses(true);
    try {
      const { data, error } = await supabase
        .from('addresses')
        .select('id, user_id, label, cep, street, number, complement, district, city, state, is_default')
        .eq('user_id', user.id)
        .order('is_default', { ascending: false });

      if (!error && Array.isArray(data)) {
        setAddresses(data as Address[]);
      }
    } finally {
      setLoadingAddresses(false);
    }
  }, [user]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const handleTogglePref = (key: keyof NotifPrefs) => {
    setNotifPrefs((prev) => {
      const updated = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(prefsKey, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
    showToast('Preferência atualizada.', 'info');
  };

  const handleCopyCode = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      showToast('Código copiado!', 'success');
    } catch {
      showToast('Não foi possível copiar o código.', 'error');
    }
  };

  const handleCepLookup = async (raw: string) => {
    const formatted = formatCep(raw);
    setAddrCep(formatted);
    const digits = raw.replace(/\D/g, '');
    if (digits.length === 8) {
      try {
        const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
        if (res.ok) {
          const data = (await res.json()) as {
            erro?: boolean;
            logradouro?: string;
            bairro?: string;
            localidade?: string;
            uf?: string;
          };
          if (!data.erro) {
            setAddrStreet(data.logradouro || '');
            setAddrDistrict(data.bairro || '');
            setAddrCity(data.localidade || '');
            setAddrState(data.uf || '');
          }
        }
      } catch {
        // fallback manual input
      }
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    const digits = addrCep.replace(/\D/g, '');
    if (digits.length !== 8) {
      showToast('Informe um CEP válido com 8 dígitos.', 'error');
      return;
    }

    setSavingAddress(true);
    try {
      const { error } = await supabase.from('addresses').insert({
        user_id: user.id,
        label: addrLabel.trim() || 'Entrega',
        cep: formatCep(digits),
        street: addrStreet.trim(),
        number: addrNumber.trim(),
        complement: addrComplement.trim() || null,
        district: addrDistrict.trim(),
        city: addrCity.trim(),
        state: addrState.trim().toUpperCase().slice(0, 2),
        is_default: addresses.length === 0,
      });

      if (error) {
        showToast('Não foi possível salvar o endereço.', 'error');
        return;
      }

      setAddrCep('');
      setAddrStreet('');
      setAddrNumber('');
      setAddrComplement('');
      setAddrDistrict('');
      setAddrCity('');
      setAddrState('');
      setShowNewAddress(false);
      showToast('Endereço adicionado!', 'success');
      await loadAddresses();
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!supabase || !user) return;
    const { error } = await supabase
      .from('addresses')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (!error) {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast('Endereço removido.', 'info');
    }
  };

  const handleProfessionalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    if (!docFile) {
      showToast('Envie um documento comprobatório do seu registro.', 'error');
      return;
    }

    setSubmittingProf(true);
    try {
      const safeName = docFile.name.replace(/[^A-Za-z0-9._-]/g, '_');
      const documentPath = `${user.id}/${Date.now()}_${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from('professional-docs')
        .upload(documentPath, docFile, { upsert: false });

      if (uploadError) {
        showToast('Falha ao enviar o documento. Tente outro arquivo.', 'error');
        return;
      }

      const { error: rpcError } = await supabase.rpc('request_professional', {
        p_profession: profession.trim(),
        p_council: council.trim().toUpperCase(),
        p_registration: registration.trim(),
        p_document_path: documentPath,
      });

      if (rpcError) {
        showToast(rpcError.message || 'Não foi possível enviar sua solicitação.', 'error');
        return;
      }

      showToast('Solicitação enviada! Sua documentação está em análise.', 'success');
      setDocFile(null);
      await refreshProfile();
    } finally {
      setSubmittingProf(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/boas-vindas', { replace: true });
  };

  const profStatus = profile?.professional_status || 'nao_solicitado';
  const showProfForm =
    profStatus === 'nao_solicitado' || profStatus === null || profStatus === 'recusado';

  return (
    <AppShell title="Perfil" showBack>
      <div className="px-4 pt-4 pb-10 space-y-5">
        <section className="rounded-[20px] bg-[#F6EFE3] p-5 space-y-3 shadow-[0_6px_20px_rgba(22,58,43,0.06)]">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-full bg-[#163A2B] text-[#C9A35A] flex items-center justify-center shrink-0">
              <User className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-semibold text-[#163A2B] truncate">
                {profile?.full_name || user?.email || 'Minha conta'}
              </h2>
              <p className="text-xs text-[#24533F] font-medium">
                {getRoleLabel(profile?.role, profile?.professional_status)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 pt-2 border-t border-[#163A2B]/10 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-[#163A2B]/60">E-mail</span>
              <span className="font-medium text-[#163A2B] truncate">
                {profile?.email || user?.email}
              </span>
            </div>
            {profile?.phone && (
              <div className="flex justify-between gap-2">
                <span className="text-[#163A2B]/60">Telefone</span>
                <span className="font-medium text-[#163A2B]">{profile.phone}</span>
              </div>
            )}
            {(profile?.city || profile?.country) && (
              <div className="flex justify-between gap-2">
                <span className="text-[#163A2B]/60">Localização</span>
                <span className="font-medium text-[#163A2B]">
                  {[profile?.city, profile?.country].filter(Boolean).join(', ')}
                </span>
              </div>
            )}
          </div>

          {profile?.referral_code && (
            <div className="rounded-[14px] bg-[#FBF8F2] p-3 flex items-center justify-between gap-2 border border-[#C9A35A]/30">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[#163A2B]/60 font-medium">
                  Seu código de indicação
                </p>
                <p className="text-sm font-mono font-bold text-[#163A2B] tracking-wider">
                  {profile.referral_code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopyCode(profile.referral_code || '')}
                className="inline-flex items-center gap-1.5 px-3 h-8 rounded-[10px] bg-[#163A2B] text-[#FBF8F2] text-xs font-medium"
              >
                <Copy className="w-3.5 h-3.5" />
                Copiar
              </button>
            </div>
          )}
        </section>

        <section className="rounded-[20px] bg-[#F6EFE3] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#24533F]" strokeWidth={1.75} />
            <h3 className="font-display text-xl font-semibold text-[#163A2B]">
              Sou profissional de saúde
            </h3>
          </div>

          {profStatus === 'aprovado' && (
            <div className="rounded-[14px] bg-emerald-50 border border-emerald-200 p-3.5 flex items-start gap-2.5 text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <p className="font-semibold">Cadastro profissional aprovado</p>
                <p className="mt-0.5 opacity-85">
                  Você já visualiza valores diferenciados na loja e tem acesso à área Rewards no menu Mais.
                </p>
              </div>
            </div>
          )}

          {profStatus === 'pendente' && (
            <div className="rounded-[14px] bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-amber-900">
              <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <p className="font-semibold">Documentação em análise</p>
                <p className="mt-0.5 opacity-85">
                  Nossa equipe está validando seu registro profissional. Você receberá uma notificação assim que for aprovado.
                </p>
              </div>
            </div>
          )}

          {profStatus === 'recusado' && (
            <div className="rounded-[14px] bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-rose-900">
              <XCircle className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <p className="font-semibold">Solicitação não aprovada</p>
                <p className="mt-0.5 opacity-85">
                  Verifique os dados do conselho e envie um documento legível para nova análise abaixo.
                </p>
              </div>
            </div>
          )}

          {showProfForm && (
            <form onSubmit={handleProfessionalSubmit} className="space-y-3 pt-1">
              <p className="text-xs text-[#163A2B]/75 leading-relaxed">
                Médicos, nutricionistas e profissionais habilitados podem solicitar condições diferenciadas enviando seu registro ativo.
              </p>

              <div>
                <label className="block text-[11px] font-medium text-[#163A2B]/80 mb-1">
                  Profissão
                </label>
                <input
                  type="text"
                  required
                  value={profession}
                  onChange={(e) => setProfession(e.target.value)}
                  placeholder="Ex.: Nutricionista, Médico"
                  className="w-full h-10 px-3 rounded-[12px] bg-[#FBF8F2] border border-[#163A2B]/12 text-xs text-[#163A2B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#163A2B]/80 mb-1">
                    Conselho
                  </label>
                  <input
                    type="text"
                    required
                    value={council}
                    onChange={(e) => setCouncil(e.target.value.toUpperCase())}
                    placeholder="Ex.: CRN, CRM"
                    className="w-full h-10 px-3 rounded-[12px] bg-[#FBF8F2] border border-[#163A2B]/12 text-xs uppercase text-[#163A2B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#163A2B]/80 mb-1">
                    Nº do registro
                  </label>
                  <input
                    type="text"
                    required
                    value={registration}
                    onChange={(e) => setRegistration(e.target.value)}
                    placeholder="Ex.: 12345/SP"
                    className="w-full h-10 px-3 rounded-[12px] bg-[#FBF8F2] border border-[#163A2B]/12 text-xs text-[#163A2B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#163A2B]/80 mb-1">
                  Documento comprobatório (PDF ou imagem)
                </label>
                <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-[12px] bg-[#FBF8F2] border border-dashed border-[#163A2B]/25 cursor-pointer hover:border-[#24533F]">
                  <FileUp className="w-4 h-4 text-[#24533F] shrink-0" />
                  <span className="text-xs text-[#163A2B]/75 truncate">
                    {docFile ? docFile.name : 'Selecionar carteira do conselho ou diploma'}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp"
                    onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
                <p className="text-[10px] text-[#163A2B]/55 mt-1 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" />
                  Armazenamento privado exclusivo para validação cadastral.
                </p>
              </div>

              <button
                type="submit"
                disabled={submittingProf}
                className="w-full h-11 rounded-[14px] bg-[#163A2B] text-[#FBF8F2] text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[#24533F] disabled:opacity-60"
              >
                {submittingProf && <Loader2 className="w-4 h-4 animate-spin" />}
                {submittingProf ? 'Enviando documento...' : 'Enviar para aprovação'}
              </button>
            </form>
          )}
        </section>

        <section className="rounded-[20px] bg-[#F6EFE3] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-semibold text-[#163A2B] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#24533F]" />
              Endereços salvos
            </h3>
            <button
              type="button"
              onClick={() => setShowNewAddress((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#24533F]"
            >
              <Plus className="w-3.5 h-3.5" />
              {showNewAddress ? 'Fechar' : 'Adicionar'}
            </button>
          </div>

          {showNewAddress && (
            <form onSubmit={handleAddAddress} className="rounded-[16px] bg-[#FBF8F2] p-3.5 space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Rótulo (Casa)"
                  className="h-9 px-3 rounded-[10px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={addrCep}
                  onChange={(e) => handleCepLookup(e.target.value)}
                  placeholder="CEP 00000-000"
                  className="h-9 px-3 rounded-[10px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs"
                />
              </div>
              <input
                type="text"
                required
                value={addrStreet}
                onChange={(e) => setAddrStreet(e.target.value)}
                placeholder="Rua / Avenida"
                className="w-full h-9 px-3 rounded-[10px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs"
              />
              <div className="grid grid-cols-3 gap-2.5">
                <input
                  type="text"
                  required
                  value={addrNumber}
                  onChange={(e) => setAddrNumber(e.target.value)}
                  placeholder="Número"
                  className="h-9 px-3 rounded-[10px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs"
                />
                <input
                  type="text"
                  value={addrComplement}
                  onChange={(e) => setAddrComplement(e.target.value)}
                  placeholder="Complemento"
                  className="col-span-2 h-9 px-3 rounded-[10px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs"
                />
              </div>
              <input
                type="text"
                required
                value={addrDistrict}
                onChange={(e) => setAddrDistrict(e.target.value)}
                placeholder="Bairro"
                className="w-full h-9 px-3 rounded-[10px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs"
              />
              <div className="grid grid-cols-3 gap-2.5">
                <input
                  type="text"
                  required
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="Cidade"
                  className="col-span-2 h-9 px-3 rounded-[10px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs"
                />
                <input
                  type="text"
                  required
                  maxLength={2}
                  value={addrState}
                  onChange={(e) => setAddrState(e.target.value.toUpperCase())}
                  placeholder="UF"
                  className="h-9 px-3 rounded-[10px] bg-[#F6EFE3]/70 border border-[#163A2B]/12 text-xs uppercase"
                />
              </div>
              <button
                type="submit"
                disabled={savingAddress}
                className="w-full h-10 rounded-[12px] bg-[#163A2B] text-[#FBF8F2] text-xs font-semibold flex items-center justify-center gap-2"
              >
                {savingAddress && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Salvar endereço
              </button>
            </form>
          )}

          {loadingAddresses ? (
            <p className="text-xs text-[#163A2B]/60">Carregando endereços...</p>
          ) : addresses.length === 0 ? (
            <p className="text-xs text-[#163A2B]/65">
              Nenhum endereço cadastrado ainda. Você também pode cadastrar no checkout.
            </p>
          ) : (
            <div className="space-y-2">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="rounded-[14px] bg-[#FBF8F2] p-3 flex items-start justify-between gap-2"
                >
                  <div className="text-xs leading-relaxed">
                    <p className="font-semibold text-[#163A2B]">
                      {addr.label}{' '}
                      {addr.is_default && (
                        <span className="text-[10px] text-[#24533F] font-normal">(Padrão)</span>
                      )}
                    </p>
                    <p className="text-[#163A2B]/75">
                      {addr.street}, {addr.number}
                      {addr.complement ? ` — ${addr.complement}` : ''}
                    </p>
                    <p className="text-[#163A2B]/60">
                      {addr.district} · {addr.city}/{addr.state} · {addr.cep}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr.id)}
                    aria-label={`Remover ${addr.label}`}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#163A2B]/45 hover:text-rose-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-[20px] bg-[#F6EFE3] p-5 space-y-3">
          <h3 className="font-display text-xl font-semibold text-[#163A2B] flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#24533F]" />
            Preferências de notificação
          </h3>

          <div className="space-y-2.5 text-xs">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-[#163A2B]/85">Atualizações de pedidos e rastreio</span>
              <input
                type="checkbox"
                checked={notifPrefs.orders}
                onChange={() => handleTogglePref('orders')}
                className="w-4 h-4 accent-[#163A2B]"
              />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-[#163A2B]/85">Novos conteúdos e artigos</span>
              <input
                type="checkbox"
                checked={notifPrefs.contents}
                onChange={() => handleTogglePref('contents')}
                className="w-4 h-4 accent-[#163A2B]"
              />
            </label>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-[#163A2B]/85">Lembretes da jornada de cuidado</span>
              <input
                type="checkbox"
                checked={notifPrefs.care}
                onChange={() => handleTogglePref('care')}
                className="w-4 h-4 accent-[#163A2B]"
              />
            </label>
          </div>
        </section>

        <button
          type="button"
          onClick={handleSignOut}
          className="w-full h-12 rounded-[18px] border border-rose-300 bg-rose-50/70 text-rose-800 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-rose-100 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sair da conta
        </button>
      </div>
    </AppShell>
  );
};
