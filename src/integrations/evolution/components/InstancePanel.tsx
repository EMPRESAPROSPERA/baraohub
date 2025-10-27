import React from 'react';
import { InstanceInfo } from '../types';

export function InstancePanel({ info }: { info?: InstanceInfo }) {
  if (!info) return null;

  return (
    <div className="bg-background dark:bg-background border border-border/60 dark:border-border/40 rounded-lg p-4 shadow-sm">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-medium text-foreground dark:text-foreground">Instância:</span>
          <span className="text-foreground dark:text-foreground">{info.instance}</span>
        </div>
        
        <div className="flex items-center justify-between">
          <span className="font-medium text-foreground dark:text-foreground">Status:</span>
          <span 
            className={`px-2 py-1 rounded-full text-xs font-medium ${
              info.status === 'online' 
                ? 'bg-green-100 text-green-800' 
                : info.status === 'offline'
                ? 'bg-red-100 text-red-800'
                : 'bg-yellow-100 text-yellow-800'
            }`}
          >
            {info.status}
          </span>
        </div>
        
        {info.phone?.number && (
          <div className="flex items-center justify-between">
            <span className="font-medium text-foreground dark:text-foreground">Número:</span>
            <span className="text-foreground dark:text-foreground">{info.phone.number}</span>
          </div>
        )}
        
        {info.phone?.battery !== undefined && (
          <div className="flex items-center justify-between">
            <span className="font-medium text-foreground dark:text-foreground">Bateria:</span>
            <span className="text-foreground dark:text-foreground">{info.phone.battery}%</span>
          </div>
        )}
        
        {info.webhook?.url && (
          <div className="flex items-center justify-between">
            <span className="font-medium text-foreground dark:text-foreground">Webhook:</span>
            <span className="text-foreground dark:text-foreground text-sm truncate" title={info.webhook.url}>
              {info.webhook.url}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
