import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Button } from '@/core/ui/library/button';
import { Eye, FileWarning, Globe, Layout, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/core/ui/library/badge';

interface ThemeContextCardProps {
  id: string; // e.g., 'global', 'home', '404'
  title: string;
  description: string;
  assignments: {
    header?: { id: string; name: string };
    body?: { id: string; name: string };
    footer?: { id: string; name: string };
  };
  onAssign: (type: 'header' | 'body' | 'footer') => void;
  onClear: (type: 'header' | 'body' | 'footer') => void;
  isDeletable?: boolean;
  onDelete?: () => void;
}

export const ThemeContextCard: React.FC<ThemeContextCardProps> = ({
  id,
  title,
  description,
  assignments,
  onAssign,
  onClear,
  isDeletable = false,
  onDelete
}) => {
  
  const getIcon = () => {
      switch(id) {
          case 'global': return <Globe className="w-5 h-5 text-blue-500" />;
          case 'home': return <Layout className="w-5 h-5 text-purple-500" />;
          case '404': return <FileWarning className="w-5 h-5 text-red-500" />;
          default: return <Layout className="w-5 h-5 text-gray-500" />;
      }
  };

  const renderSlot = (type: 'header' | 'body' | 'footer', label: string) => {
      const assignment = assignments[type];
      
      return (
          <div className="flex flex-col gap-2 p-3 bg-gray-50 rounded-md border border-gray-100 hover:border-gray-300 transition-colors group relative">
              <span className="text-[10px] font-bold uppercase text-gray-400 tracking-wider">{label}</span>
              
              {assignment ? (
                  <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${type === 'body' ? 'bg-green-500' : 'bg-blue-500'}`}></div>
                          <span className="text-sm font-medium text-gray-700 truncate max-w-[120px]" title={assignment.name}>
                              {assignment.name}
                          </span>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => onClear(type)}>
                              <Trash2 className="w-3 h-3 text-red-400 hover:text-red-500" />
                          </Button>
                      </div>
                  </div>
              ) : (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full border-dashed text-gray-400 hover:text-blue-500 hover:border-blue-500 text-xs h-8"
                    onClick={() => onAssign(type)}
                  >
                      <Plus className="w-3 h-3 mr-1" /> Add {label}
                  </Button>
              )}
          </div>
      );
  };

  return (
    <Card className="w-full hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-100 rounded-lg">
                    {getIcon()}
                </div>
                <div>
                    <CardTitle className="text-base">{title}</CardTitle>
                    <CardDescription className="text-xs">{description}</CardDescription>
                </div>
            </div>
            {isDeletable && (
                <Button variant="ghost" size="icon" onClick={onDelete} className="text-gray-400 hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                </Button>
            )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
         {renderSlot('header', 'Global Header')}
         {renderSlot('body', 'Global Body')}
         {renderSlot('footer', 'Global Footer')}
      </CardContent>
    </Card>
  );
};
