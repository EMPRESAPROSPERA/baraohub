/**
 * ChannelBreakdown - Componente para exibir breakdown de mensagens por canal
 * Adaptado para o design system do Baron Hub
 */

import React from 'react';
import { Badge } from '@/core/ui/library/badge';
import { Globe, Mail, MessageSquare, Phone } from 'lucide-react';

interface Channel {
  name: string;
  count: number;
  percentage: number;
}

interface ChannelBreakdownProps {
  channels: Channel[];
}

export function ChannelBreakdown({ channels }: ChannelBreakdownProps) {
  const getChannelIcon = (channelName: string) => {
    if (!channelName) return <MessageSquare className="w-3 h-3" />;
    const name = channelName.toLowerCase();
    
    if (name.includes('whatsapp')) {
      return <MessageSquare className="w-3 h-3" />;
    } else if (name.includes('chat') || name.includes('site')) {
      return <Globe className="w-3 h-3" />;
    } else if (name.includes('telefone') || name.includes('phone')) {
      return <Phone className="w-3 h-3" />;
    } else if (name.includes('email') || name.includes('mail')) {
      return <Mail className="w-3 h-3" />;
    }
    
    return <MessageSquare className="w-3 h-3" />;
  };

  const getChannelColor = (channelName: string) => {
    if (!channelName) return 'bg-slate-500/20 text-slate-300 border-slate-500/30';
    const name = channelName.toLowerCase();
    
    if (name.includes('whatsapp')) {
      return 'bg-green-500/20 text-green-300 border-green-500/30';
    } else if (name.includes('chat') || name.includes('site')) {
      return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
    } else if (name.includes('telefone') || name.includes('phone')) {
      return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
    } else if (name.includes('email') || name.includes('mail')) {
      return 'bg-orange-500/20 text-orange-300 border-orange-500/30';
    }
    
    return 'bg-slate-500/20 text-slate-300 border-slate-500/30';
  };

  if (!channels || channels.length === 0) {
    return (
      <div className="text-slate-400 text-xs text-center py-2">
        Nenhum canal ativo
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {channels.filter(ch => ch && ch.name).map((channel, index) => (
        <div key={index} className="flex items-center justify-between">
          <div className="flex items-center gap-2 flex-1">
            <div className="text-slate-400">
              {getChannelIcon(channel.name)}
            </div>
            <span className="text-xs text-slate-300 font-medium truncate">
              {channel.name}
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 min-w-[2rem] text-right">
              {channel.count.toLocaleString('pt-BR')}
            </span>
            <Badge 
              variant="outline" 
              className={`h-5 px-2 text-xs font-medium ${getChannelColor(channel.name)}`}
            >
              {channel.percentage.toFixed(1)}%
            </Badge>
          </div>
        </div>
      ))}
      
      {/* Barra de progresso visual */}
      <div className="mt-3">
        <div className="flex h-2 rounded-full overflow-hidden bg-slate-700">
          {channels.filter(ch => ch && ch.name).map((channel, index) => (
            <div
              key={index}
              className={`h-full transition-all duration-300 ${
                channel.name?.toLowerCase().includes('whatsapp')
                  ? 'bg-green-500'
                  : channel.name?.toLowerCase().includes('chat')
                  ? 'bg-blue-500'
                  : channel.name?.toLowerCase().includes('telefone')
                  ? 'bg-purple-500'
                  : 'bg-slate-500'
              }`}
              style={{ width: `${channel.percentage || 0}%` }}
              title={`${channel.name}: ${(channel.percentage || 0).toFixed(1)}%`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

