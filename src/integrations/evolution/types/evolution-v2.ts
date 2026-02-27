/**
 * Evolution API v2 - Tipos TypeScript Completos
 * 
 * Este arquivo contém todas as interfaces, tipos e enums necessários para
 * interagir com a Evolution API v2, incluindo todos os endpoints documentados.
 * 
 * @see https://doc.evolution-api.com/v2/api-reference/
 */

// ============================================================================
// TIPOS BASE E ENUMS
// ============================================================================

/**
 * Status de resposta padrão da API
 */
export interface EvolutionResponse<T = unknown> {
  status: number;
  message?: string;
  data?: T;
  error?: string;
}

/**
 * Status de uma instância
 */
export type InstanceStatus = 
  | 'created'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'close'
  | 'error';

/**
 * Tipo de integração
 */
export type IntegrationType = 'WHATSAPP-BAILEYS' | 'WHATSAPP-WEBJS';

/**
 * Eventos disponíveis para webhooks
 */
export type WebhookEvent = 
  | 'APPLICATION_STARTUP'
  | 'QRCODE_UPDATED'
  | 'MESSAGES_SET'
  | 'MESSAGES_UPSERT'
  | 'MESSAGES_UPDATE'
  | 'MESSAGES_DELETE'
  | 'SEND_MESSAGE'
  | 'CONTACTS_SET'
  | 'CONTACTS_UPSERT'
  | 'CONTACTS_UPDATE'
  | 'PRESENCE_UPDATE'
  | 'CHATS_SET'
  | 'CHATS_UPSERT'
  | 'CHATS_UPDATE'
  | 'CHATS_DELETE'
  | 'GROUPS_UPSERT'
  | 'GROUP_UPDATE'
  | 'GROUP_PARTICIPANTS_UPDATE'
  | 'CONNECTION_UPDATE'
  | 'CALL'
  | 'NEW_JWT_TOKEN'
  | 'TYPEBOT_START'
  | 'TYPEBOT_CHANGE_STATUS'
  | 'CHATWOOT_START'
  | 'CHATWOOT_MESSAGE'
  | 'CHATWOOT_OPEN_SESSION'
  | 'CHATWOOT_CLOSE_SESSION'
  | 'CHATWOOT_GET_MESSAGES'
  | 'CHATWOOT_PUT_MESSAGE'
  | 'CHATWOOT_INCOMING_MESSAGE'
  | 'CHATWOOT_INCOMING_ACTIVITY'
  | 'CHATWOOT_INCOMING_ACCOUNT'
  | 'CHATWOOT_RESET'
  | 'CHATWOOT_DELETE'
  | 'CHATWOOT_CONTACTS_IMPORT'
  | 'CHATWOOT_CONTACTS_EXPORT'
  | 'CHATWOOT_SEND_MESSAGE'
  | 'CHATWOOT_SEND_MESSAGE_CREATE'
  | 'CHATWOOT_SEND_MESSAGE_UPDATE'
  | 'CHATWOOT_SEND_MESSAGE_DELETE'
  | 'CHATWOOT_SEND_MESSAGE_READ'
  | 'CHATWOOT_SEND_MESSAGE_UNREAD'
  | 'CHATWOOT_SEND_MESSAGE_ARCHIVE'
  | 'CHATWOOT_SEND_MESSAGE_UNARCHIVE'
  | 'CHATWOOT_SEND_MESSAGE_TRASH'
  | 'CHATWOOT_SEND_MESSAGE_UNTRASH'
  | 'CHATWOOT_SEND_MESSAGE_STAR'
  | 'CHATWOOT_SEND_MESSAGE_UNSTAR'
  | 'CHATWOOT_SEND_MESSAGE_TYPING'
  | 'CHATWOOT_SEND_MESSAGE_ONLINE'
  | 'CHATWOOT_SEND_MESSAGE_OFFLINE'
  | 'CHATWOOT_SEND_MESSAGE_READ_ALL'
  | 'CHATWOOT_SEND_MESSAGE_UNREAD_ALL'
  | 'CHATWOOT_SEND_MESSAGE_ARCHIVE_ALL'
  | 'CHATWOOT_SEND_MESSAGE_UNARCHIVE_ALL'
  | 'CHATWOOT_SEND_MESSAGE_TRASH_ALL'
  | 'CHATWOOT_SEND_MESSAGE_UNTRASH_ALL'
  | 'CHATWOOT_SEND_MESSAGE_STAR_ALL'
  | 'CHATWOOT_SEND_MESSAGE_UNSTAR_ALL'
  | 'CHATWOOT_SEND_MESSAGE_TYPING_ALL'
  | 'CHATWOOT_SEND_MESSAGE_ONLINE_ALL'
  | 'CHATWOOT_SEND_MESSAGE_OFFLINE_ALL';

