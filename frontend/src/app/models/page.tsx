"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Cpu,
  Plus,
  Trash2,
  Edit,
  Star,
  Check,
  Loader2,
} from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import toast from "react-hot-toast";
import type { ModelConfig } from "@/types";

const PROVIDERS = [
  { value: "openai", label: "OpenAI", base: "https://api.openai.com/v1" },
  { value: "deepseek", label: "DeepSeek", base: "https://api.deepseek.com/v1" },
  { value: "qwen", label: "Qwen (DashScope)", base: "https://dashscope.aliyuncs.com/compatible-mode/v1" },
  { value: "anthropic", label: "Anthropic (Claude)", base: "https://api.anthropic.com/v1" },
  { value: "google", label: "Google (Gemini)", base: "https://generativelanguage.googleapis.com/v1beta/openai" },
];

export default function ModelsPage() {
  const [models, setModels] = useState<ModelConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ModelConfig | null>(null);
  const [form, setForm] = useState({
    name: "",
    provider: "openai",
    model_id: "",
    api_key: "",
    api_base: "https://api.openai.com/v1",
    max_tokens: "4096",
    temperature: "0.7",
    top_p: "1.0",
    is_default: false,
  });

  useEffect(() => {
    loadModels();
  }, []);

  const loadModels = async () => {
    try {
      const data = await api.getModels();
      setModels(data);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({
      name: "",
      provider: "openai",
      model_id: "",
      api_key: "",
      api_base: "https://api.openai.com/v1",
      max_tokens: "4096",
      temperature: "0.7",
      top_p: "1.0",
      is_default: false,
    });
    setEditing(null);
    setShowForm(false);
  };

  const openEdit = (m: ModelConfig) => {
    setEditing(m);
    setForm({
      name: m.name,
      provider: m.provider,
      model_id: m.model_id,
      api_key: "",  // Don't show existing key
      api_base: m.api_base,
      max_tokens: String(m.max_tokens),
      temperature: String(m.temperature),
      top_p: String(m.top_p),
      is_default: m.is_default,
    });
    setShowForm(true);
  };

  const handleSubmit = async () => {
    try {
      const data: any = {
        name: form.name,
        provider: form.provider,
        model_id: form.model_id,
        api_base: form.api_base,
        max_tokens: parseInt(form.max_tokens),
        temperature: parseFloat(form.temperature),
        top_p: parseFloat(form.top_p),
        is_default: form.is_default,
      };
      if (form.api_key) data.api_key = form.api_key;

      if (editing) {
        await api.updateModel(editing.id, data);
        toast.success("Model updated");
      } else {
        data.api_key = form.api_key; // Required for create
        await api.createModel(data);
        toast.success("Model created");
      }
      resetForm();
      loadModels();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this model configuration?")) return;
    try {
      await api.deleteModel(id);
      toast.success("Model deleted");
      loadModels();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <div className="flex flex-col h-screen">
      <div className="p-6 border-b border-border flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Model Configuration</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage LLM providers and models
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
          Add Model
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {models.map((m) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-5 rounded-xl border border-border bg-card hover:border-blue-500/30 transition-all group"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <Cpu className="h-4 w-4 text-blue-400" />
                      <span className="font-semibold">{m.name}</span>
                      {m.is_default && (
                        <span className="flex items-center gap-1 text-xs bg-yellow-500/10 text-yellow-400 px-2 py-0.5 rounded-full">
                          <Star className="h-3 w-3" />
                          Default
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {m.provider} · {m.model_id}
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(m)}>
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleDelete(m.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-4 text-xs">
                  <div className="p-2 rounded-lg bg-muted/50">
                    <div className="text-muted-foreground">Max Tokens</div>
                    <div className="font-medium mt-0.5">{m.max_tokens}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-muted/50">
                    <div className="text-muted-foreground">Temperature</div>
                    <div className="font-medium mt-0.5">{m.temperature}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-muted/50">
                    <div className="text-muted-foreground">Top P</div>
                    <div className="font-medium mt-0.5">{m.top_p}</div>
                  </div>
                </div>
              </motion.div>
            ))}

            {models.length === 0 && (
              <div className="col-span-full text-center py-12 text-muted-foreground">
                <Cpu className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <div className="text-sm">No models configured yet</div>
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
              className="bg-background border border-border rounded-xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold mb-4">
                {editing ? "Edit Model" : "Add Model"}
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Name</label>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., GPT-4o"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Provider</label>
                  <Select
                    value={form.provider}
                    onValueChange={(v) => {
                      const p = PROVIDERS.find((x) => x.value === v);
                      setForm({
                        ...form,
                        provider: v,
                        api_base: p?.base || form.api_base,
                      });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PROVIDERS.map((p) => (
                        <SelectItem key={p.value} value={p.value}>
                          {p.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Model ID</label>
                  <Input
                    value={form.model_id}
                    onChange={(e) => setForm({ ...form, model_id: e.target.value })}
                    placeholder="e.g., gpt-4o, deepseek-chat, qwen-turbo"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">
                    API Key {editing && "(leave empty to keep current)"}
                  </label>
                  <Input
                    type="password"
                    value={form.api_key}
                    onChange={(e) => setForm({ ...form, api_key: e.target.value })}
                    placeholder="sk-..."
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">API Base URL</label>
                  <Input
                    value={form.api_base}
                    onChange={(e) => setForm({ ...form, api_base: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Max Tokens</label>
                    <Input
                      type="number"
                      value={form.max_tokens}
                      onChange={(e) => setForm({ ...form, max_tokens: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Temperature</label>
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      max="2"
                      value={form.temperature}
                      onChange={(e) => setForm({ ...form, temperature: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Top P</label>
                    <Input
                      type="number"
                      step="0.1"
                      min="0"
                      max="1"
                      value={form.top_p}
                      onChange={(e) => setForm({ ...form, top_p: e.target.value })}
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_default}
                    onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-sm">Set as default model</span>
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
