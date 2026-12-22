import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  HeartHandshake,
  Home,
  LayoutGrid,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { useCart } from '../hooks/useCart';
import { useNotifications } from '../hooks/useNotifications';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { HayyeLogo } from './BotanicalDecors';
import { OfflineBanner } from './OfflineView';
import { NotificationsSheet } from './NotificationsSheet';

interface AppShellProps {
  title?: string;
  showBack?: boolean;
  hideBottomNav?: boolean;
  hideHeader?: boolean;
  children: React.ReactNode;
}

const MAIS_ROUTES = [
  '/mais',
  '/rewards',
  '/conteudos',
  '/assistente',
  '/hayye-care',
  '/historias',
  '/perfil',
  '/pedidos',
  '/ajuda',
];

export const AppShell: React.FC<AppShellProps> = ({
  title,
  showBack = false,
  hideBottomNav = false,
  hideHeader = false,
  children,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const isOnline = useOnlineStatus();
  const { totalCount } = useCart();
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } = useNotifications();
  const [notifOpen, setNotifOpen] = useState(false);

  const isMaisActive = MAIS_ROUTES.some((route) => location.pathname.startsWith(route));

  return (
    <div className="min-h-dvh w-full bg-[#EFE7D8] flex justify-center">
      <div className="w-full max-w-[480px] min-h-dvh bg-[#FBF8F2] text-[#163A2B] flex flex-col relative md:shadow-[0_24px_64px_rgba(22,58,43,0.12)] md:border-x md:border-[#163A2B]/8">
        {!isOnline && <OfflineBanner />}

        {!hideHeader && (
          <header className="sticky top-0 z-30 h-14 px-4 bg-[#FBF8F2]/92 backdrop-blur-md border-b border-[#163A2B]/8 flex items-center justify-between gap-3 pt-safe">
            <div className="flex items-center gap-2 min-w-0">
              {showBack ? (
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  aria-label="Voltar"
                  className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-[#163A2B] hover:bg-[#F6EFE3] transition-colors shrink-0"
                >
                  <ArrowLeft className="w-5 h-5" strokeWidth={1.75} />
                </button>
              ) : null}
              {title ? (
                <h1 className="font-display text-xl font-semibold text-[#163A2B] truncate">
                  {title}
                </h1>
              ) : (
                <Link to="/inicio" aria-label="Ir para Início" className="shrink-0">
                  <HayyeLogo size="sm" />
                </Link>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setNotifOpen(true)}
                aria-label={`Notificações${unreadCount > 0 ? ` (${unreadCount} não lidas)` : ''}`}
                className="relative w-10 h-10 rounded-full flex items-center justify-center text-[#163A2B] hover:bg-[#F6EFE3] transition-colors"
              >
                <Bell className="w-5 h-5" strokeWidth={1.65} />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#C9A35A] text-[#163A2B] text-[10px] font-bold flex items-center justify-center tabular-nums leading-none">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              <Link
                to="/carrinho"
                aria-label={`Carrinho (${totalCount} itens)`}
                className="relative w-10 h-10 rounded-full flex items-center justify-center text-[#163A2B] hover:bg-[#F6EFE3] transition-colors"
              >
                <ShoppingBag className="w-5 h-5" strokeWidth={1.65} />
                {totalCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#163A2B] text-[#FBF8F2] text-[10px] font-semibold flex items-center justify-center tabular-nums leading-none">
                    {totalCount > 99 ? '99+' : totalCount}
                  </span>
                )}
              </Link>
            </div>
          </header>
        )}

        <main className={`flex-1 ${hideBottomNav ? '' : 'pb-24'}`}>{children}</main>

        {!hideBottomNav && (
          <nav
            aria-label="Navegação principal"
            className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40 bg-[#FBF8F2]/95 backdrop-blur-md border-t border-[#163A2B]/10 pb-safe"
          >
            <div className="grid grid-cols-5 h-16 items-center px-1">
              <NavLink
                to="/inicio"
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl transition-colors ${
                    isActive
                      ? 'text-[#163A2B] font-semibold'
                      : 'text-[#163A2B]/55 hover:text-[#163A2B]/80'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Home className="w-[21px] h-[21px]" strokeWidth={isActive ? 2.1 : 1.6} />
                    <span className="text-[10px] tracking-tight whitespace-nowrap">Início</span>
                  </>
                )}
              </NavLink>

              <NavLink
                to="/meu-cuidado"
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl transition-colors ${
                    isActive
                      ? 'text-[#163A2B] font-semibold'
                      : 'text-[#163A2B]/55 hover:text-[#163A2B]/80'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <HeartHandshake
                      className="w-[21px] h-[21px]"
                      strokeWidth={isActive ? 2.1 : 1.6}
                    />
                    <span className="text-[10px] tracking-tight whitespace-nowrap">Meu cuidado</span>
                  </>
                )}
              </NavLink>

              <NavLink
                to="/loja"
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl transition-colors ${
                    isActive
                      ? 'text-[#163A2B] font-semibold'
                      : 'text-[#163A2B]/55 hover:text-[#163A2B]/80'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <ShoppingBag
                      className="w-[21px] h-[21px]"
                      strokeWidth={isActive ? 2.1 : 1.6}
                    />
                    <span className="text-[10px] tracking-tight whitespace-nowrap">Loja</span>
                  </>
                )}
              </NavLink>

              <NavLink
                to="/indicacoes"
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl transition-colors ${
                    isActive
                      ? 'text-[#163A2B] font-semibold'
                      : 'text-[#163A2B]/55 hover:text-[#163A2B]/80'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Users className="w-[21px] h-[21px]" strokeWidth={isActive ? 2.1 : 1.6} />
                    <span className="text-[10px] tracking-tight whitespace-nowrap">Indicações</span>
                  </>
                )}
              </NavLink>

              <NavLink
                to="/mais"
                className={() =>
                  `flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-xl transition-colors ${
                    isMaisActive
                      ? 'text-[#163A2B] font-semibold'
                      : 'text-[#163A2B]/55 hover:text-[#163A2B]/80'
                  }`
                }
              >
                <LayoutGrid
                  className="w-[21px] h-[21px]"
                  strokeWidth={isMaisActive ? 2.1 : 1.6}
                />
                <span className="text-[10px] tracking-tight whitespace-nowrap">Mais</span>
              </NavLink>
            </div>
          </nav>
        )}

        <NotificationsSheet
          open={notifOpen}
          onClose={() => setNotifOpen(false)}
          notifications={notifications}
          loading={loading}
          onMarkAsRead={markAsRead}
          onMarkAllAsRead={markAllAsRead}
        />
      </div>
    </div>
  );
};