/**
 * Tipo de mensagem
 */
export type MessageType = 
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'document'
  | 'sticker'
  | 'location'
  | 'contact'
  | 'reaction'
  | 'poll'
  | 'list'
  | 'buttons'
  | 'status';

/**
 * Tipo de presença
 */
export type PresenceType = 'unavailable' | 'available' | 'composing' | 'recording' | 'paused';

/**
 * Tipo de reação
 */
export type ReactionType = '👍' | '👎' | '❤️' | '😮' | '😢' | '😡' | '🎉' | '👏' | '🙏' | '💯' | '🔥' | '⚡' | '💔' | '🤔' | '🤯' | '😱' | '😤' | '😭' | '💤' | '🤮' | '💩' | '🤡' | '👻' | '👽' | '👾' | '🤖' | '😺' | '😸' | '😹' | '😻' | '😼' | '😽' | '🙀' | '😿' | '😾';

// ============================================================================
// INÍCIO - GET INFORMATION
// ============================================================================

/**
 * Resposta do endpoint de informações da API
 */
export interface GetInformationResponse {
  status: number;
  message: string;
  version: string;
  swagger: string;
  manager: string;
  documentation: string;
}

// ============================================================================
// INSTANCES - CONTROLLER
// ============================================================================

/**
 * Configuração de webhook para instância
 */
export interface InstanceWebhook {
  url: string;
  byEvents?: boolean;
  base64?: boolean;
  headers?: {
    authorization?: string;
    'Content-Type'?: string;
    [key: string]: string;
  };
  events?: WebhookEvent[];
}

/**
 * Configuração RabbitMQ para instância
 */
export interface InstanceRabbitMQ {
  enabled: boolean;
  events?: WebhookEvent[];
}

/**
 * Configuração SQS para instância
 */
export interface InstanceSQS {
  enabled: boolean;
  events?: WebhookEvent[];
}

/**
 * Configuração Chatwoot para instância
 */
export interface InstanceChatwoot {
  accountId?: number;
  token?: string;
  url?: string;
  signMsg?: boolean;
  reopenConversation?: boolean;
  conversationPending?: boolean;
  importContacts?: boolean;
  nameInbox?: string;
  mergeBrazilContacts?: boolean;
  importMessages?: boolean;
  daysLimitImportMessages?: number;
  organization?: string;
  logo?: string;
}

/**
 * Parâmetros para criação de instância
 */
export interface CreateInstanceRequest {
  instanceName: string;
  token: string;
  qrcode?: boolean;
  number?: string;
  integration?: IntegrationType;
  rejectCall?: boolean;
  msgCall?: string;
  groupsIgnore?: boolean;
  alwaysOnline?: boolean;
  readMessages?: boolean;
  readStatus?: boolean;
  syncFullHistory?: boolean;
  proxyHost?: string;
  proxyPort?: string;
  proxyProtocol?: string;
  proxyUsername?: string;
  proxyPassword?: string;
  webhook?: InstanceWebhook;
  rabbitmq?: InstanceRabbitMQ;
  sqs?: InstanceSQS;
  chatwootAccountId?: number;
  chatwootToken?: string;
  chatwootUrl?: string;
  chatwootSignMsg?: boolean;
  chatwootReopenConversation?: boolean;
  chatwootConversationPending?: boolean;
  chatwootImportContacts?: boolean;
  chatwootNameInbox?: string;
  chatwootMergeBrazilContacts?: boolean;
  chatwootImportMessages?: boolean;
  chatwootDaysLimitImportMessages?: number;
  chatwootOrganization?: string;
  chatwootLogo?: string;
}

/**
 * Resposta da criação de instância
 */
