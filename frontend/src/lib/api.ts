const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem("token", token);
    } else {
      localStorage.removeItem("token");
    }
  }

  getToken(): string | null {
    if (this.token) return this.token;
    if (typeof window !== "undefined") {
      this.token = localStorage.getItem("token");
    }
    return this.token;
  }

  private async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      ...((options.headers as Record<string, string>) || {}),
    };

    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    if (!(options.body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
    }

    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });

    if (res.status === 401) {
      this.setToken(null);
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
      throw new Error("Unauthorized");
    }

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || "Request failed");
    }

    if (res.status === 204) return undefined as T;
    return res.json();
  }

  // Auth
  async register(data: { email: string; username: string; password: string; display_name?: string }) {
    return this.request<{ access_token: string; user: any }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async login(data: { username: string; password: string }) {
    return this.request<{ access_token: string; user: any }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getMe() {
    return this.request<any>("/api/auth/me");
  }

  // Conversations
  async getConversations(params?: { skip?: number; limit?: number; search?: string }) {
    const qs = new URLSearchParams();
    if (params?.skip) qs.set("skip", String(params.skip));
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.search) qs.set("search", params.search);
    return this.request<any[]>(`/api/chat/conversations?${qs}`);
  }

  async getConversation(id: string) {
    return this.request<any>(`/api/chat/conversations/${id}`);
  }

  async updateConversation(id: string, data: { title?: string; model_id?: string; kb_id?: string; system_prompt?: string }) {
    return this.request<any>(`/api/chat/conversations/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deleteConversation(id: string) {
    return this.request<void>(`/api/chat/conversations/${id}`, { method: "DELETE" });
  }

  // Chat
  async chat(data: {
    conversation_id?: string;
    message: string;
    model_id?: string;
    kb_id?: string;
    system_prompt?: string;
    stream?: boolean;
  }) {
    return this.request<{ content: string; conversation_id: string }>("/api/chat/completions", {
      method: "POST",
      body: JSON.stringify({ ...data, stream: false }),
    });
  }

  async chatStream(data: {
    conversation_id?: string;
    message: string;
    model_id?: string;
    kb_id?: string;
    system_prompt?: string;
  }): Promise<ReadableStream> {
    const token = this.getToken();
    const res = await fetch(`${API_BASE}/api/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ ...data, stream: true }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || "Stream request failed");
    }

    return res.body!;
  }

  // Knowledge Bases
  async getKnowledgeBases() {
    return this.request<any[]>("/api/knowledge-bases");
  }

  async getKnowledgeBase(id: string) {
    return this.request<any>(`/api/knowledge-bases/${id}`);
  }

  async createKnowledgeBase(data: { name: string; description?: string; embedding_model?: string; chunk_size?: number; chunk_overlap?: number }) {
    return this.request<any>("/api/knowledge-bases", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateKnowledgeBase(id: string, data: { name?: string; description?: string; chunk_size?: number; chunk_overlap?: number }) {
    return this.request<any>(`/api/knowledge-bases/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deleteKnowledgeBase(id: string) {
    return this.request<void>(`/api/knowledge-bases/${id}`, { method: "DELETE" });
  }

  async uploadDocument(kbId: string, file: File) {
    const formData = new FormData();
    formData.append("file", file);
    return this.request<any>(`/api/knowledge-bases/${kbId}/documents`, {
      method: "POST",
      body: formData,
    });
  }

  async deleteDocument(kbId: string, docId: string) {
    return this.request<void>(`/api/knowledge-bases/${kbId}/documents/${docId}`, {
      method: "DELETE",
    });
  }

  // Models
  async getModels() {
    return this.request<any[]>("/api/models");
  }

  async createModel(data: any) {
    return this.request<any>("/api/models", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateModel(id: string, data: any) {
    return this.request<any>(`/api/models/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deleteModel(id: string) {
    return this.request<void>(`/api/models/${id}`, { method: "DELETE" });
  }

  // Prompts
  async getPrompts(category?: string) {
    const qs = category ? `?category=${category}` : "";
    return this.request<any[]>(`/api/prompts${qs}`);
  }

  async createPrompt(data: any) {
    return this.request<any>("/api/prompts", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updatePrompt(id: string, data: any) {
    return this.request<any>(`/api/prompts/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deletePrompt(id: string) {
    return this.request<void>(`/api/prompts/${id}`, { method: "DELETE" });
  }

  // Users (admin)
  async getUsers() {
    return this.request<any[]>("/api/users");
  }

  async updateUserRole(userId: string, role: string) {
    return this.request<any>(`/api/users/${userId}/role?role=${role}`, { method: "PUT" });
  }

  async toggleUserActive(userId: string) {
    return this.request<any>(`/api/users/${userId}/toggle-active`, { method: "PUT" });
  }

  async deleteUser(userId: string) {
    return this.request<void>(`/api/users/${userId}`, { method: "DELETE" });
  }
}

export const api = new ApiClient();
