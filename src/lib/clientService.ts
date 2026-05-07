// src/lib/repository/IRepository.ts (Create this first)
export interface IRepository<T> {
  getAll(): Promise<T[]>;
  getById(id: string): Promise<T | null>;
  create(data: Omit<T, 'id'>): Promise<T>;
  update(id: string, data: Partial<T>): Promise<void>;
  delete(id: string): Promise<void>;
}

// src/lib/clientService.ts
import { db } from './firebase';
import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  DocumentSnapshot,
  Timestamp,
  writeBatch
} from 'firebase/firestore';
import type { Client } from "../types/index";
import type { IRepository as IBaseRepository } from '../lib/repository/IRepository';

// Firebase Repository Implementation
class FirebaseClientRepository implements IRepository<Client> {
  private collectionName = 'clients';

  async getAll(): Promise<Client[]> {
    const q = query(
      collection(db, this.collectionName),
      orderBy('createdAt', 'desc')
    );
    
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Client));
  }

  async getById(id: string): Promise<Client | null> {
    const docRef = doc(db, this.collectionName, id);
    const docSnap = await getDoc(docRef);
    
    if (!docSnap.exists()) return null;
    
    return {
      id: docSnap.id,
      ...docSnap.data()
    } as Client;
  }

  async create(data: Omit<Client, 'id'>): Promise<Client> {
    const docRef = await addDoc(collection(db, this.collectionName), {
      ...data,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now()
    });
    
    return {
      id: docRef.id,
      ...data
    } as Client;
  }

  async update(id: string, data: Partial<Client>): Promise<void> {
    const docRef = doc(db, this.collectionName, id);
    await updateDoc(docRef, {
      ...data,
      updatedAt: Timestamp.now()
    });
  }

  async delete(id: string): Promise<void> {
    const docRef = doc(db, this.collectionName, id);
    await deleteDoc(docRef);
  }
}

// Client-specific repository with additional methods
class ClientRepository extends FirebaseClientRepository {
  // Get clients with pagination
  async getClientsPaginated(
    lastVisible?: DocumentSnapshot,
    pageSize: number = 10
  ): Promise<{ clients: Client[]; lastVisible: DocumentSnapshot | null }> {
    let q = query(
      collection(db, (this as any).collectionName),
 
      orderBy('createdAt', 'desc'),
      limit(pageSize)
    );

    if (lastVisible) {
      q = query(q, startAfter(lastVisible));
    }

    const snapshot = await getDocs(q);
    const lastDoc = snapshot.docs[snapshot.docs.length - 1] || null;
    
    const clients = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Client));

    return { clients, lastVisible: lastDoc };
  }

  // Get clients by status
  async getByStatus(status: string): Promise<Client[]> {
    const q = query(
      collection(db, (this as any).collectionName),
 
      where('status', '==', status),
      orderBy('createdAt', 'desc')
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Client));
  }

  // Search clients
  async search(searchTerm: string): Promise<Client[]> {
    // Note: Firestore doesn't support full-text search natively
    // Consider using Algolia or ElasticSearch for production
    const q = query(
      collection(db, (this as any).collectionName),
 
      where('name', '>=', searchTerm),
      where('name', '<=', searchTerm + '\uf8ff'),
      limit(20)
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as Client));
  }

  // Bulk update clients
  async bulkUpdate(clientIds: string[], data: Partial<Client>): Promise<void> {
    const batch = writeBatch(db);
    
    clientIds.forEach(id => {
      const docRef = doc(db, (this as any).collectionName, id);
 
      batch.update(docRef, {
        ...data,
        updatedAt: Timestamp.now()
      });
    });

    await batch.commit();
  }

  // Get client statistics
  async getStats(): Promise<{
    total: number;
    byStatus: Record<string, number>;
    newThisMonth: number;
  }> {
    const clients = await this.getAll();
    
    const stats = {
      total: clients.length,
      byStatus: {} as Record<string, number>,
      newThisMonth: 0
    };

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    clients.forEach(client => {
      // Count by status
      stats.byStatus[client.status] = (stats.byStatus[client.status] || 0) + 1;
      
      // Count new this month
      // Handle Firestore Timestamp and string date formats
      if (
        client.createdAt &&
        (
          (typeof client.createdAt === 'object' && typeof (client.createdAt as any).toDate === 'function' && (client.createdAt as any).toDate() >= startOfMonth) ||
          (typeof client.createdAt === 'string' && new Date(client.createdAt) >= startOfMonth)
        )
      ) {
        stats.newThisMonth++;
      }
    });

    return stats;
  }
}

