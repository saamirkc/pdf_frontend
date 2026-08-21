export type MessageRole = 'user' | 'assistant';
export type MessageStatus = 'pending' | 'done' | 'error';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  text: string;
  status: MessageStatus;
  timestamp: number;
}