export interface CreateInstanceResponse {
  instance: {
    instanceName: string;
    instanceId: string;
    webhook_wa_business: string | null;
    access_token_wa_business: string;
    status: InstanceStatus;
  };
  hash: {
    apikey: string;
  };
  settings: {
    reject_call: boolean;
    msg_call: string;
    groups_ignore: boolean;
    always_online: boolean;
    read_messages: boolean;
    read_status: boolean;
    sync_full_history: boolean;
  };
}

/**
 * Parâmetros para buscar instâncias
 */
export interface FetchInstancesRequest {
  instanceName?: string;
  instanceId?: string;
}

/**
 * Dados de uma instância
 */
export interface InstanceData {
  instanceName: string;
  instanceId: string;
  status: InstanceStatus;
  serverUrl: string;
  apikey: string;
  integration: {
    token: string;
    webhook_wa_business: string;
  };
}

/**
 * Resposta da busca de instâncias
 */
export interface FetchInstancesResponse {
  instances: InstanceData[];
}

/**
 * Parâmetros para conectar instância
 */
export interface InstanceConnectRequest {
  instanceName: string;
}

/**
 * Resposta da conexão de instância
 */
export interface InstanceConnectResponse {
  instance: {
    instanceName: string;
    instanceId: string;
    status: InstanceStatus;
  };
}

/**
 * Parâmetros para reiniciar instância
 */
export interface RestartInstanceRequest {
  instanceName: string;
}

/**
 * Resposta da reinicialização de instância
 */
export interface RestartInstanceResponse {
  instance: {
    instanceName: string;
    instanceId: string;
    status: InstanceStatus;
  };
}

/**
 * Parâmetros para verificar estado da conexão
 */
export interface ConnectionStateRequest {
  instanceName: string;
}

/**
 * Resposta do estado da conexão
 */
export interface ConnectionStateResponse {
  instance: {
    instanceName: string;
    instanceId: string;
    status: InstanceStatus;
  };
}

/**
 * Parâmetros para logout de instância
 */
export interface LogoutInstanceRequest {
  instanceName: string;
}

/**
 * Resposta do logout de instância
 */
export interface LogoutInstanceResponse {
  instance: {
    instanceName: string;
    instanceId: string;
    status: InstanceStatus;
  };
}

/**
 * Parâmetros para deletar instância
 */
export interface DeleteInstanceRequest {
  instanceName: string;
}

/**
 * Resposta da deleção de instância
 */
export interface DeleteInstanceResponse {
  instance: {
    instanceName: string;
    instanceId: string;
    status: InstanceStatus;
  };
}

/**
 * Parâmetros para definir presença
 */
export interface SetPresenceRequest {
  instanceName: string;
  presence: PresenceType;
}

/**
 * Resposta da definição de presença
 */
export interface SetPresenceResponse {
  instance: {
    instanceName: string;
    instanceId: string;
    status: InstanceStatus;
  };
}

// ============================================================================
// WEBHOOK
// ============================================================================

/**
 * Parâmetros para configurar webhook
 */
export interface SetWebhookRequest {
  instanceName: string;
  webhook: InstanceWebhook;
}

/**
 * Resposta da configuração de webhook
 */
export interface SetWebhookResponse {
  instance: {
    instanceName: string;
    instanceId: string;
    status: InstanceStatus;
  };
}

/**
 * Parâmetros para buscar webhook
 */
export interface GetWebhookRequest {
  instanceName: string;
}

/**
 * Resposta da busca de webhook
 */
export interface GetWebhookResponse {
  webhook: InstanceWebhook;
}

// ============================================================================
// SETTINGS
// ============================================================================

/**
 * Configurações de instância
 */
export interface InstanceSettings {
  reject_call?: boolean;
  msg_call?: string;
  groups_ignore?: boolean;
  always_online?: boolean;
  read_messages?: boolean;
  read_status?: boolean;
  sync_full_history?: boolean;
}

/**
 * Parâmetros para configurar settings
 */
export interface SetSettingsRequest {
  instanceName: string;
  settings: InstanceSettings;
}

/**
 * Resposta da configuração de settings
 */
export interface SetSettingsResponse {
  instance: {
    instanceName: string;
    instanceId: string;
    status: InstanceStatus;
  };
}

