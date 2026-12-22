import React, { useState } from 'react';
import { Loader2, Lock, LogOut, ShieldAlert } from 'lucide-react';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';

export const AdminLoginPage: React.FC = () => {
  const { user, accessDenied, signIn, signOut } = useAdminAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await signIn(email, password);
      if (res.error) {
        setErrorMsg(res.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (user && accessDenied) {
    return (
      <div className="min-h-screen bg-[#163A2B] flex items-center justify-center p-6">
        <Card className="w-full max-w-md border-[#C9A35A]/30">
          <CardHeader className="text-center space-y-2 pb-2">
            <div className="w-12 h-12 rounded-full bg-red-50 text-red-700 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <CardTitle className="text-2xl">Acesso restrito</CardTitle>
            <CardDescription className="text-sm text-[#163A2B]/75">
              A conta <strong>{user.email}</strong> não possui permissão de administrador (
              <code>is_admin = false</code>).
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4">
            <Button
              type="button"
              onClick={() => void signOut()}
              className="w-full"
            >
              <LogOut className="w-4 h-4" />
              Sair
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#163A2B] flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-1">
          <p className="font-display text-4xl font-bold tracking-wider text-[#C9A35A]">
            HAYYE
          </p>
          <p className="text-xs text-[#FBF8F2]/75 tracking-wide">
            Painel Administrativo · Saúde Integrativa
          </p>
        </div>

        <Card className="border-[#C9A35A]/25 shadow-xl">
          <CardHeader>
            <CardTitle className="text-2xl flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#C9A35A]" />
              Entrar no painel
            </CardTitle>
            <CardDescription>
              Use suas credenciais de administrador autorizadas no Supabase.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {errorMsg}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="admin-email">E-mail</Label>
                <Input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@hayye.com.br"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="admin-password">Senha</Label>
                <Input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              <Button
                type="submit"
                variant="gold"
                className="w-full h-10"
                disabled={submitting}
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? 'Verificando acesso...' : 'Entrar'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
