"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  Plus,
  Trash2,
  Edit,
  Loader2,
  Copy,
  Check,
  Variable,
} from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/utils";
import toast from "react-hot-toast";
import type { PromptTemplate } from "@/types";

export default function PromptsPage() {
  const [prompts, setPrompts] = useState<PromptTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PromptTemplate | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    content: "",
    category: "general",
    is_default: false,
  });

  useEffect(() => {
    loadPrompts();
  }, []);

  const loadPrompts = async () => {
    try {
      const data = await api.getPrompts();
      setPrompts(data);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({ name: "", description: "", content: "", category: "general", is_default: false });
    setEditing(null);
    setShowForm(false);
  };

  const openEdit = (p: PromptTemplate) => {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description || "",
      content: p.content,
      category: p.category,
      is_default: p.is_default,
    });
    setShowForm(true);
  };

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.content.trim()) {
      toast.error("Name and content are required");
      return;
    }
    try {
      // Extract variables from content: {{variable}}
      const variables = [...form.content.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]);
      const data = { ...form, variables: variables.length > 0 ? variables : undefined };

      if (editing) {
        await api.updatePrompt(editing.id, data);
        toast.success("Prompt updated");
      } else {
        await api.createPrompt(data);
        toast.success("Prompt created");
      }
      resetForm();
      loadPrompts();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this prompt template?")) return;
    try {
      await api.deletePrompt(id);
      toast.success("Prompt deleted");
      loadPrompts();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleCopy = (p: PromptTemplate) => {
    navigator.clipboard.writeText(p.content);
    setCopiedId(p.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="flex flex-col h-screen">
      <div className="p-6 border-b border-border flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Prompt Templates</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage system prompts and templates with variables
          </p>
        </div>
        <Button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
          className="gap-1.5"
        >
          <Plus className="h-4 w-4" />
          New Prompt
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4">
            {prompts.map((p) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-5 rounded-xl border border-border bg-card hover:border-blue-500/30 transition-all group"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-blue-400 shrink-0" />
                      <span className="font-semibold">{p.name}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                        {p.category}
                      </span>
                      {p.is_default && (
                        <span className="text-xs bg-yellow-500/10 text-yellow-400 px-2 py-0.5 rounded-full">
                          Default
                        </span>
                      )}
                    </div>
                    {p.description && (
                      <p className="text-sm text-muted-foreground mt-1">{p.description}</p>
                    )}
                    <div className="mt-3 p-3 rounded-lg bg-muted/50 text-sm font-mono text-muted-foreground max-h-32 overflow-y-auto whitespace-pre-wrap">
                      {p.content.slice(0, 300)}{p.content.length > 300 && "..."}
                    </div>
                    {p.variables && p.variables.length > 0 && (
                      <div className="flex items-center gap-2 mt-3">
                        <Variable className="h-3.5 w-3.5 text-muted-foreground" />
                        <div className="flex gap-1.5">
                          {p.variables.map((v) => (
                            <span
                              key={v}
                              className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400"
                            >
                              {`{{${v}}}`}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="text-xs text-muted-foreground mt-2">
                      {formatDate(p.created_at)}
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-4">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleCopy(p)}>
                      {copiedId === p.id ? (
                        <Check className="h-3.5 w-3.5 text-green-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(p)}>
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDelete(p.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}

            {prompts.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <FileText className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <div className="text-sm">No prompt templates yet</div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Form Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center"
            onClick={() => resetForm()}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-background border border-border rounded-xl p-6 w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold mb-4">
                {editing ? "Edit Prompt" : "Create Prompt"}
              </h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Name *</label>
                    <Input
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="e.g., RAG Assistant"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Category</label>
                    <Input
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      placeholder="e.g., general, rag, code"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Description</label>
                  <Input
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Optional description"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">
                    Content *{" "}
                    <span className="text-muted-foreground font-normal">
                      (use {"{{variable}}"} for variables)
                    </span>
                  </label>
                  <Textarea
                    value={form.content}
                    onChange={(e) => setForm({ ...form, content: e.target.value })}
                    placeholder="Enter prompt template content..."
                    rows={10}
                    className="font-mono text-sm"
                  />
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_default}
                    onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm">Set as default prompt</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <Button variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
                <Button onClick={handleSubmit}>
                  {editing ? "Update" : "Create"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