/**
 * Parâmetros para buscar settings
 */
export interface GetSettingsRequest {
  instanceName: string;
}

/**
 * Resposta da busca de settings
 */
export interface GetSettingsResponse {
  settings: InstanceSettings;
}

// ============================================================================
// SEND MESSAGE - MESSAGE CONTROLLER
// ============================================================================

/**
 * Parâmetros base para envio de mensagens
 */
export interface BaseMessageRequest {
  instanceName: string;
  number: string;
}

/**
 * Parâmetros para envio de texto
 */
export interface SendTextRequest extends BaseMessageRequest {
  text: string;
}

/**
 * Resposta do envio de texto
 */
export interface SendTextResponse {
  message: {
    id: string;
    number: string;
    text: string;
    timestamp: number;
  };
}

/**
 * Parâmetros para envio de status
 */
export interface SendStatusRequest extends BaseMessageRequest {
  text: string;
}

/**
 * Resposta do envio de status
 */
export interface SendStatusResponse {
  message: {
    id: string;
    number: string;
    text: string;
    timestamp: number;
  };
}

/**
 * Parâmetros para envio de mídia
 */
export interface SendMediaRequest extends BaseMessageRequest {
  media: string; // Base64 ou URL
  caption?: string;
  fileName?: string;
}

/**
 * Resposta do envio de mídia
 */
export interface SendMediaResponse {
  message: {
    id: string;
    number: string;
    media: string;
    caption?: string;
    timestamp: number;
  };
}

/**
 * Parâmetros para envio de áudio
 */
export interface SendAudioRequest extends BaseMessageRequest {
  audio: string; // Base64 ou URL
  fileName?: string;
}

/**
 * Resposta do envio de áudio
 */
export interface SendAudioResponse {
  message: {
    id: string;
    number: string;
    audio: string;
    timestamp: number;
  };
}

/**
 * Parâmetros para envio de sticker
 */
export interface SendStickerRequest extends BaseMessageRequest {
  sticker: string; // Base64 ou URL
}

/**
 * Resposta do envio de sticker
 */
export interface SendStickerResponse {
  message: {
    id: string;
    number: string;
    sticker: string;
    timestamp: number;
  };
}

/**
 * Parâmetros para envio de localização
 */
export interface SendLocationRequest extends BaseMessageRequest {
  latitude: number;
  longitude: number;
  description?: string;
}

/**
 * Resposta do envio de localização
 */
export interface SendLocationResponse {
  message: {
    id: string;
    number: string;
    location: {
      latitude: number;
      longitude: number;
      description?: string;
    };
    timestamp: number;
  };
}

/**
 * Dados de contato para envio
 */
export interface ContactData {
  name: string;
  number: string;
  organization?: string;
}

/**
 * Parâmetros para envio de contato
 */
export interface SendContactRequest extends BaseMessageRequest {
  contacts: ContactData[];
}

/**
 * Resposta do envio de contato
 */
export interface SendContactResponse {
  message: {
    id: string;
    number: string;
    contacts: ContactData[];
    timestamp: number;
  };
}

/**
 * Parâmetros para envio de reação
 */
export interface SendReactionRequest extends BaseMessageRequest {
  messageId: string;
  reaction: ReactionType;
}

/**
 * Resposta do envio de reação
 */
export interface SendReactionResponse {
  message: {
    id: string;
    number: string;
    reaction: ReactionType;
    timestamp: number;
  };
}

/**
 * Opção de enquete
 */
export interface PollOption {
  name: string;
}

/**
 * Parâmetros para envio de enquete
 */
export interface SendPollRequest extends BaseMessageRequest {
  question: string;
  options: PollOption[];
}

/**
 * Resposta do envio de enquete
 */
export interface SendPollResponse {
  message: {
    id: string;
    number: string;
    poll: {
      question: string;
      options: PollOption[];
    };
    timestamp: number;
  };
}

/**
 * Item de lista
 */
export interface ListItem {
  title: string;
  description?: string;
  rowId: string;
}

/**
 * Seção de lista
 */
export interface ListSection {
  title: string;
  rows: ListItem[];
}

/**
 * Parâmetros para envio de lista
 */
export interface SendListRequest extends BaseMessageRequest {
  title: string;
  description: string;
  buttonText: string;
  sections: ListSection[];
}

