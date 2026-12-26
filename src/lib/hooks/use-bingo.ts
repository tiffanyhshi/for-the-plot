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
  year: number;
  title: string;
  theme: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
  hasStarted?: boolean;
  cells: BingoCell[];
}

export interface PreviousBingoBoard {
  id: string;
  year: number;
  title: string;
  createdAt: string;
  updatedAt: string;
  filledCells: number;
  completedCells: number;
  totalGoals: number;
}

export interface PreviousBoardsResponse {
  activeYear: number;
  boards: PreviousBingoBoard[];
}

// API Functions
export async function fetchActiveCard(): Promise<BingoCard> {
  const response = await authFetch("/api/v1/bingo/cards/active");
  const data = await handleApiResponse<{ card: BingoCard }>(response);
  return data.card;
}

export async function fetchPreviousCards(): Promise<PreviousBoardsResponse> {
  const response = await authFetch("/api/v1/bingo/cards/previous");
  return handleApiResponse<PreviousBoardsResponse>(response);
}

export async function startBoard(year: number): Promise<BingoCard> {
  const response = await authFetch(`/api/v1/bingo/cards/year/${year}`, { method: "POST" });
  const data = await handleApiResponse<{ card: BingoCard }>(response);
  return data.card;
}

/** Resolves to null when the user has no board for that year. */
export async function fetchBoard(year: number): Promise<BingoCard | null> {
  const response = await authFetch(`/api/v1/bingo/cards/year/${year}`);
  if (response.status === 404) return null;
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

export function prefetchPreviousCards(queryClient: QueryClient) {
  return queryClient.prefetchQuery({
    queryKey: ["bingo", "previous-cards"],
    queryFn: fetchPreviousCards,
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
export function useActiveCard(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["bingo", "active-card"],
    queryFn: fetchActiveCard,
    enabled: options?.enabled !== false,
  });
}

export function usePreviousCards(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["bingo", "previous-cards"],
    queryFn: fetchPreviousCards,
    enabled: options?.enabled !== false,
  });
}

export function useBoard(year: number, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["bingo", "board", year],
    queryFn: () => fetchBoard(year),
    enabled: options?.enabled !== false,
  });
}

export function useStartBoard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: startBoard,
    onSuccess: (card) => {
      queryClient.setQueryData(["bingo", "board", card.year], card);
      queryClient.invalidateQueries({ queryKey: ["bingo"] });
    },
  });
}

export function useUpdateCard() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ cardId, updates }: { cardId: string; updates: { title?: string } }) =>
      updateCard(cardId, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bingo"] });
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
      queryClient.invalidateQueries({ queryKey: ["bingo"] });
      queryClient.invalidateQueries({ queryKey: ["feed"] });
      queryClient.invalidateQueries({ queryKey: ["userFeed"] });
    },
    onError: (error: Error) => {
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
      queryClient.invalidateQueries({ queryKey: ["bingo"] });
    },
  });
}

export function useDeleteCellImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ cellId, imageId }: { cellId: string; imageId: string }) =>
      deleteCellImage(cellId, imageId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bingo"] });
    },
  });
}
