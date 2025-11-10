import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface ConversationPermissions {
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canAssign: boolean;
  canSendMessage: boolean;
}

export const useConversationValidation = () => {
  const validateUserPermissions = useCallback(async (
    conversationId: string, 
    userId: string
  ): Promise<ConversationPermissions> => {
    try {
      // Get conversation data
      const { data: conversation, error: convError } = await supabase
        .from('mod_comercial_atendimento_chat_conversations')
        .select('user_id, assigned_to, status')
        .eq('id', conversationId)
        .single();

      if (convError || !conversation) {
        return {
          canView: false,
          canEdit: false,
          canDelete: false,
          canAssign: false,
          canSendMessage: false
        };
      }

      // Get user profile for role-based permissions
      const { data: profile, error: profileError } = await supabase
        .from('core_profiles')
        .select('role')
        .eq('id', userId)
        .single();

      if (profileError || !profile) {
        return {
          canView: false,
          canEdit: false,
          canDelete: false,
          canAssign: false,
          canSendMessage: false
        };
      }

      const isOwner = conversation.conv_owner_id === userId;
      const isAssigned = conversation.conv_assigned_to === userId;
      const isAdmin = profile.role === 'admin';
      const isSupervisor = profile.role === 'supervisor';
      const isUnassigned = conversation.conv_assigned_to === null;

      const canView = isOwner || isAssigned || isAdmin || isSupervisor || 
                     (isUnassigned && ['open', 'pending'].includes(conversation.conv_status));
      
      const canEdit = isOwner || isAssigned || isAdmin || isSupervisor;
      const canDelete = isOwner || isAdmin;
      const canAssign = isAdmin || isSupervisor || (isUnassigned && canView);
      const canSendMessage = canEdit || (isUnassigned && canView);

      return {
        canView,
        canEdit,
        canDelete,
        canAssign,
        canSendMessage
      };
    } catch (error) {
      console.error('Error validating permissions:', error);
      return {
        canView: false,
        canEdit: false,
        canDelete: false,
        canAssign: false,
        canSendMessage: false
      };
    }
  }, []);

  const validateConversationAccess = useCallback(async (
    conversationId: string,
    userId: string,
    requiredPermission: keyof ConversationPermissions
  ): Promise<boolean> => {
    const permissions = await validateUserPermissions(conversationId, userId);
    return permissions[requiredPermission];
  }, [validateUserPermissions]);

  return {
    validateUserPermissions,
    validateConversationAccess
  };
};