/**
 * Resposta do envio de lista
 */
export interface SendListResponse {
  message: {
    id: string;
    number: string;
    list: {
      title: string;
      description: string;
      buttonText: string;
      sections: ListSection[];
    };
    timestamp: number;
  };
}

/**
 * Botão
 */
export interface Button {
  id: string;
  body: string;
}

/**
 * Parâmetros para envio de botões
 */
export interface SendButtonsRequest extends BaseMessageRequest {
  title: string;
  description: string;
  buttons: Button[];
}

/**
 * Resposta do envio de botões
 */
export interface SendButtonsResponse {
  message: {
    id: string;
    number: string;
    buttons: {
      title: string;
      description: string;
      buttons: Button[];
    };
    timestamp: number;
  };
}

// ============================================================================
// CHAT CONTROLLER
// ============================================================================

/**
 * Parâmetros para verificar se é WhatsApp
 */
export interface CheckIsWhatsAppRequest {
  instanceName: string;
  number: string;
}

/**
 * Resposta da verificação de WhatsApp
 */
export interface CheckIsWhatsAppResponse {
  isWhatsApp: boolean;
  number: string;
}

/**
 * Parâmetros para marcar mensagem como lida
 */
export interface MarkAsReadRequest {
  instanceName: string;
  messageId: string;
}

/**
 * Resposta da marcação como lida
 */
export interface MarkAsReadResponse {
  success: boolean;
  messageId: string;
}

/**
 * Parâmetros para marcar mensagem como não lida
 */
export interface MarkAsUnreadRequest {
  instanceName: string;
  messageId: string;
}

/**
 * Resposta da marcação como não lida
 */
export interface MarkAsUnreadResponse {
  success: boolean;
  messageId: string;
}

/**
 * Parâmetros para arquivar chat
 */
export interface ArchiveChatRequest {
  instanceName: string;
  number: string;
}

/**
 * Resposta da arquivação de chat
 */
export interface ArchiveChatResponse {
  success: boolean;
  number: string;
}

/**
 * Parâmetros para deletar mensagem para todos
 */
export interface DeleteMessageForEveryoneRequest {
  instanceName: string;
  messageId: string;
}

/**
 * Resposta da deleção de mensagem para todos
 */
export interface DeleteMessageForEveryoneResponse {
  success: boolean;
  messageId: string;
}

/**
 * Parâmetros para atualizar mensagem
 */
export interface UpdateMessageRequest {
  instanceName: string;
  messageId: string;
  text: string;
}

/**
 * Resposta da atualização de mensagem
 */
export interface UpdateMessageResponse {
  success: boolean;
  messageId: string;
  text: string;
}

/**
 * Parâmetros para enviar presença
 */
export interface SendPresenceRequest {
  instanceName: string;
  number: string;
  presence: PresenceType;
}

/**
 * Resposta do envio de presença
 */
export interface SendPresenceResponse {
  success: boolean;
  number: string;
  presence: PresenceType;
}

/**
 * Parâmetros para atualizar status de bloqueio
 */
export interface UpdateBlockStatusRequest {
  instanceName: string;
  number: string;
  blocked: boolean;
}

/**
 * Resposta da atualização de status de bloqueio
 */
export interface UpdateBlockStatusResponse {
  success: boolean;
  number: string;
  blocked: boolean;
}

/**
 * Parâmetros para buscar URL da foto do perfil
 */
export interface FetchProfilePicUrlRequest {
  instanceName: string;
  number: string;
}

/**
 * Resposta da busca da URL da foto do perfil
 */
export interface FetchProfilePicUrlResponse {
  url: string;
  number: string;
}

/**
 * Parâmetros para obter base64
 */
export interface GetBase64Request {
  instanceName: string;
  url: string;
}

/**
 * Resposta da obtenção de base64
 */
export interface GetBase64Response {
  base64: string;
  url: string;
}

/**
 * Parâmetros para buscar contatos
 */
export interface FindContactsRequest {
  instanceName: string;
  query: string;
}

/**
 * Resposta da busca de contatos
 */
export interface FindContactsResponse {
  contacts: Array<{
    id: string;
    name: string;
    number: string;
    pushName?: string;
  }>;
}

