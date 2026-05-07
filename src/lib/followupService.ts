// src/lib/followupService.ts
import { db } from './firebase';
import {
  collection, doc, getDocs, addDoc, updateDoc, deleteDoc,
  query, orderBy, Timestamp
} from 'firebase/firestore';
import type { Followup } from '../types';

class FollowupService {
  private col = 'followups';

  async getAllFollowups(): Promise<Followup[]> {
    const q = query(collection(db, this.col), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Followup));
  }

  async createFollowup(data: Omit<Followup, 'id' | 'createdAt' | 'updatedAt'>): Promise<Followup> {
    const ref = await addDoc(collection(db, this.col), {
      ...data,
      organizationId: data.organizationId || 'default',
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    return { id: ref.id, ...data } as Followup;
  }

  async updateFollowup(id: string, data: Partial<Followup>): Promise<void> {
    await updateDoc(doc(db, this.col, id), { ...data, updatedAt: Timestamp.now() });
  }

  async deleteFollowup(id: string): Promise<void> {
    await deleteDoc(doc(db, this.col, id));
  }
}

export const followupService = new FollowupService();