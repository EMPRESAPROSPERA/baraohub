
import { useState } from 'react';
import { Button } from "@/core/ui/library/button";
import { Textarea } from "@/core/ui/library/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/library/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/core/ui/library/avatar";
import { Badge } from "@/core/ui/library/badge";
import { Send, Trash2 } from 'lucide-react';
import { useCreateComment, useCreativeComments, useDeleteComment } from '@/modules/comercial/marketing/nicho/madereira/hooks/useCreativeComments';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useAuth } from '@/core/systems/auth/hooks/useAuth';

interface CreativeCommentsProps {
  creativeId: string;
}

export const CreativeComments = ({ creativeId }: CreativeCommentsProps) => {
  const [newComment, setNewComment] = useState('');
  const { user } = useAuth();
  const { data: comments = [], isLoading } = useCreativeComments(creativeId);
  const createComment = useCreateComment();
  const deleteComment = useDeleteComment();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    await createComment.mutateAsync({
      creativeId,
      comment: newComment.trim()
    });

    setNewComment('');
  };

  const handleDelete = async (commentId: string) => {
    if (confirm('Tem certeza que deseja excluir este comentário?')) {
      await deleteComment.mutateAsync(commentId);
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center p-8">Carregando comentários...</div>;
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Comentários</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Adicione um comentário..."
              className="min-h-[100px]"
            />
            <Button 
              type="submit" 
              disabled={!newComment.trim() || createComment.isPending}
              className="gap-2"
            >
              <Send className="h-4 w-4" />
              {createComment.isPending ? 'Enviando...' : 'Enviar Comentário'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {comments.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <p className="text-muted-foreground text-center">
                Nenhum comentário ainda. Seja o primeiro a comentar!
              </p>
            </CardContent>
          </Card>
        ) : (
          comments.map((comment: unknown) => (
            <Card key={comment.id} className="relative">
              <CardContent className="pt-4">
                <div className="flex items-start gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={comment.profiles?.avatar_url} />
                    <AvatarFallback>
                      {comment.profiles?.first_name?.[0]}{comment.profiles?.last_name?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-sm">
                        {comment.profiles?.first_name} {comment.profiles?.last_name}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {formatDistanceToNow(new Date(comment.created_at), { 
                          addSuffix: true, 
                          locale: ptBR 
                        })}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                      {comment.comment}
                    </p>
                  </div>
                  {user?.id === comment.user_id && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(comment.id)}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};
