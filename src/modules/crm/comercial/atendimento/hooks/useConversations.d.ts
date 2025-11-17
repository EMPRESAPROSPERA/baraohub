/**
 * Type shim for disabled atendimento module hooks
 * Prevents build errors from lingering imports
 */

import { ChatConversation } from '../types';

export function useConversations(): any;
export function useCloseConversation(): any;
export function useMoveConversationToCRM(): any;
export function useAssignConversation(): any;

export { ChatConversation };
