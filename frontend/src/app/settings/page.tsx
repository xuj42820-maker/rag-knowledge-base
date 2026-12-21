"use client";

import React from "react";
import { Settings, Moon, Globe, Key, Info } from "lucide-react";
import { useAuthStore } from "@/store/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SettingsPage() {
  const { user } = useAuthStore();

  return (
    <div className="flex flex-col h-screen">
      <div className="p-6 border-b border-border">
        <h1 className="text-xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Application settings and preferences
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-2xl space-y-6">
          {/* Profile */}
          <div className="p-5 rounded-xl border border-border">
            <h3 className="text-sm font-semibold flex items-center gap-2 mb-4">
              <Settings className="h-4 w-4" />
              Profile
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Display Name</label>
                <Input defaultValue={user?.display_name || ""} placeholder="Your name" />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Email</label>
                <Input defaultValue={user?.email || ""} disabled />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Username</label>
                <Input defaultValue={user?.username || ""} disabled />
              </div>
              <Button size="sm">Save Changes</Button>
            </div>
          </div>

          {/* Appearance */}
          <div className="p-5 rounded-xl border border-border">
            <h3 className="text-sm font-semibold flex items-center gap-2 mb-4">
              <Moon className="h-4 w-4" />
              Appearance
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">Dark Mode</div>
                  <div className="text-xs text-muted-foreground">Currently the only supported theme</div>
                </div>
                <div className="w-10 h-6 rounded-full bg-blue-500 flex items-center px-0.5">
                  <div className="w-5 h-5 rounded-full bg-white ml-auto" />
                </div>
              </div>
            </div>
          </div>

          {/* API Info */}
          <div className="p-5 rounded-xl border border-border">
            <h3 className="text-sm font-semibold flex items-center gap-2 mb-4">
              <Globe className="h-4 w-4" />
              API Information
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">API Endpoint</span>
                <span className="font-mono text-xs">
                  {process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Swagger Docs</span>
                <a
                  href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/docs`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:underline"
                >
                  /docs
                </a>
              </div>
            </div>
          </div>

          {/* About */}
          <div className="p-5 rounded-xl border border-border">
            <h3 className="text-sm font-semibold flex items-center gap-2 mb-4">
              <Info className="h-4 w-4" />
              About
            </h3>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>RAG Knowledge Base Chat System v1.0.0</p>
              <p>Enterprise-grade AI chat with Retrieval-Augmented Generation.</p>
              <div className="flex flex-wrap gap-2 mt-3">
                {["Next.js 15", "React 19", "FastAPI", "LangChain", "ChromaDB", "PostgreSQL"].map(
                  (tech) => (
                    <span
                      key={tech}
                      className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground"
                    >
                      {tech}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