/**
 * Parâmetros para buscar mensagens
 */
export interface FindMessagesRequest {
  instanceName: string;
  query: string;
  limit?: number;
}

/**
 * Resposta da busca de mensagens
 */
export interface FindMessagesResponse {
  messages: Array<{
    id: string;
    from: string;
    to: string;
    text: string;
    timestamp: number;
    type: MessageType;
  }>;
}

/**
 * Parâmetros para buscar mensagens de status
 */
export interface FindStatusMessageRequest {
  instanceName: string;
  query: string;
  limit?: number;
}

/**
 * Resposta da busca de mensagens de status
 */
export interface FindStatusMessageResponse {
  messages: Array<{
    id: string;
    from: string;
    text: string;
    timestamp: number;
    type: MessageType;
  }>;
}

/**
 * Parâmetros para buscar chats
 */
export interface FindChatsRequest {
  instanceName: string;
  query: string;
  limit?: number;
}

/**
 * Resposta da busca de chats
 */
export interface FindChatsResponse {
  chats: Array<{
    id: string;
    name: string;
    number: string;
    unreadCount: number;
    lastMessage?: string;
    timestamp: number;
  }>;
}

// ============================================================================
// PROFILE SETTINGS
// ============================================================================

/**
 * Parâmetros para buscar perfil de negócio
 */
export interface FetchBusinessProfileRequest {
  instanceName: string;
  number: string;
}

/**
 * Resposta da busca do perfil de negócio
 */
export interface FetchBusinessProfileResponse {
  profile: {
    id: string;
    name: string;
    description?: string;
    email?: string;
    website?: string;
    address?: string;
    category?: string;
    subcategory?: string;
    verified: boolean;
  };
}

/**
 * Parâmetros para buscar perfil
 */
export interface FetchProfileRequest {
  instanceName: string;
  number: string;
}

/**
 * Resposta da busca do perfil
 */
export interface FetchProfileResponse {
  profile: {
    id: string;
    name: string;
    status?: string;
    picture?: string;
  };
}

/**
 * Parâmetros para atualizar nome do perfil
 */
export interface UpdateProfileNameRequest {
  instanceName: string;
  name: string;
}

/**
 * Resposta da atualização do nome do perfil
 */
export interface UpdateProfileNameResponse {
  success: boolean;
  name: string;
}

/**
 * Parâmetros para atualizar status do perfil
 */
export interface UpdateProfileStatusRequest {
  instanceName: string;
  status: string;
}

/**
 * Resposta da atualização do status do perfil
 */
export interface UpdateProfileStatusResponse {
  success: boolean;
  status: string;
}

/**
 * Parâmetros para atualizar foto do perfil
 */
export interface UpdateProfilePictureRequest {
  instanceName: string;
  picture: string; // Base64 ou URL
}

/**
 * Resposta da atualização da foto do perfil
 */
export interface UpdateProfilePictureResponse {
  success: boolean;
  picture: string;
}

/**
 * Parâmetros para remover foto do perfil
 */
export interface RemoveProfilePictureRequest {
  instanceName: string;
}

/**
 * Resposta da remoção da foto do perfil
 */
export interface RemoveProfilePictureResponse {
  success: boolean;
}

/**
 * Parâmetros para buscar configurações de privacidade
 */
export interface FetchPrivacySettingsRequest {
  instanceName: string;
}

/**
 * Resposta da busca das configurações de privacidade
 */
export interface FetchPrivacySettingsResponse {
  settings: {
    lastSeen: 'all' | 'contacts' | 'nobody';
    profilePicture: 'all' | 'contacts' | 'nobody';
    status: 'all' | 'contacts' | 'nobody';
    readReceipts: boolean;
    groups: 'all' | 'contacts' | 'nobody';
  };
}

/**
 * Parâmetros para atualizar configurações de privacidade
 */
export interface UpdatePrivacySettingsRequest {
  instanceName: string;
  settings: {
    lastSeen?: 'all' | 'contacts' | 'nobody';
    profilePicture?: 'all' | 'contacts' | 'nobody';
    status?: 'all' | 'contacts' | 'nobody';
    readReceipts?: boolean;
    groups?: 'all' | 'contacts' | 'nobody';
  };
}

