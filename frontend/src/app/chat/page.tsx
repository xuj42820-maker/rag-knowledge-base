"use client";

import { Suspense } from "react";
import { ChatPage } from "@/components/chat/ChatPage";

export default function ChatRoute() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-screen">Loading...</div>}>
      <ChatPage />
    </Suspense>
  );
}
