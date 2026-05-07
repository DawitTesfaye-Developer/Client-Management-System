// src/hooks/useNotes.ts
import { useState, useEffect, useCallback } from 'react';
import { noteService } from '../lib/noteService';
import type { Note } from '../types';

export function useNotes(clientId: string) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingUpdates, setPendingUpdates] = useState<Set<string>>(new Set());

  // Subscribe to real-time updates
  useEffect(() => {
    const unsubscribe = noteService.subscribeToClientNotes(clientId, (updatedNotes) => {
      setNotes(updatedNotes);
      setLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, [clientId]);

  // Create note with optimistic update
  const addNote = useCallback(async (content: string, authorId: string) => {
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      setError(null);
      setPendingUpdates(prev => new Set(prev).add(tempId));

      await noteService.createNoteOptimistic(
        {
          content,
          clientId,
          authorId,
          createdAt: new Date() as any,
          updatedAt: new Date() as any
        },
        tempId
      );

      // UI updates automatically via subscription
    } catch (err: any) {
      setError(err.message);
      // Rollback happens automatically
    } finally {
      setPendingUpdates(prev => {
        const newSet = new Set(prev);
        newSet.delete(tempId);
        return newSet;
      });
    }
  }, [clientId]);

  // Update note with optimistic update
  const updateNote = useCallback(async (noteId: string, content: string) => {
    try {
      setError(null);
      setPendingUpdates(prev => new Set(prev).add(noteId));

      await noteService.updateNoteOptimistic(noteId, clientId, { content });
      
      // UI updates automatically via subscription
    } catch (err: any) {
      setError(err.message);
    } finally {
      setPendingUpdates(prev => {
        const newSet = new Set(prev);
        newSet.delete(noteId);
        return newSet;
      });
    }
  }, [clientId]);

  // Delete note with optimistic update
  const deleteNote = useCallback(async (noteId: string) => {
    try {
      setError(null);
      setPendingUpdates(prev => new Set(prev).add(noteId));

      await noteService.deleteNoteOptimistic(noteId, clientId);
      
      // UI updates automatically via subscription
    } catch (err: any) {
      setError(err.message);
    } finally {
      setPendingUpdates(prev => {
        const newSet = new Set(prev);
        newSet.delete(noteId);
        return newSet;
      });
    }
  }, [clientId]);

  // Undo last operation
  const undoLastOperation = useCallback(async (noteId: string) => {
    await noteService.undoLastOperation(noteId);
    // UI will update via subscription
  }, []);

  // Check for conflicts
  const checkForConflicts = useCallback(async (noteId: string) => {
    const note = await noteService.getNoteWithConflictResolution(noteId);
    if (note && note._hasConflict) {
      return {
        serverVersion: note,
        localVersion: note._localVersion
      };
    }
    return null;
  }, []);

  // Retry failed operations
  const retryFailedOperations = useCallback(async () => {
    await noteService.retryFailedOperations(clientId);
  }, [clientId]);

  return {
    notes,
    loading,
    error,
    pendingUpdates,
    addNote,
    updateNote,
    deleteNote,
    undoLastOperation,
    checkForConflicts,
    retryFailedOperations
  };
}