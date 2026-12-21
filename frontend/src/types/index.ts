export interface User {
  id: string;
  email: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  role: "admin" | "user";
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Conversation {
  id: string;
  title: string;
  model_id: string | null;
  system_prompt: string | null;
  kb_id: string | null;
  created_at: string;
  updated_at: string;
  message_count: number;
}

export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  model: string | null;
  token_count: number | null;
  metadata: Record<string, any> | null;
  created_at: string;
}

export interface ConversationDetail extends Conversation {
  messages: Message[];
}

export interface KnowledgeBase {
  id: string;
  name: string;
  description: string | null;
  embedding_model: string;
  chunk_size: number;
  chunk_overlap: number;
  doc_count: number;
  chunk_count: number;
  vector_count: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface KBDetail extends KnowledgeBase {
  documents: Document[];
}

export interface Document {
  id: string;
  filename: string;
  file_type: string;
  file_size: number;
  chunk_count: number;
  vector_count: number;
  status: string;
  error_message: string | null;
  created_at: string;
}

export interface ModelConfig {
  id: string;
  name: string;
  provider: string;
  model_id: string;
  api_base: string;
  max_tokens: number;
  temperature: number;
  top_p: number;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
}

export interface PromptTemplate {
  id: string;
  name: string;
  description: string | null;
  content: string;
  variables: string[] | null;
  category: string;
  is_system: boolean;
  is_default: boolean;
  created_at: string;
}

export interface ChatRequest {
  conversation_id?: string;
  message: string;
  model_id?: string;
  kb_id?: string;
  system_prompt?: string;
  stream?: boolean;
}
