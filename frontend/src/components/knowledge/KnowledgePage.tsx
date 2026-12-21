"use client";

import React, { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Database,
  Plus,
  Upload,
  Trash2,
  FileText,
  File,
  Loader2,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Clock,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatFileSize, formatDate } from "@/lib/utils";
import toast from "react-hot-toast";
import type { KnowledgeBase, KBDetail, Document as KBDocument } from "@/types";

const FILE_ICONS: Record<string, typeof FileText> = {
  ".pdf": FileText,
  ".docx": FileText,
  ".txt": File,
  ".md": FileText,
  ".xlsx": File,
  ".xls": File,
  ".csv": File,
};

const STATUS_ICONS: Record<string, { icon: typeof CheckCircle2; color: string }> = {
  completed: { icon: CheckCircle2, color: "text-green-400" },
  processing: { icon: Loader2, color: "text-blue-400" },
  pending: { icon: Clock, color: "text-yellow-400" },
  error: { icon: AlertCircle, color: "text-red-400" },
};

export function KnowledgePage() {
  const [kbs, setKBs] = useState<KnowledgeBase[]>([]);
  const [selectedKB, setSelectedKB] = useState<KBDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createDesc, setCreateDesc] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadKBs();
  }, []);

  const loadKBs = async () => {
    setLoading(true);
    try {
      const data = await api.getKnowledgeBases();
      setKBs(data);
    } catch (e: any) {
      toast.error(e.message || "Failed to load knowledge bases");
    } finally {
      setLoading(false);
    }
  };

  const loadKBDetail = async (id: string) => {
    try {
      const detail = await api.getKnowledgeBase(id);
      setSelectedKB(detail);
    } catch (e: any) {
      toast.error(e.message || "Failed to load knowledge base");
    }
  };

  const handleCreate = async () => {
    if (!createName.trim()) return;
    try {
      await api.createKnowledgeBase({
        name: createName.trim(),
        description: createDesc.trim() || undefined,
      });
      toast.success("Knowledge base created");
      setShowCreate(false);
      setCreateName("");
      setCreateDesc("");
      loadKBs();
    } catch (e: any) {
      toast.error(e.message || "Failed to create knowledge base");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure? This will delete all documents and vectors.")) return;
    try {
      await api.deleteKnowledgeBase(id);
      toast.success("Knowledge base deleted");
      if (selectedKB?.id === id) setSelectedKB(null);
      loadKBs();
    } catch (e: any) {
      toast.error(e.message || "Failed to delete");
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !selectedKB) return;

    setUploading(true);
    for (const file of Array.from(files)) {
      try {
        await api.uploadDocument(selectedKB.id, file);
        toast.success(`Uploaded: ${file.name}`);
      } catch (err: any) {
        toast.error(`Failed: ${file.name} - ${err.message}`);
      }
    }
    setUploading(false);
    loadKBDetail(selectedKB.id);
    loadKBs();
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDeleteDoc = async (docId: string) => {
    if (!selectedKB) return;
    try {
      await api.deleteDocument(selectedKB.id, docId);
      toast.success("Document deleted");
      loadKBDetail(selectedKB.id);
      loadKBs();
    } catch (e: any) {
      toast.error(e.message || "Failed to delete document");
    }
  };

  return (
    <div className="flex h-screen">
      {/* KB List */}
      <div className="w-80 border-r border-border bg-card/50 flex flex-col">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="text-sm font-semibold">Knowledge Bases</h2>
          <Button size="sm" onClick={() => setShowCreate(true)} className="h-8 gap-1.5">
            <Plus className="h-3.5 w-3.5" />
            New
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : kbs.length === 0 ? (
            <div className="text-center py-12 text-sm text-muted-foreground">
              No knowledge bases yet
            </div>
          ) : (
            <div className="space-y-1">
              {kbs.map((kb) => (
                <motion.button
                  key={kb.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  onClick={() => loadKBDetail(kb.id)}
                  className={`w-full text-left p-3 rounded-lg transition-all ${
                    selectedKB?.id === kb.id
                      ? "bg-accent border border-blue-500/30"
                      : "hover:bg-accent/50 border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Database className="h-4 w-4 text-blue-400 shrink-0" />
                    <span className="text-sm font-medium truncate">{kb.name}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                    <span>{kb.doc_count} docs</span>
                    <span>{kb.chunk_count} chunks</span>
                    <span>{kb.vector_count} vectors</span>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Detail Panel */}
      <div className="flex-1 flex flex-col">
        {selectedKB ? (
          <>
            {/* Header */}
            <div className="p-6 border-b border-border">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-xl font-semibold">{selectedKB.name}</h2>
                  {selectedKB.description && (
                    <p className="text-sm text-muted-foreground mt-1">
                      {selectedKB.description}
                    </p>
                  )}
                  <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                    <span>Model: {selectedKB.embedding_model}</span>
                    <span>Chunk size: {selectedKB.chunk_size}</span>
                    <span>Overlap: {selectedKB.chunk_overlap}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="gap-1.5"
                  >
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    Upload
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(selectedKB.id)}
                    className="gap-1.5"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.txt,.md,.xlsx,.xls,.csv"
                onChange={handleUpload}
                className="hidden"
              />
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 p-6 border-b border-border">
              {[
                { label: "Documents", value: selectedKB.doc_count, color: "blue" },
                { label: "Chunks", value: selectedKB.chunk_count, color: "purple" },
                { label: "Vectors", value: selectedKB.vector_count, color: "green" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-4 rounded-xl border border-border bg-muted/30"
                >
                  <div className="text-2xl font-bold">{stat.value.toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground mt-1">{stat.label}</div>
                </div>
              ))}
            </div>

            {/* Documents */}
            <div className="flex-1 overflow-y-auto p-6">
              <h3 className="text-sm font-semibold mb-4">
                Documents ({selectedKB.documents.length})
              </h3>
              <div className="space-y-2">
                {selectedKB.documents.map((doc) => {
                  const IconComp = FILE_ICONS[doc.file_type] || File;
                  const statusInfo = STATUS_ICONS[doc.status] || STATUS_ICONS.pending;
                  const StatusIcon = statusInfo.icon;

                  return (
                    <motion.div
                      key={doc.id}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-accent/30 transition-colors group"
                    >
                      <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                        <IconComp className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{doc.filename}</div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                          <span>{formatFileSize(doc.file_size)}</span>
                          <span>{doc.chunk_count} chunks</span>
                          <span>{formatDate(doc.created_at)}</span>
                        </div>
                        {doc.error_message && (
                          <div className="text-xs text-red-400 mt-1">{doc.error_message}</div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusIcon
                          className={`h-4 w-4 ${statusInfo.color} ${
                            doc.status === "processing" ? "animate-spin" : ""
                          }`}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => handleDeleteDoc(doc.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}

                {selectedKB.documents.length === 0 && (
                  <div className="text-center py-12 text-sm text-muted-foreground">
                    <Upload className="h-8 w-8 mx-auto mb-3 opacity-50" />
                    No documents uploaded yet. Click Upload to get started.
                  </div>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Database className="h-12 w-12 mx-auto mb-4 text-muted-foreground/30" />
              <h3 className="text-lg font-medium text-muted-foreground">
                Select a Knowledge Base
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Choose a knowledge base from the left panel to view details
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Create Modal */}
      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center"
            onClick={() => setShowCreate(false)}
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-background border border-border rounded-xl p-6 w-full max-w-md shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-semibold mb-4">Create Knowledge Base</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Name *</label>
                  <Input
                    value={createName}
                    onChange={(e) => setCreateName(e.target.value)}
                    placeholder="e.g., Product Documentation"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Description</label>
                  <Textarea
                    value={createDesc}
                    onChange={(e) => setCreateDesc(e.target.value)}
                    placeholder="Optional description..."
                    rows={3}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-6">
                <Button variant="outline" onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreate} disabled={!createName.trim()}>
                  Create
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
