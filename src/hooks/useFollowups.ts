// src/hooks/useFollowups.ts
import { useState, useEffect, useCallback } from 'react';
import { followupService } from '../lib/followupService';
import type { Followup } from '../types';

export function useFollowups(clientId?: string) {
  const [followups, setFollowups] = useState<Followup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({
    total: 0,
    overdue: 0,
    completed: 0,
    upcomingToday: 0
  });

  const loadFollowups = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await followupService.getAllFollowups(clientId);
      setFollowups(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  const loadStats = useCallback(async () => {
    try {
      const followupStats = await followupService.getFollowupStats();
      setStats(followupStats);
    } catch (err: any) {
      console.error('Failed to load stats:', err);
    }
  }, []);

  const createFollowup = useCallback(async (data: Omit<Followup, 'id'>) => {
    try {
      setError(null);
      const newFollowup = await followupService.createFollowup(data);
      setFollowups(prev => [...prev, newFollowup]);
      await loadStats();
      return newFollowup;
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  }, [loadStats]);

  const updateFollowup = useCallback(async (id: string, data: Partial<Followup>) => {
    try {
      setError(null);
      await followupService.updateFollowup(id, data);
      setFollowups(prev => prev.map(followup => 
        followup.id === id ? { ...followup, ...data } : followup
      ));
      await loadStats();
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  }, [loadStats]);

  const deleteFollowup = useCallback(async (id: string) => {
    try {
      setError(null);
      await followupService.deleteFollowup(id);
      setFollowups(prev => prev.filter(followup => followup.id !== id));
      await loadStats();
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  }, [loadStats]);

  useEffect(() => {
    loadFollowups();
    loadStats();
  }, [loadFollowups, loadStats]);

  // Prefetch common queries for better performance
  useEffect(() => {
    followupService.prefetchCommonQueries();
  }, []);

  return {
    followups,
    loading,
    error,
    stats,
    createFollowup,
    updateFollowup,
    deleteFollowup,
    reload: loadFollowups
  };
}