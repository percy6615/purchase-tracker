// src/hooks/usePurchases.js — React Query hooks
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../context/AuthContext';

// ── Items ─────────────────────────────────────────────────────────────

export function useSearchItems(q) {
  return useQuery({
    queryKey: ['items', 'search', q],
    queryFn:  () => api.get('/items/search', { params: { q } }).then(r => r.data),
    enabled:  !!q && q.length >= 1,
    staleTime: 30_000,
  });
}

export function useDeleteItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: itemId => api.delete(`/items/${itemId}`).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchases'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
    },
  });
}

// ── Purchases ─────────────────────────────────────────────────────────

export function useAddPurchase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: data => api.post('/purchases', data).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchases'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
    },
  });
}

export function usePurchases(filters = {}) {
  return useQuery({
    queryKey: ['purchases', filters],
    queryFn:  () => api.get('/purchases', { params: filters }).then(r => r.data),
  });
}

export function useAllPurchases() {
  return useQuery({
    queryKey: ['purchases', 'all'],
    queryFn:  () => api.get('/purchases', { params: { limit: 200 } }).then(r => r.data),
  });
}

export function useDepleteItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: itemId => api.patch(`/purchases/item/${itemId}/deplete-all`).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['analytics'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
    },
  });
}

export function useDeletePurchase() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: purchaseId => api.delete(`/purchases/${purchaseId}`).then(r => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchases'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
    },
  });
}

// ── Analytics ─────────────────────────────────────────────────────────

export function useAnalyticsSummary() {
  return useQuery({
    queryKey: ['analytics', 'summary'],
    queryFn:  () => api.get('/analytics/summary').then(r => r.data),
    staleTime: 60_000,
  });
}

export function useInventory() {
  return useQuery({
    queryKey: ['inventory'],
    queryFn:  () => api.get('/analytics/inventory').then(r => r.data),
    staleTime: 30_000,
  });
}