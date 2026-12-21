import { create } from "zustand";
import { api } from "@/lib/api";
import type { Conversation, ConversationDetail, Message } from "@/types";

interface ChatState {
  conversations: Conversation[];
  currentConversation: ConversationDetail | null;
  isLoading: boolean;
  isStreaming: boolean;
  streamedContent: string;

  loadConversations: (search?: string) => Promise<void>;
  loadConversation: (id: string) => Promise<void>;
  createConversation: () => Promise<string>;
  deleteConversation: (id: string) => Promise<void>;
  renameConversation: (id: string, title: string) => Promise<void>;
  sendMessage: (message: string, opts?: { model_id?: string; kb_id?: string; system_prompt?: string }) => Promise<void>;
  stopStreaming: () => void;
  clearCurrent: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  currentConversation: null,
  isLoading: false,
  isStreaming: false,
  streamedContent: "",

  loadConversations: async (search?: string) => {
    try {
      const convs = await api.getConversations({ search, limit: 100 });
      set({ conversations: convs });
    } catch (e) {
      console.error("Failed to load conversations", e);
    }
  },

  loadConversation: async (id: string) => {
    set({ isLoading: true });
    try {
      const conv = await api.getConversation(id);
      set({ currentConversation: conv, isLoading: false });
    } catch (e) {
      console.error("Failed to load conversation", e);
      set({ isLoading: false });
    }
  },

  createConversation: async () => {
    const conv = await api.updateConversation("new" as any, {}); // placeholder
    // Instead, first message will create the conversation
    return "";
  },

  deleteConversation: async (id: string) => {
    await api.deleteConversation(id);
    const { currentConversation } = get();
    if (currentConversation?.id === id) {
      set({ currentConversation: null });
    }
    await get().loadConversations();
  },

  renameConversation: async (id: string, title: string) => {
    await api.updateConversation(id, { title });
    await get().loadConversations();
    const { currentConversation } = get();
    if (currentConversation?.id === id) {
      set({ currentConversation: { ...currentConversation, title } });
    }
  },

  sendMessage: async (message, opts) => {
    const { currentConversation } = get();
    const conversationId = currentConversation?.id;

    // Optimistically add user message
    const userMsg: Message = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: message,
      model: null,
      token_count: null,
      metadata: null,
      created_at: new Date().toISOString(),
    };

    if (currentConversation) {
      set({
        currentConversation: {
          ...currentConversation,
          messages: [...currentConversation.messages, userMsg],
        },
      });
    }

    set({ isStreaming: true, streamedContent: "" });

    try {
      const stream = await api.chatStream({
        conversation_id: conversationId,
        message,
        model_id: opts?.model_id,
        kb_id: opts?.kb_id,
        system_prompt: opts?.system_prompt,
      });

      const reader = stream.getReader();
      const decoder = new TextDecoder();
      let fullContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value, { stream: true });
        const lines = text.split("\n");

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.error) {
                throw new Error(data.error);
              }
              if (data.content) {
                fullContent += data.content;
                set({ streamedContent: fullContent });
              }
              if (data.done) {
                // Streaming complete — add assistant message
                const assistantMsg: Message = {
                  id: `temp-${Date.now()}`,
                  role: "assistant",
                  content: fullContent,
                  model: null,
                  token_count: null,
                  metadata: null,
                  created_at: new Date().toISOString(),
                };

                const convId = data.conversation_id || conversationId;

                // Reload conversation to get proper IDs
                if (convId) {
                  await get().loadConversation(convId);
                  await get().loadConversations();
                }
              }
            } catch (e) {
              // Skip malformed JSON
            }
          }
        }
      }
    } catch (e: any) {
      console.error("Stream error:", e);
      // Add error message
      const errMsg: Message = {
        id: `err-${Date.now()}`,
        role: "assistant",
        content: `Error: ${e.message || "Failed to get response"}`,
        model: null,
        token_count: null,
        metadata: null,
        created_at: new Date().toISOString(),
      };
      const { currentConversation: cc } = get();
      if (cc) {
        set({
          currentConversation: {
            ...cc,
            messages: [...cc.messages, errMsg],
          },
        });
      }
    } finally {
      set({ isStreaming: false, streamedContent: "" });
    }
  },

  stopStreaming: () => {
    set({ isStreaming: false });
  },

  clearCurrent: () => {
    set({ currentConversation: null, streamedContent: "" });
  },
}));
