// src/types/index.ts
import { Timestamp } from 'firebase/firestore';

export type ClientStatus = 'active' | 'inactive' | 'pipeline' | 'churned';
export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
export type FollowupStatus = 'pending' | 'done' | 'snoozed';
export type Priority      = 'low' | 'medium' | 'high' | 'urgent';
export type UserRole      = 'owner' | 'admin' | 'member' | 'viewer';

export interface Client {
  id: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  website?: string;
  status: ClientStatus;
  value?: number;          // pipeline / deal value in $
  tags?: string[];
  notes?: string;
  avatarUrl?: string;
  assignedTo?: string;     // uid
  organizationId: string;
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
}

export interface Invoice {
  id: string;
  clientId: string;
  clientName: string;
  number: string;          // e.g. INV-0042
  status: InvoiceStatus;
  amount: number;
  currency: string;
  dueDate: Timestamp | string;
  items: InvoiceItem[];
  notes?: string;
  organizationId: string;
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Followup {
  id: string;
  clientId: string;
  clientName: string;
  status: FollowupStatus;
  priority: Priority;
  dueDate: Timestamp | string;
  note: string;
  organizationId: string;
  createdAt: Timestamp | string;
  updatedAt: Timestamp | string;
}

export interface Note {
  id: string;
  clientId: string;
  content: string;
  authorId: string;
  authorName: string;
  organizationId: string;
  createdAt: Timestamp | string;
}

export interface AuditEntry {
  id: string;
  action: string;
  entityType: 'client' | 'invoice' | 'followup' | 'note';
  entityId: string;
  entityName: string;
  userId: string;
  userName: string;
  organizationId: string;
  meta?: Record<string, any>;
  createdAt: Timestamp | string;
}

export interface Organization {
  id: string;
  name: string;
  plan: 'free' | 'pro' | 'enterprise';
  ownerId: string;
  members: OrgMember[];
  createdAt: Timestamp | string;
}

export interface OrgMember {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
}

export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  organizationId?: string;
  role?: UserRole;
}

export interface DashboardStats {
  totalClients: number;
  activeClients: number;
  pipelineClients: number;
  pipelineValue: number;
  totalInvoiced: number;
  totalPaid: number;
  overdueInvoices: number;
  pendingFollowups: number;
  newThisMonth: number;
  revenueThisMonth: number;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  link?: string;
  createdAt: Timestamp | string;
}