import React from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { formatDateTimeBR } from '../lib/format';
import type { AppNotification } from '../types';

interface NotificationsSheetProps {
  open: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  loading: boolean;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
}

export const NotificationsSheet: React.FC<NotificationsSheetProps> = ({
  open,
  onClose,
  notifications,
  loading,
  onMarkAsRead,
  onMarkAllAsRead,
}) => {
  if (!open) return null;

  const hasUnread = notifications.some((n) => !n.read_at);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notifications-sheet-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[480px] max-h-[82dvh] rounded-t-[24px] bg-[#FBF8F2] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-[#163A2B]/20 rounded-full mx-auto mt-3" />

        <div className="px-5 py-3.5 border-b border-[#163A2B]/10 flex items-center justify-between gap-2">
          <h2
            id="notifications-sheet-title"
            className="font-display text-2xl font-semibold text-[#163A2B]"
          >
            Notificações
          </h2>
          <div className="flex items-center gap-2">
            {hasUnread && (
              <button
                type="button"
                onClick={onMarkAllAsRead}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#24533F] hover:text-[#163A2B] px-2.5 py-1.5 rounded-lg hover:bg-[#F6EFE3] transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Marcar lidas
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar notificações"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#163A2B]/70 hover:bg-[#F6EFE3]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 rounded-[18px] bg-[#F6EFE3] animate-pulse" />
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-12 text-center px-4">
              <div className="w-12 h-12 rounded-full bg-[#F6EFE3] flex items-center justify-center mx-auto mb-3">
                <Bell className="w-5 h-5 text-[#163A2B]/50" strokeWidth={1.6} />
              </div>
              <p className="text-sm font-medium text-[#163A2B]">Nenhuma notificação por enquanto</p>
              <p className="text-xs text-[#163A2B]/65 mt-1">
                Avisos de pedidos e atualizações do seu cuidado aparecerão aqui.
              </p>
            </div>
          ) : (
            notifications.map((item) => {
              const isUnread = !item.read_at;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onMarkAsRead(item.id)}
                  className={`w-full text-left p-4 rounded-[20px] border transition-colors ${
                    isUnread
                      ? 'bg-[#F6EFE3] border-[#C9A35A]/45'
                      : 'bg-[#FBF8F2] border-[#163A2B]/8 opacity-80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-[#163A2B]">{item.title}</p>
                    {isUnread && (
                      <span className="text-[10px] font-semibold text-[#B98E45] shrink-0">
                        Nova
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#163A2B]/75 mt-1 leading-relaxed">{item.body}</p>
                  <p className="text-[11px] text-[#163A2B]/50 mt-2">
                    {formatDateTimeBR(item.created_at)}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
