import { db } from './firebase';
import { 
  collection, 
  doc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  query,
  where,
  orderBy,
  Timestamp,
  getDoc,
  writeBatch,
  serverTimestamp,
  onSnapshot
} from 'firebase/firestore';
import { Note } from '../types';

// Optimistic update manager
class OptimisticUpdateManager<T> {
  private pendingUpdates: Map<string, {
    type: 'create' | 'update' | 'delete';
    data: any;
    originalData?: T;
    timestamp: number;
    retryCount: number;
  }>;
  private rollbackHandlers: Map<string, () => void>;
  private maxRetries: number = 3;

  constructor() {
    this.pendingUpdates = new Map();
    this.rollbackHandlers = new Map();
  }

  async performOptimisticUpdate(
    id: string,
    updateType: 'create' | 'update' | 'delete',
    optimisticData: any,
    serverOperation: () => Promise<any>,
    rollback: () => void,
    originalData?: T
  ): Promise<void> {
    // Record the pending update
    this.pendingUpdates.set(id, {
      type: updateType,
      data: optimisticData,
      originalData,
      timestamp: Date.now(),
      retryCount: 0
    });

    // Register rollback handler
    this.rollbackHandlers.set(id, rollback);

    try {
      // Attempt server operation
      await serverOperation();
      
      // Success - remove from pending
      this.pendingUpdates.delete(id);
      this.rollbackHandlers.delete(id);
    } catch (error) {
      // Handle failure
      await this.handleUpdateFailure(id, error);
    }
  }

  private async handleUpdateFailure(id: string, error: any): Promise<void> {
    const pending = this.pendingUpdates.get(id);
    if (!pending) return;

    // Retry logic
    if (pending.retryCount < this.maxRetries) {
      pending.retryCount++;
      
      // Exponential backoff
      const delay = Math.pow(2, pending.retryCount) * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
      
      // Retry the operation (you'd need to re-attempt the server operation here)
      console.log(`Retrying operation ${id}, attempt ${pending.retryCount}`);
    } else {
      // Max retries reached - perform rollback
      this.rollback(id);
    }
  }

  rollback(id: string): void {
    const handler = this.rollbackHandlers.get(id);
    if (handler) {
      handler();
      this.pendingUpdates.delete(id);
      this.rollbackHandlers.delete(id);
    }
  }

  rollbackAll(): void {
    this.rollbackHandlers.forEach((handler, id) => {
      handler();
    });
    this.pendingUpdates.clear();
    this.rollbackHandlers.clear();
  }

  getPendingUpdate(id: string): any {
    return this.pendingUpdates.get(id)?.data;
  }

  isUpdatePending(id: string): boolean {
    return this.pendingUpdates.has(id);
  }
}

