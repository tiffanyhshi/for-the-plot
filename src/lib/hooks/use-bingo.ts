"use client";

import { useQuery, useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { handleApiResponse } from "@/lib/utils";
import { authFetch } from "@/lib/auth-fetch";

// Types
export interface BingoImage {
  id: string;
  url: string;
  alt: string | null;
  width: number | null;
  height: number | null;
}

export interface BingoCellImage {
  id: string;
  url: string;
  thumbnailUrl?: string | null;
  objectKey?: string | null;
  alt: string | null;
  kind: string;
  createdAt: string;
}

export interface BingoCell {
  id: string;
  index: number;
  label: string;
  description: string | null;
  image: BingoImage | null;
  completedAt: string | null;
  completionNote: string | null;
  progressImages: BingoCellImage[];
}

export interface BingoCard {
  id: string;
  title: string;
  theme: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  cells: BingoCell[];
}

// API Functions
export async function fetchActiveCard(): Promise<BingoCard> {
  const response = await authFetch("/api/v1/bingo/cards/active");
  const data = await handleApiResponse<{ card: BingoCard }>(response);
  return data.card;
}

/** Warm cache before navigating to /your-bingo (e.g. tab hover). */
export function prefetchActiveCard(queryClient: QueryClient) {
  return queryClient.prefetchQuery({
    queryKey: ["bingo", "active-card"],
    queryFn: fetchActiveCard,
  });
}

async function updateCard(cardId: string, updates: { title?: string }) {
  const response = await authFetch(`/api/v1/bingo/cards/${cardId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  if (!response.ok) {
    throw new Error("Failed to update card");
  }
  return response.json();
}

async function updateCell(
  cellId: string,
  updates: {
    label?: string;
    description?: string;
    imageId?: string | null;
    completedAt?: string | null;
    completionNote?: string | null;
  },
) {
  const response = await authFetch(`/api/v1/bingo/cells/${cellId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Failed to update cell" }));
    throw new Error(error.error || "Failed to update cell");
  }
  return response.json();
}

async function createImage(data: { url: string; alt?: string; width?: number; height?: number }) {
  const response = await authFetch("/api/v1/bingo/images", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    throw new Error("Failed to create image");
  }
  return response.json();
}

async function createCellImage(
  cellId: string,
  data: {
    url: string;
    objectKey?: string;
    thumbnailUrl?: string;
    alt?: string;
    kind?: string;
  },
) {
  const response = await authFetch(`/api/v1/bingo/cells/${cellId}/images`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: "Failed to upload image" }));
    throw new Error(error.error || "Failed to upload image");
  }
  return response.json();
}

async function deleteCellImage(cellId: string, imageId: string) {
  const response = await authFetch(`/api/v1/bingo/cells/${cellId}/images/${imageId}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    throw new Error("Failed to delete cell image");
  }
  return response.json();
}

// React Hooks
export function useActiveCard() {
  return useQuery({
    queryKey: ["bingo", "active-card"],
    queryFn: fetchActiveCard,
  });
}

export function useUpdateCard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ cardId, updates }: { cardId: string; updates: { title?: string } }) =>
      updateCard(cardId, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bingo", "active-card"] });
    },
  });
}

export function useUpdateCell() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      cellId,
      updates,
    }: {
      cellId: string;
      updates: {
        label?: string;
        description?: string;
        imageId?: string | null;
        completedAt?: string | null;
        completionNote?: string | null;
      };
    }) => updateCell(cellId, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bingo", "active-card"] });
    },
    onError: (error: Error) => {
      // Error message is already user-friendly from the API
      // Will be caught and displayed by the component
      throw error;
    },
  });
}

export function useCreateImage() {
  return useMutation({
    mutationFn: (data: { url: string; alt?: string; width?: number; height?: number }) =>
      createImage(data),
  });
}

export function useCreateCellImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      cellId,
      data,
    }: {
      cellId: string;
      data: { url: string; alt?: string; kind?: string };
    }) => createCellImage(cellId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bingo", "active-card"] });
    },
  });
}

export function useDeleteCellImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ cellId, imageId }: { cellId: string; imageId: string }) =>
      deleteCellImage(cellId, imageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bingo", "active-card"] });
    },
  });
}
