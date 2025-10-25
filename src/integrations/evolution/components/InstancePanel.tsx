import React from 'react';
import { InstanceInfo } from '../types';

export function InstancePanel({ info }: { info?: InstanceInfo }) {
  if (!info) return null;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-medium text-gray-700">Instância:</span>
          <span className="text-gray-900">{info.instance}</span>
        </div>
        
        <div className="flex items-center justify-between">
          <span className="font-medium text-gray-700">Status:</span>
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
            <span className="font-medium text-gray-700">Número:</span>
            <span className="text-gray-900">{info.phone.number}</span>
          </div>
        )}
        
        {info.phone?.battery !== undefined && (
          <div className="flex items-center justify-between">
            <span className="font-medium text-gray-700">Bateria:</span>
            <span className="text-gray-900">{info.phone.battery}%</span>
          </div>
        )}
        
        {info.webhook?.url && (
          <div className="flex items-center justify-between">
            <span className="font-medium text-gray-700">Webhook:</span>
            <span className="text-gray-900 text-sm truncate" title={info.webhook.url}>
              {info.webhook.url}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
