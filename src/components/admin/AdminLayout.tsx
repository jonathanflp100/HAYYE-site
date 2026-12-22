import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Bot,
  ClipboardList,
  Coins,
  FileSearch,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareHeart,
  Package,
  Settings,
  ShoppingBag,
  Stethoscope,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { Button } from '../ui/button';

export interface AdminNavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/usuarios', label: 'Usuários', icon: Users },
  { to: '/profissionais', label: 'Aprovação de profissionais', icon: UserCheck },
  { to: '/produtos', label: 'Produtos', icon: Package },
  { to: '/pedidos', label: 'Pedidos', icon: ShoppingBag },
  { to: '/comissoes', label: 'Comissões', icon: Coins },
  { to: '/rewards', label: 'Rewards', icon: Award },
  { to: '/conteudos', label: 'Conteúdos', icon: BookOpen },
  { to: '/historias', label: 'Histórias', icon: MessageSquareHeart },
  { to: '/meu-cuidado', label: 'Meu cuidado', icon: HeartPulse },
  { to: '/hayye-care', label: 'HAYYE Care', icon: Stethoscope },
  { to: '/assistente', label: 'Assistente IA', icon: Bot },
  { to: '/configuracoes', label: 'Configurações', icon: Settings },
  { to: '/auditoria', label: 'Auditoria', icon: FileSearch },
  { to: '/leads', label: 'Leads do site', icon: ClipboardList },
];

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile, user, signOut } = useAdminAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeItem =
    ADMIN_NAV_ITEMS.find((item) => location.pathname.startsWith(item.to)) ||
    ADMIN_NAV_ITEMS[0];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#163A2B] text-[#FBF8F2]">
      <div className="px-5 py-5 border-b border-[#FBF8F2]/10 flex items-center justify-between">
        <div>
          <span className="font-display text-2xl font-bold tracking-wider text-[#C9A35A]">
            HAYYE
          </span>
          <span className="block text-[11px] text-[#FBF8F2]/65 tracking-wide">
            Administração
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-[#FBF8F2]/75 hover:bg-[#24533F]"
          aria-label="Fechar menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#24533F] text-[#C9A35A] font-semibold'
                    : 'text-[#FBF8F2]/80 hover:bg-[#24533F]/60 hover:text-[#FBF8F2]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#FBF8F2]/10 text-xs text-[#FBF8F2]/75 space-y-2">
        <div className="truncate font-medium text-[#FBF8F2]">
          {profile?.full_name || user?.email || 'Administrador'}
        </div>
        <button
          type="button"
          onClick={() => void signOut()}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs text-[#FBF8F2]/80 hover:bg-[#24533F] hover:text-white transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sair do painel
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FBF8F2] text-[#163A2B] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#163A2B]/55"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[270px] max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#FBF8F2]/95 backdrop-blur-xs border-b border-[#163A2B]/10 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#163A2B]/15 bg-white text-[#163A2B]"
              aria-label="Abrir menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#163A2B]/60">
                <span>HAYYE Admin</span>
                <span aria-hidden="true">/</span>
                <span className="text-[#163A2B] font-medium truncate">
                  {activeItem.label}
                </span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#163A2B] truncate">
                {activeItem.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-[#163A2B]/70 truncate max-w-[200px]">
              {profile?.email || user?.email}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void signOut()}
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
