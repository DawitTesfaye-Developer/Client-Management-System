// src/lib/invoiceService.ts
import { db } from './firebase';
import {
  collection, doc, getDocs, addDoc, updateDoc, deleteDoc,
  query, orderBy, Timestamp
} from 'firebase/firestore';
import type { Invoice } from '../types';

class InvoiceService {
  private col = 'invoices';

  async getAllInvoices(): Promise<Invoice[]> {
    const q = query(collection(db, this.col), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Invoice));
  }

  async createInvoice(data: Omit<Invoice, 'id' | 'createdAt' | 'updatedAt'>): Promise<Invoice> {
    const ref = await addDoc(collection(db, this.col), {
      ...data,
      organizationId: data.organizationId || 'default',
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    return { id: ref.id, ...data } as Invoice;
  }

  async updateInvoice(id: string, data: Partial<Invoice>): Promise<void> {
    await updateDoc(doc(db, this.col, id), { ...data, updatedAt: Timestamp.now() });
  }

  async deleteInvoice(id: string): Promise<void> {
    await deleteDoc(doc(db, this.col, id));
  }
}

export const invoiceService = new InvoiceService();