// Service class with business logic and caching
class ClientService {
  private repository: ClientRepository;
  private cache: Map<string, { data: any; timestamp: number }>;
  private cacheDuration: number = 5 * 60 * 1000; // 5 minutes

  constructor() {
    this.repository = new ClientRepository();
    this.cache = new Map();
  }

  private getCacheKey(method: string, params?: any): string {
    return `${method}:${JSON.stringify(params)}`;
  }

  private getFromCache(key: string): any | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheDuration) {
      return cached.data;
    }
    this.cache.delete(key);
    return null;
  }

  private setCache(key: string, data: any): void {
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  async getAllClients(useCache: boolean = true): Promise<Client[]> {
    const cacheKey = this.getCacheKey('getAllClients');
    
    if (useCache) {
      const cached = this.getFromCache(cacheKey);
      if (cached) return cached;
    }

    const clients = await this.repository.getAll();
    this.setCache(cacheKey, clients);
    return clients;
  }

  async getClientById(id: string): Promise<Client | null> {
    return this.repository.getById(id);
  }

  async createClient(data: Omit<Client, 'id'>): Promise<Client> {
    // Business logic validation
    if (!data.name || data.name.trim().length === 0) {
      throw new Error('Client name is required');
    }

    if (!data.email || !this.validateEmail(data.email)) {
      throw new Error('Valid email is required');
    }

    const client = await this.repository.create({
      ...data,
      name: data.name.trim(),
      email: data.email.toLowerCase().trim()
    });

    // Invalidate cache
    this.cache.clear();
    
    return client;
  }

  async updateClient(id: string, data: Partial<Client>): Promise<void> {
    if (data.email && !this.validateEmail(data.email)) {
      throw new Error('Invalid email format');
    }

    const sanitizedData = {
      ...data,
      ...(data.name && { name: data.name.trim() }),
      ...(data.email && { email: data.email.toLowerCase().trim() })
    };

    await this.repository.update(id, sanitizedData);
    this.cache.clear();
  }

  async deleteClient(id: string): Promise<void> {
    await this.repository.delete(id);
    this.cache.clear();
  }

  async getClientsPaginated(lastVisible?: DocumentSnapshot, pageSize?: number) {
    return this.repository.getClientsPaginated(lastVisible, pageSize);
  }

  async getClientsByStatus(status: string): Promise<Client[]> {
    return this.repository.getByStatus(status);
  }

  async searchClients(searchTerm: string): Promise<Client[]> {
    return this.repository.search(searchTerm);
  }

  async bulkUpdateClients(clientIds: string[], data: Partial<Client>): Promise<void> {
    await this.repository.bulkUpdate(clientIds, data);
    this.cache.clear();
  }

  async getClientStats() {
    const cacheKey = this.getCacheKey('getStats');
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    const stats = await this.repository.getStats();
    this.setCache(cacheKey, stats);
    return stats;
  }

  private validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}

export const clientService = new ClientService();
export const createClient = clientService.createClient.bind(clientService);
export const updateClient = clientService.updateClient.bind(clientService);
export const deleteClient = clientService.deleteClient.bind(clientService);
export const addClient = clientService.createClient.bind(clientService);