/**
 * Type shim for disabled atendimento module
 * Prevents build errors from lingering imports
 */

export interface ChatConversation {
  id: string;
  [key: string]: any;
}

export interface ChatMessage {
  id: string;
  [key: string]: any;
}

// Add other types as needed
