
import React, { useState } from 'react';
import { Plus, X, Tag } from 'lucide-react';
import { Button } from '@/core/ui/library/button';
import { Input } from '@/core/ui/library/input';
import { Badge } from '@/core/ui/library/badge';
import { useTags, useCreateTag, useUpdateClientTags } from '../../hooks/useTags';

interface TagManagerProps {
  conversationId?: string;
  selectedTags?: string[];
  onTagsChange?: (tags: string[]) => void;
  showCreateNew?: boolean;
}

const tagColors = [
  '#3B82F6', '#EF4444', '#10B981', '#F59E0B', 
  '#8B5CF6', '#EF4444', '#06B6D4', '#84CC16'
];

export const TagManager = ({ 
  conversationId, 
  selectedTags = [], 
  onTagsChange,
  showCreateNew = true 
}: TagManagerProps) => {
  const [isCreatingTag, setIsCreatingTag] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState(tagColors[0]);

  const { data: availableTags } = useTags();
  const createTag = useCreateTag();
  const updateClientTags = useUpdateClientTags();

  const handleCreateTag = () => {
    if (!newTagName.trim()) return;

    createTag.mutate({
      name: newTagName.trim(),
      color: newTagColor,
    }, {
      onSuccess: () => {
        setNewTagName('');
        setIsCreatingTag(false);
      }
    });
  };

  const handleToggleTag = (tagName: string) => {
    const newTags = selectedTags.includes(tagName)
      ? selectedTags.filter(tag => tag !== tagName)
      : [...selectedTags, tagName];

    if (onTagsChange) {
      onTagsChange(newTags);
    }

    if (conversationId) {
      updateClientTags.mutate({
        conversationId,
        tags: newTags,
      });
    }
  };

  const getTagColor = (tagName: string) => {
    const tag = availableTags?.find(t => t.name === tagName);
    return tag?.color || tagColors[0];
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-2">
        <Tag className="h-4 w-4" />
        <span className="text-sm font-medium">Tags</span>
        {showCreateNew && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsCreatingTag(true)}
            className="h-6 px-2 text-xs"
          >
            <Plus className="h-3 w-3 mr-1" />
            Nova Tag
          </Button>
        )}
      </div>

      {/* Tags selecionadas */}
      {selectedTags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {selectedTags.map((tagName) => (
            <Badge
              key={tagName}
              variant="secondary"
              className="text-xs cursor-pointer hover:opacity-80"
              style={{ 
                backgroundColor: getTagColor(tagName) + '20',
                color: getTagColor(tagName),
                borderColor: getTagColor(tagName) + '40'
              }}
              onClick={() => handleToggleTag(tagName)}
            >
              {tagName}
              <X className="h-3 w-3 ml-1" />
            </Badge>
          ))}
        </div>
      )}

      {/* Tags disponíveis */}
      {availableTags && availableTags.length > 0 && (
        <div className="space-y-2">
          <span className="text-xs text-muted-foreground dark:text-muted-foreground/70">Tags disponíveis:</span>
          <div className="flex flex-wrap gap-1">
            {availableTags
              .filter(tag => !selectedTags.includes(tag.name))
              .map((tag) => (
                <Badge
                  key={tag.id}
                  variant="outline"
                  className="text-xs cursor-pointer hover:opacity-80"
                  style={{ 
                    borderColor: tag.color + '60',
                    color: tag.color
                  }}
                  onClick={() => handleToggleTag(tag.name)}
                >
                  <Plus className="h-3 w-3 mr-1" />
                  {tag.name}
                </Badge>
              ))}
          </div>
        </div>
      )}

      {/* Criar nova tag */}
      {isCreatingTag && (
        <div className="p-2 border rounded-lg bg-muted/30 dark:bg-muted/20 space-y-2">
          <Input
            value={newTagName}
            onChange={(e) => setNewTagName(e.target.value)}
            placeholder="Nome da tag"
            className="text-xs"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleCreateTag();
              } else if (e.key === 'Escape') {
                setIsCreatingTag(false);
                setNewTagName('');
              }
            }}
            autoFocus
          />
          
          <div className="flex gap-1">
            {tagColors.map((color) => (
              <button
                key={color}
                onClick={() => setNewTagColor(color)}
                className={`w-4 h-4 rounded-full border ${
                  newTagColor === color ? 'border-gray-900 scale-110' : 'border-gray-300'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>

          <div className="flex gap-1">
            <Button
              size="sm"
              onClick={handleCreateTag}
              disabled={!newTagName.trim() || createTag.isPending}
              className="text-xs h-6"
            >
              {createTag.isPending ? 'Criando...' : 'Criar'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setIsCreatingTag(false);
                setNewTagName('');
              }}
              className="text-xs h-6"
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
