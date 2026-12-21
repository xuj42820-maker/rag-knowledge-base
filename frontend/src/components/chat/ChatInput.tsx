"use client";

import React, { useState, useRef, useEffect } from "react";
import { Send, Square, Paperclip, Database } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface Props {
  onSend: (message: string) => void;
  onStop?: () => void;
  isStreaming: boolean;
  disabled?: boolean;
  selectedKB?: string | null;
  onSelectKB?: () => void;
}

export function ChatInput({ onSend, onStop, isStreaming, disabled, selectedKB, onSelectKB }: Props) {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + "px";
    }
  }, [message]);

  const handleSubmit = () => {
    if (!message.trim() || isStreaming || disabled) return;
    onSend(message.trim());
    setMessage("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="border-t border-border bg-background/80 backdrop-blur-xl p-4">
      <div className="max-w-[800px] mx-auto">
        {/* KB indicator */}
        {selectedKB && (
          <div className="flex items-center gap-2 mb-2 px-1">
            <div className="flex items-center gap-1.5 text-xs text-blue-400 bg-blue-500/10 px-2.5 py-1 rounded-full">
              <Database className="h-3 w-3" />
              <span>Knowledge base attached</span>
            </div>
          </div>
        )}

        <div className="relative flex items-end gap-2">
          {/* KB button */}
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "h-10 w-10 shrink-0 rounded-lg",
              selectedKB && "text-blue-400 bg-blue-500/10"
            )}
            onClick={onSelectKB}
            title="Attach knowledge base"
          >
            <Database className="h-4 w-4" />
          </Button>

          {/* Input area */}
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message... (Shift+Enter for new line)"
              disabled={disabled}
              rows={1}
              className="w-full resize-none rounded-xl border border-input bg-background px-4 py-3 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-0 placeholder:text-muted-foreground disabled:opacity-50 transition-all"
              style={{ maxHeight: "200px" }}
            />
          </div>

          {/* Send / Stop button */}
          {isStreaming ? (
            <Button
              onClick={onStop}
              variant="destructive"
              size="icon"
              className="h-10 w-10 shrink-0 rounded-lg"
            >
              <Square className="h-4 w-4" />
            </Button>
          ) : (
            <Button
              onClick={handleSubmit}
              disabled={!message.trim() || disabled}
              size="icon"
              className="h-10 w-10 shrink-0 rounded-lg"
            >
              <Send className="h-4 w-4" />
            </Button>
          )}
        </div>

        <div className="text-xs text-muted-foreground text-center mt-2">
          AI may produce inaccurate information. Consider verifying important details.
        </div>
      </div>
    </div>
  );
}
