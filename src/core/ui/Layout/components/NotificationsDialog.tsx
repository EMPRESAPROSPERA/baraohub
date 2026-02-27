/**
 * Notifications Dialog
 * 
 * Dialog de notificações do sistema
 */

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/core/ui/library/dialog";
import { Button } from "@/core/ui/library/button";
import { Badge } from "@/core/ui/library/badge";
import { Bell, Store } from 'lucide-react';

interface NotificationsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unreadCount: number;
  onMarkAllAsRead: () => void;
  onNotificationClick: () => void;
}

export function NotificationsDialog({
  open,
  onOpenChange,
  unreadCount,
  onMarkAllAsRead,
  onNotificationClick
}: NotificationsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-primary" />
                Notificações
                {unreadCount > 0 && (
                  <Badge className="bg-red-500 text-white">
                    {unreadCount}
                  </Badge>
                )}
              </DialogTitle>
              <DialogDescription>
                {unreadCount > 0 
                  ? `Você tem ${unreadCount} notificação${unreadCount > 1 ? 'ões' : ''} não lida${unreadCount > 1 ? 's' : ''}`
                  : 'Você não tem notificações não lidas'
                }
              </DialogDescription>
            </div>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onMarkAllAsRead}
                className="text-xs hover:bg-primary/10 hover:text-primary"
              >
                Marcar todas como lidas
              </Button>
            )}
          </div>
        </DialogHeader>
        <div className="space-y-3 py-4 max-h-[400px] overflow-y-auto">
          {unreadCount > 0 ? (
            <>
              {/* Notificação 1 - Nova Venda */}
              <div 
                className="p-4 border-l-4 border-l-green-500 bg-gradient-to-r from-green-50/50 to-transparent dark:from-green-950/20 dark:to-transparent border border-border/50 rounded-lg hover:shadow-md transition-all cursor-pointer group"
                onClick={onNotificationClick}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                    <Store className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground">Nova venda registrada</p>
                      <Badge className="bg-green-500 dark:bg-green-600 text-white border-0 flex-shrink-0">Nova</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1.5">
                      Pedido #1234 - <span className="font-semibold text-green-600 dark:text-green-400">R$ 5.400,00</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground/70 mt-2">🕐 Há 5 minutos</p>
                  </div>
                </div>
              </div>

              {/* Notificação 2 - Estoque Baixo */}
              <div 
                className="p-4 border-l-4 border-l-yellow-500 bg-gradient-to-r from-yellow-50/50 to-transparent dark:from-yellow-950/20 dark:to-transparent border border-border/50 rounded-lg hover:shadow-md transition-all cursor-pointer group"
                onClick={onNotificationClick}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                    <Bell className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground">Produto em estoque baixo</p>
                      <Badge className="bg-yellow-500 dark:bg-yellow-600 text-white border-0 flex-shrink-0">Alerta</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1.5">
                      Mesa Colonial - <span className="font-semibold text-yellow-600 dark:text-yellow-400">Apenas 2 unidades</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground/70 mt-2">🕐 Há 1 hora</p>
                  </div>
                </div>
              </div>

              {/* Notificação 3 - Reunião */}
              <div 
                className="p-4 border-l-4 border-l-blue-500 bg-gradient-to-r from-blue-50/50 to-transparent dark:from-blue-950/20 dark:to-transparent border border-border/50 rounded-lg hover:shadow-md transition-all cursor-pointer group"
                onClick={onNotificationClick}
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                    <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground">Reunião agendada</p>
                      <Badge className="bg-blue-500 dark:bg-blue-600 text-white border-0 flex-shrink-0">Nova</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1.5">
                      Planejamento semanal - <span className="font-semibold text-blue-600 dark:text-blue-400">Amanhã às 14h</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground/70 mt-2">🕐 Há 2 horas</p>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8">
              <Bell className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
              <p className="text-sm text-muted-foreground">
                Nenhuma notificação nova
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Você está em dia! 🎉
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}




















