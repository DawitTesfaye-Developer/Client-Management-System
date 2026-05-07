// src/hooks/useClients.ts
import { useState, useEffect, useCallback } from "react";
import { clientService } from "../lib/clientService";
import type { Client, ClientStatus } from "../types";

export function useClients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastVisible, setLastVisible] = useState<any>(null);
  const [hasMore, setHasMore] = useState(true);

  // Load initial clients
  const loadClients = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await clientService.getClientsPaginated(undefined, 20);
      setClients(result.clients);
      setLastVisible(result.lastVisible);
      setHasMore(!!result.lastVisible);
    } catch (err: any) {
      setError(err.message);
      console.error("Failed to load clients:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load more clients for pagination
  const loadMoreClients = useCallback(async () => {
    if (!lastVisible || !hasMore) return;

    try {
      const result = await clientService.getClientsPaginated(lastVisible, 20);
      setClients(prev => [...prev, ...result.clients]);
      setLastVisible(result.lastVisible);
      setHasMore(!!result.lastVisible);
    } catch (err: any) {
      console.error("Failed to load more clients:", err);
    }
  }, [lastVisible, hasMore]);

  // Create client
  const createClient = useCallback(async (clientData: Omit<Client, "id">) => {
    try {
      setError(null);
      const newClient = await clientService.createClient(clientData);
      setClients(prev => [newClient, ...prev]);
      return newClient;
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Update client
  const updateClient = useCallback(async (id: string, data: Partial<Client>) => {
    try {
      setError(null);
      await clientService.updateClient(id, data);
      setClients(prev =>
        prev.map(client =>
          client.id === id ? { ...client, ...data } : client
        )
      );
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Delete client
  const deleteClient = useCallback(async (id: string) => {
    try {
      setError(null);
      await clientService.deleteClient(id);
      setClients(prev => prev.filter(client => client.id !== id));
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  }, []);

  // Search clients
  const searchClients = useCallback(async (searchTerm: string) => {
    try {
      setLoading(true);
      setError(null);
      
      if (!searchTerm.trim()) {
        await loadClients();
        return;
      }
      
      const results = await clientService.searchClients(searchTerm);
      setClients(results);
      setHasMore(false); // Search results are not paginated
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [loadClients]);

  // Filter by status
  const getClientsByStatus = useCallback(async (status: string) => {
    try {
      setLoading(true);
      setError(null);
      
      const filteredClients = await clientService.getClientsByStatus(status);
      setClients(filteredClients);
      setHasMore(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Bulk update clients
  const bulkUpdateClients = useCallback(
    async (clientIds: string[], data: Partial<Client>) => {
      try {
        setError(null);
        await clientService.bulkUpdateClients(clientIds, data);
        setClients(prev =>
          prev.map(client =>
            clientIds.includes(client.id) ? { ...client, ...data } : client
          )
        );
      } catch (err: any) {
        setError(err.message);
        throw err;
      }
    },
    []
  );

  // Load clients on mount
  useEffect(() => {
    loadClients();
  }, [loadClients]);

  return {
    clients,
    loading,
    error,
    hasMore,
    createClient,
    updateClient,
    deleteClient,
    loadMoreClients,
    searchClients,
    getClientsByStatus,
    bulkUpdateClients,
    reload: loadClients,
  };
}