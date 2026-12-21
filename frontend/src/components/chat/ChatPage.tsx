"use client";

import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Database, X } from "lucide-react";
import { useChatStore } from "@/store/chat";
import { ChatMessage } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { KnowledgeBase } from "@/types";

export function ChatPage() {
  const searchParams = useSearchParams();
  const conversationId = searchParams.get("id");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    currentConversation,
    isStreaming,
    streamedContent,
    loadConversation,
    sendMessage,
    stopStreaming,
    clearCurrent,
  } = useChatStore();

  const [selectedKB, setSelectedKB] = useState<string | null>(null);
  const [showKBPicker, setShowKBPicker] = useState(false);
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([]);

  useEffect(() => {
    if (conversationId) {
      loadConversation(conversationId);
    } else {
      clearCurrent();
    }
  }, [conversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentConversation?.messages, streamedContent]);

  useEffect(() => {
    api.getKnowledgeBases().then(setKnowledgeBases).catch(() => {});
  }, []);

  const handleSend = async (message: string) => {
    await sendMessage(message, { kb_id: selectedKB || undefined });
  };

  const messages = currentConversation?.messages || [];
  const showWelcome = messages.length === 0 && !isStreaming;

  // Build a temporary streaming assistant message
  const streamingMessage = isStreaming && streamedContent
    ? {
        id: "streaming",
        role: "assistant" as const,
        content: streamedContent,
        model: null,
        token_count: null,
        metadata: null,
        created_at: new Date().toISOString(),
      }
    : null;

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="border-b border-border bg-background/80 backdrop-blur-xl px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-semibold">
            {currentConversation?.title || "New Chat"}
          </h1>
          {currentConversation?.model_id && (
            <span className="text-xs text-muted-foreground px-2 py-0.5 rounded-full bg-muted">
              {currentConversation.model_id}
            </span>
          )}
        </div>
        {selectedKB && (
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-full">
              <Database className="h-3 w-3" />
              KB Attached
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setSelectedKB(null)}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        {showWelcome ? (
          <div className="flex flex-col items-center justify-center h-full">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="text-center"
            >
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-blue-500/25">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-semibold mb-2">
                How can I help you today?
              </h2>
              <p className="text-muted-foreground max-w-md mx-auto text-sm">
                Ask me anything. I can help with coding, writing, analysis, and more.
                Attach a knowledge base for RAG-powered answers.
              </p>

              <div className="grid grid-cols-2 gap-3 mt-8 max-w-lg mx-auto">
                {[
                  "Explain quantum computing",
                  "Write a Python web scraper",
                  "Summarize a research paper",
                  "Debug my React component",
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => handleSend(suggestion)}
                    className="text-left p-3 rounded-xl border border-border hover:bg-accent/50 transition-colors text-sm"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        ) : (
          <div className="max-w-[900px] mx-auto">
            {messages.map((msg) => (
              <ChatMessage key={msg.id} message={msg} />
            ))}
            {streamingMessage && (
              <ChatMessage message={streamingMessage} isStreaming />
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* KB Picker Modal */}
      <AnimatePresence>
        {showKBPicker && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center"
            onClick={() => setShowKBPicker(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-background border border-border rounded-xl p-6 w-full max-w-md shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold mb-4">Select Knowledge Base</h3>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                <button
                  onClick={() => {
                    setSelectedKB(null);
                    setShowKBPicker(false);
                  }}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    !selectedKB
                      ? "border-blue-500 bg-blue-500/10"
                      : "border-border hover:bg-accent/50"
                  }`}
                >
                  <div className="text-sm font-medium">No Knowledge Base</div>
                  <div className="text-xs text-muted-foreground">Use general AI knowledge</div>
                </button>
                {knowledgeBases.map((kb) => (
                  <button
                    key={kb.id}
                    onClick={() => {
                      setSelectedKB(kb.id);
                      setShowKBPicker(false);
                    }}
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      selectedKB === kb.id
                        ? "border-blue-500 bg-blue-500/10"
                        : "border-border hover:bg-accent/50"
                    }`}
                  >
                    <div className="text-sm font-medium">{kb.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {kb.doc_count} docs · {kb.chunk_count} chunks
                    </div>
                  </button>
                ))}
                {knowledgeBases.length === 0 && (
                  <div className="text-center text-sm text-muted-foreground py-4">
                    No knowledge bases created yet
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input */}
      <ChatInput
        onSend={handleSend}
        onStop={stopStreaming}
        isStreaming={isStreaming}
        selectedKB={selectedKB}
        onSelectKB={() => setShowKBPicker(true)}
      />
    </div>
  );
}