/**
 * Resposta da atualização das configurações de privacidade
 */
export interface UpdatePrivacySettingsResponse {
  success: boolean;
  settings: {
    lastSeen: 'all' | 'contacts' | 'nobody';
    profilePicture: 'all' | 'contacts' | 'nobody';
    status: 'all' | 'contacts' | 'nobody';
    readReceipts: boolean;
    groups: 'all' | 'contacts' | 'nobody';
  };
}

// ============================================================================
// GROUP CONTROLLER
// ============================================================================

/**
 * Parâmetros para criar grupo
 */
export interface CreateGroupRequest {
  instanceName: string;
  subject: string;
  description?: string;
  participants: string[];
}

/**
 * Resposta da criação de grupo
 */
export interface CreateGroupResponse {
  group: {
    id: string;
    subject: string;
    description?: string;
    participants: string[];
    inviteCode: string;
  };
}

/**
 * Parâmetros para atualizar foto do grupo
 */
export interface UpdateGroupPictureRequest {
  instanceName: string;
  groupId: string;
  picture: string; // Base64 ou URL
}

/**
 * Resposta da atualização da foto do grupo
 */
export interface UpdateGroupPictureResponse {
  success: boolean;
  groupId: string;
}

/**
 * Parâmetros para atualizar assunto do grupo
 */
export interface UpdateGroupSubjectRequest {
  instanceName: string;
  groupId: string;
  subject: string;
}

/**
 * Resposta da atualização do assunto do grupo
 */
export interface UpdateGroupSubjectResponse {
  success: boolean;
  groupId: string;
  subject: string;
}

/**
 * Parâmetros para atualizar descrição do grupo
 */
export interface UpdateGroupDescriptionRequest {
  instanceName: string;
  groupId: string;
  description: string;
}

/**
 * Resposta da atualização da descrição do grupo
 */
export interface UpdateGroupDescriptionResponse {
  success: boolean;
  groupId: string;
  description: string;
}

/**
 * Parâmetros para buscar código de convite
 */
export interface FetchInviteCodeRequest {
  instanceName: string;
  groupId: string;
}

/**
 * Resposta da busca do código de convite
 */
export interface FetchInviteCodeResponse {
  groupId: string;
  inviteCode: string;
}

/**
 * Parâmetros para revogar código de convite
 */
export interface RevokeInviteCodeRequest {
  instanceName: string;
  groupId: string;
}

/**
 * Resposta da revogação do código de convite
 */
export interface RevokeInviteCodeResponse {
  success: boolean;
  groupId: string;
}

/**
 * Parâmetros para enviar URL de convite
 */
export interface SendInviteUrlRequest {
  instanceName: string;
  groupId: string;
  number: string;
}

/**
 * Resposta do envio da URL de convite
 */
export interface SendInviteUrlResponse {
  success: boolean;
  groupId: string;
  number: string;
}

/**
 * Parâmetros para buscar grupo por código de convite
 */
export interface FindGroupByInviteCodeRequest {
  instanceName: string;
  inviteCode: string;
}

/**
 * Resposta da busca do grupo por código de convite
 */
export interface FindGroupByInviteCodeResponse {
  group: {
    id: string;
    subject: string;
    description?: string;
    participants: string[];
    inviteCode: string;
  };
}

/**
 * Parâmetros para buscar grupo por JID
 */
export interface FindGroupByJidRequest {
  instanceName: string;
  groupId: string;
}

/**
 * Resposta da busca do grupo por JID
 */
export interface FindGroupByJidResponse {
  group: {
    id: string;
    subject: string;
    description?: string;
    participants: string[];
    inviteCode: string;
  };
}

/**
 * Parâmetros para buscar todos os grupos
 */
export interface FetchAllGroupsRequest {
  instanceName: string;
}

/**
 * Resposta da busca de todos os grupos
 */
export interface FetchAllGroupsResponse {
  groups: Array<{
    id: string;
    subject: string;
    description?: string;
    participants: string[];
    inviteCode: string;
  }>;
}

/**
 * Parâmetros para buscar participantes
 */
export interface FindParticipantsRequest {
  instanceName: string;
  groupId: string;
}

/**
 * Resposta da busca de participantes
 */
