import axios from "axios";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export const api = axios.create({
  baseURL: API_URL,
  headers: {},
});


const TOKEN_KEY = "studio_access_token";
const USER_KEY = "studio_authenticated_user";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
}

export function setAuthToken(token: string) {
  if (typeof window !== "undefined") {
    localStorage.setItem(TOKEN_KEY, token);
  }
}

export function getAuthToken() {
  if (typeof window !== "undefined") {
    return localStorage.getItem(TOKEN_KEY);
  }

  return null;
}

// Store authenticated user information.
export function setAuthUser(user: AuthUser) {
  if (typeof window !== "undefined") {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
}

// Retrieve the current user's ID for account-specific draft storage.
export function getAuthUserId(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  const storedUser = localStorage.getItem(USER_KEY);

  if (!storedUser) {
    return null;
  }

  try {
    const user = JSON.parse(storedUser) as AuthUser;

    if (
      typeof user.id !== "number" ||
      !Number.isSafeInteger(user.id) ||
      user.id <= 0
    ) {
      return null;
    }

    return String(user.id);
  } catch {
    return null;
  }
}

// Clear session information without deleting saved drafts.
export function clearAuthToken() {
  if (typeof window !== "undefined") {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
}

// Automatically attach JWT to protected API requests.
api.interceptors.request.use((config) => {
  const token = getAuthToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Authentication
export interface AuthResponse {
  success: boolean;
  access_token: string;
  token_type: string;
  user: AuthUser;
}

export const authAPI = {
  login: (data: { email: string; password: string }) =>
    api.post<AuthResponse>("/auth/login", data),

  register: (data: {
    name: string;
    email: string;
    password: string;
  }) => api.post<AuthResponse>("/auth/register", data),

  googleLogin: (id_token: string) =>
    api.post<AuthResponse>("/auth/google", { id_token }),

  getMe: () =>
    api.get<{ success: boolean; user: AuthUser }>("/auth/me"),

  logout: () => clearAuthToken(),
};

// ==========================================
// Image generation
// ==========================================

export interface GenerationRequest {
  prompt: string;
  negative_prompt?: string;
  style: string;
  aspect_ratio: "1:1" | "16:9" | "9:16";
  quality: "standard" | "high";
  batch_size: number;
  seed?: number | null;
}

export const generationAPI = {
  generate: (data: GenerationRequest) =>
    api.post("/api/generate", data),
};

// ==========================================
// Generation history
// ==========================================

export interface HistoryImage {
  id: number;
  filename: string;
  url: string;
  width: number | null;
  height: number | null;
}

export interface GenerationHistoryItem {
  id: number;
  prompt: string;
  negative_prompt: string | null;
  provider: string | null;
  model: string | null;
  generation_type: string | null;
  style: string | null;
  aspect_ratio: string | null;
  quality: string | null;
  seed: number | null;
  batch_size: number;
  status: string;
  error_message: string | null;
  parameters: Record<string, unknown> | null;
  created_at: string;
  completed_at: string | null;
  images: HistoryImage[];
}

export interface GenerationHistoryResponse {
  success: boolean;
  total: number;
  history: GenerationHistoryItem[];
}

export interface GenerationHistoryDetailResponse {
  success: boolean;
  history: GenerationHistoryItem;
}

export const historyAPI = {
  getHistory: (params?: {
    limit?: number;
    offset?: number;
  }) =>
    api.get<GenerationHistoryResponse>("/api/history/", { params }),

  getDetails: (id: number) =>
    api.get<GenerationHistoryDetailResponse>(`/api/history/${id}`),
};

// ==========================================
// Gallery
// ==========================================

export interface GalleryImage {
  id: number;
  filename: string;
  url: string;
  prompt: string;
  style: string | null;
  generation_type: string;
  aspect_ratio: string | null;
  width: number | null;
  height: number | null;
  provider: string | null;
  seed: number | null;
  created_at: string;
}

export interface GalleryResponse {
  success: boolean;
  total: number;
  limit: number;
  offset: number;
  images: GalleryImage[];
}

export const galleryAPI = {
  getImages: (params?: {
    search?: string;
    style?: string;
    limit?: number;
    offset?: number;
  }) => api.get<GalleryResponse>("/api/gallery/", { params }),

  getDetails: (id: number) =>
    api.get(`/api/gallery/${id}`),

  deleteImage: (id: number) =>
    api.delete(`/api/gallery/${id}`),

  // Protected image files require an Authorization header.
  getImageBlob: async (url: string) => {
    const response = await api.get(url, {
      responseType: "blob",
    });

    return URL.createObjectURL(response.data);
  },
};

// ==========================================
// Collections
// ==========================================

export interface Collection {
  id: number;
  name: string;
  description: string | null;
  image_count: number;
  created_at: string;
}

export interface CollectionsResponse {
  success: boolean;
  total: number;
  collections: Collection[];
}

export interface CollectionImage extends GalleryImage {}

export interface CollectionDetails {
  id: number;
  name: string;
  description: string | null;
  image_count: number;
  created_at: string;
  images: CollectionImage[];
}

export interface CollectionDetailsResponse {
  success: boolean;
  collection: CollectionDetails;
}

export interface CollectionResponse {
  success: boolean;
  message: string;
  collection: {
    id: number;
    name: string;
    description: string | null;
    created_at?: string;
  };
}

export const collectionsAPI = {
  getCollections: () =>
    api.get<CollectionsResponse>("/api/collections/"),

  getCollection: (id: number) =>
    api.get<CollectionDetailsResponse>(`/api/collections/${id}`),

  createCollection: (data: {
    name: string;
    description?: string;
  }) =>
    api.post<CollectionResponse>("/api/collections/", data),

  updateCollection: (
    id: number,
    data: {
      name?: string;
      description?: string | null;
    }
  ) =>
    api.put<CollectionResponse>(`/api/collections/${id}`, data),

  deleteCollection: (id: number) =>
    api.delete(`/api/collections/${id}`),

  addImage: (collectionId: number, imageId: number) =>
    api.post(
      `/api/collections/${collectionId}/images/${imageId}`
    ),

  removeImage: (collectionId: number, imageId: number) =>
    api.delete(
      `/api/collections/${collectionId}/images/${imageId}`
    ),
};

// ==========================================
// Image-to-image editing
// ==========================================

export const imageEditingAPI = {
  editImage: (data: {
    file: File;
    prompt: string;
    strength: number;
  }) => {
    const formData = new FormData();

    formData.append("file", data.file);
    formData.append("prompt", data.prompt);
    formData.append("strength", String(data.strength));

    return api.post("/api/edit/image-to-image", formData);
  },
};

// ==========================================
// API error handling
// ==========================================

export function getApiErrorMessage(
  error: any,
  fallback = "Something went wrong. Please try again."
): string {
  const detail = error?.response?.data?.detail;

  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => item?.msg || "Invalid input")
      .join(", ");
  }

  if (detail && typeof detail === "object") {
    return detail.msg || detail.message || fallback;
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
}

// ==========================================
// Background removal
// ==========================================

export const backgroundRemovalAPI = {
  removeBackground: (file: File) => {
    const formData = new FormData();

    formData.append("file", file);

    return api.post("/api/edit/remove-background", formData);
  },
};

// ==========================================
// Inpainting
// ==========================================

export const inpaintingAPI = {
  inpaint: (data: {
    image: File;
    mask: File;
    prompt: string;
  }) => {
    const formData = new FormData();

    formData.append("image", data.image);
    formData.append("mask", data.mask);
    formData.append("prompt", data.prompt);

    return api.post("/api/edit/inpaint", formData);
  },
};