// Note service with optimistic updates and real-time syncclass NoteService {
  private collectionName = 'notes';
  private optimisticManager: OptimisticUpdateManager<Note>;
  private subscribers: Map<string, Set<(notes: Note[]) => void>>;

  constructor() {
    this.optimisticManager = new OptimisticUpdateManager<Note>();
    this.subscribers = new Map();
  }

  // Subscribe to real-time updates for a client's notes
  subscribeToClientNotes(
    clientId: string, 
    callback: (notes: Note[]) => void
  ): () => void {
    const q = query(
      collection(db, this.collectionName),
      where('clientId', '==', clientId),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notes = snapshot.docs.map(doc => {
        const data = doc.data();
        const note = {
          id: doc.id,
          ...data
        } as Note;

        // Apply any pending optimistic updates
        const pendingUpdate = this.optimisticManager.getPendingUpdate(doc.id);
        return pendingUpdate ? { ...note, ...pendingUpdate } : note;
      });

      callback(notes);
    });

    // Store subscriber
    if (!this.subscribers.has(clientId)) {
      this.subscribers.set(clientId, new Set());
    }
    this.subscribers.get(clientId)!.add(callback);

    // Return unsubscribe function
    return () => {
      unsubscribe();
      const clientSubscribers = this.subscribers.get(clientId);
      if (clientSubscribers) {
        clientSubscribers.delete(callback);
      }
    };
  }

  // Get all notes with optimistic updates
  async getNotes(clientId: string): Promise<Note[]> {
    const q = query(
      collection(db, this.collectionName),
      where('clientId', '==', clientId),
      orderBy('createdAt', 'asc')
    );

    const snapshot = await getDocs(q);
    const notes = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Note));

    // Merge with pending optimistic updates
    return notes.map(note => {
      const pendingUpdate = this.optimisticManager.getPendingUpdate(note.id);
      return pendingUpdate ? { ...note, ...pendingUpdate } : note;
    });
  }

  // Create note with optimistic update
  async createNoteOptimistic(noteData: Omit<Note, 'id'>, tempId: string): Promise<Note> {
    const optimisticNote: Note = {
      id: tempId,
      ...noteData,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
      _isOptimistic: true // Flag to identify optimistic records
    };

    // Rollback function in case of failure
    const rollback = () => {
      // Notify subscribers to remove this note
      this.notifySubscribers(noteData.clientId);
    };

    // Perform optimistic update
    await this.optimisticManager.performOptimisticUpdate(
      tempId,
      'create',
      optimisticNote,
      async () => {
        // Actual server operation
        const docRef = await addDoc(collection(db, this.collectionName), {
          ...noteData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });

        // Return real ID for replacement
        return docRef.id;
      },
      rollback
    );

    // Notify subscribers immediately with optimistic data
    this.notifySubscribers(noteData.clientId);

    return optimisticNote;
  }

  // Update note with optimistic update
  async updateNoteOptimistic(
    noteId: string, 
    clientId: string, 
    updates: Partial<Note>
  ): Promise<void> {
    const originalNote = await this.getCurrentNote(noteId);
    
    const rollback = () => {
      // Notify subscribers to revert to original state
      this.notifySubscribers(clientId);
    };

    await this.optimisticManager.performOptimisticUpdate(
      noteId,
      'update',
      { ...originalNote, ...updates },
      async () => {
        const docRef = doc(db, this.collectionName, noteId);
        await updateDoc(docRef, {
          ...updates,
          updatedAt: serverTimestamp()
        });
      },
      rollback,
      originalNote
    );

    // Notify subscribers immediately with optimistic data
    this.notifySubscribers(clientId);
  }

  // Delete note with optimistic update
  async deleteNoteOptimistic(noteId: string, clientId: string): Promise<void> {
    const rollback = () => {
      // Notify subscribers to restore the note
      this.notifySubscribers(clientId);
    };

    await this.optimisticManager.performOptimisticUpdate(
      noteId,
      'delete',
      null,
      async () => {
        const docRef = doc(db, this.collectionName, noteId);
        await deleteDoc(docRef);
      },
      rollback
    );

    // Notify subscribers immediately about deletion
    this.notifySubscribers(clientId);
  }

  // Batch create notes with optimistic updates
  async batchCreateNotesOptimistic(notes: Array<{ data: Omit<Note, 'id'>; tempId: string }>): Promise<void> {
    const batch = writeBatch(db);
    const optimisticNotes: Note[] = [];

    // Prepare batch and optimistic data
    notes.forEach(({ data, tempId }) => {
      const docRef = doc(collection(db, this.collectionName));
      batch.set(docRef, {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      optimisticNotes.push({
        id: tempId,
        ...data,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        _isOptimistic: true
      });
    });

    const clientId = notes[0]?.data.clientId;

    const rollback = () => {
      if (clientId) {
        this.notifySubscribers(clientId);
      }
    };

    // Perform optimistic batch update
    await this.optimisticManager.performOptimisticUpdate(
      `batch-${Date.now()}`,
      'create',
      optimisticNotes,
      async () => {
        await batch.commit();
      },
      rollback
    );

    // Notify subscribers
    if (clientId) {
      this.notifySubscribers(clientId);
    }
  }

  // Undo last operation
  async undoLastOperation(noteId: string): Promise<void> {
    this.optimisticManager.rollback(noteId);
  }

  // Get note with conflict resolution
  async getNoteWithConflictResolution(noteId: string): Promise<Note | null> {
    const docRef = doc(db, this.collectionName, noteId);
    const docSnap = await getDoc(docRef);
    
    if (!docSnap.exists()) return null;

    const serverNote = {
      id: docSnap.id,
      ...docSnap.data()
    } as Note;

    // Check for pending local updates
    const pendingUpdate = this.optimisticManager.getPendingUpdate(noteId);
    
    if (pendingUpdate && pendingUpdate.originalData) {
      // Detect conflict: server version differs from our original
      if (serverNote.updatedAt && pendingUpdate.originalData.updatedAt) {
        const serverTime = serverNote.updatedAt.toDate().getTime();
        const originalTime = pendingUpdate.originalData.updatedAt.toDate().getTime();
        
        if (serverTime > originalTime) {
          // Conflict detected - use conflict resolution strategy
          return this.resolveConflict(serverNote, pendingUpdate.data);
        }
      }
    }

    return serverNote;
  }

  private resolveConflict(serverNote: Note, localNote: Note): Note {
    // Implement your conflict resolution strategy here
    // For example: merge fields, use server version, use local version, or prompt user
    
    // Simple strategy: Use server version for content, keep local for UI state
    return {
      ...serverNote,
      _hasConflict: true,
      _localVersion: localNote,
      _resolved: false
    };
  }

  // Retry failed operations
  async retryFailedOperations(clientId?: string): Promise<void> {
    // Get all pending updates
    const pendingIds = Array.from(this.optimisticManager['pendingUpdates'].keys())
      .filter(id => clientId ? id.includes(clientId) : true);

    for (const id of pendingIds) {
      const pending = this.optimisticManager['pendingUpdates'].get(id);
      if (!pending) continue;

      // Retry based on operation type
      try {
        switch (pending.type) {
          case 'create':
            await addDoc(collection(db, this.collectionName), pending.data);
            break;
          case 'update':
            const updateRef = doc(db, this.collectionName, id);
            await updateDoc(updateRef, pending.data);
            break;
          case 'delete':
            const deleteRef = doc(db, this.collectionName, id);
            await deleteDoc(deleteRef);
            break;
        }
        
        // Success - remove from pending
        this.optimisticManager['pendingUpdates'].delete(id);
      } catch (error) {
        console.error(`Failed to retry operation ${id}:`, error);
      }
    }

    // Notify subscribers
    if (clientId) {
      this.notifySubscribers(clientId);
    }
  }

  private async getCurrentNote(noteId: string): Promise<Note | undefined> {
    const docRef = doc(db, this.collectionName, noteId);
    const docSnap = await getDoc(docRef);
    
    if (!docSnap.exists()) return undefined;
    
    return {
      id: docSnap.id,
      ...docSnap.data()
    } as Note;
  }

  private notifySubscribers(clientId: string): void {
    const clientSubscribers = this.subscribers.get(clientId);
    if (clientSubscribers) {
      // Trigger refresh for all subscribers
      this.getNotes(clientId).then(notes => {
        clientSubscribers.forEach(callback => callback(notes));
      });
    }
  }

  // Clean up optimistic updates older than 30 seconds
  startCleanupInterval(): void {
    setInterval(() => {
      const now = Date.now();
      const pendingUpdates = this.optimisticManager['pendingUpdates'];
      
      pendingUpdates.forEach((update, id) => {
        if (now - update.timestamp > 30000) {
          // Rollback stale updates
          this.undoLastOperation(id);
        }
      });
    }, 10000); // Check every 10 seconds
  }
}

export const noteService = new NoteService();