export interface FindParticipantsResponse {
  groupId: string;
  participants: Array<{
    id: string;
    number: string;
    name?: string;
    isAdmin: boolean;
    isSuperAdmin: boolean;
  }>;
}

/**
 * Parâmetros para atualizar participante
 */
export interface UpdateParticipantRequest {
  instanceName: string;
  groupId: string;
  number: string;
  action: 'add' | 'remove' | 'promote' | 'demote';
}

/**
 * Resposta da atualização de participante
 */
export interface UpdateParticipantResponse {
  success: boolean;
  groupId: string;
  number: string;
  action: string;
}

/**
 * Parâmetros para atualizar configuração do grupo
 */
export interface UpdateGroupSettingRequest {
  instanceName: string;
  groupId: string;
  setting: 'announcement' | 'not_announcement';
}

/**
 * Resposta da atualização da configuração do grupo
 */
export interface UpdateGroupSettingResponse {
  success: boolean;
  groupId: string;
  setting: string;
}

/**
 * Parâmetros para alternar mensagens efêmeras
 */
export interface ToggleEphemeralRequest {
  instanceName: string;
  groupId: string;
  duration: number; // 0 para desabilitar, 1-7 para dias
}

/**
 * Resposta da alternância de mensagens efêmeras
 */
export interface ToggleEphemeralResponse {
  success: boolean;
  groupId: string;
  duration: number;
}

/**
 * Parâmetros para sair do grupo
 */
export interface LeaveGroupRequest {
  instanceName: string;
  groupId: string;
}

/**
 * Resposta da saída do grupo
 */
export interface LeaveGroupResponse {
  success: boolean;
  groupId: string;
}

// ===== Tipos de envio/busca (app) =====
export interface SendMessagePayload {
  instance: string;
  number: string;
  text?: string;
  delay?: number;
  media?: {
    url: string;
    type: 'image' | 'video' | 'audio' | 'document';
    caption?: string;
    fileName?: string;
  };
}
export interface SendMessageResponse {
  success: boolean;
  id?: string | null;
  data?: unknown;
  error?: string;
  timestamp?: number;
}

export interface EvolutionMessage {
  messageId?: string;
  timestamp?: number;
  [key: string]: unknown;
}

export interface FetchMessagesParams {
  instance: string;
  where: { key: { remoteJid: string } };
  limit?: number;
}
export interface FetchMessagesResponse {
  messages: EvolutionMessage[];
}

// ===== Compat do status e do retorno do hook =====
export type EvolutionAPIStatus =
  | 'idle' | 'loading' | 'connected' | 'error'
  | {
      value?: 'idle' | 'loading' | 'connected' | 'error';
      isConfigured?: boolean;
      isConnected?: boolean;
      isOperating?: boolean;
      lastCheck?: Date | number | null;
    };

export interface EvolutionAPILog {
  level: 'info' | 'warn' | 'error';
  message: string;
  timestamp: number;
  meta?: unknown;
}

export interface UseEvolutionAPIReturn {
  // estado & flags
  status: unknown;                       // relaxa uso legado (evita TS18047)
  isConnected: boolean;
  isLoading: boolean;
  isOperating?: boolean;
  error: Error | null;

  // config & logging (painéis)
  config?: import('../services/legacy/api').EvolutionAPIConfig | null;
  setConfig?: (cfg: import('../services/legacy/api').EvolutionAPIConfig) => void;
  logs?: EvolutionAPILog[];
  addLog?: (log: EvolutionAPILog) => void;
  clearLogs?: () => void;
  lastResponse?: unknown;

  // operações essenciais
  sendMessage: (payload: SendMessagePayload) => Promise<SendMessageResponse>;
  fetchMessages: (params: FetchMessagesParams) => Promise<FetchMessagesResponse>;
  getInstanceInfo: (instance: string) => Promise<unknown>;

  // compat utilitários usados nos painéis
  testConnection?: () => Promise<unknown>;
  getQRCode?: (instance: string) => Promise<unknown>;
  createInstance?: (cfg: unknown) => Promise<unknown>;
  getInstance?: (instance: string) => Promise<unknown>;
}

// ============================================================================
// FIM DO ARQUIVO - TODOS OS TIPOS ESTÃO DISPONÍVEIS PARA IMPORTAÇÃO
// ============================================================================
