// src/hooks/useInvoices.ts
import { useState, useEffect, useCallback } from 'react';
import { invoiceService } from '../lib/invoiceService';
import { Invoice } from '../types';

export function useInvoices(clientId?: string) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({
    totalRevenue: 0,
    outstandingAmount: 0,
    overdueCount: 0,
    averagePaymentTime: 0
  });

  const loadInvoices = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await invoiceService.getAllInvoices(clientId);
      setInvoices(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  const loadStats = useCallback(async () => {
    try {
      const invoiceStats = await invoiceService.getInvoiceStats();
      setStats(invoiceStats);
    } catch (err: any) {
      console.error('Failed to load invoice stats:', err);
    }
  }, []);

  const createInvoice = useCallback(async (data: Omit<Invoice, 'id'>) => {
    try {
      setError(null);
      const newInvoice = await invoiceService.createInvoice(data);
      setInvoices(prev => [newInvoice, ...prev]);
      await loadStats();
      return newInvoice;
    } catch (err: any) {
      // Handle validation errors specifically
      if (err.message.includes('Validation failed')) {
        setError(err.message);
      } else {
        setError('Failed to create invoice. Please try again.');
      }
      throw err;
    }
  }, [loadStats]);

  const updateInvoice = useCallback(async (id: string, data: Partial<Invoice>) => {
    try {
      setError(null);
      await invoiceService.updateInvoice(id, data);
      setInvoices(prev => prev.map(invoice => 
        invoice.id === id ? { ...invoice, ...data } : invoice
      ));
      await loadStats();
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  }, [loadStats]);

  const deleteInvoice = useCallback(async (id: string) => {
    try {
      setError(null);
      await invoiceService.deleteInvoice(id);
      setInvoices(prev => prev.filter(invoice => invoice.id !== id));
      await loadStats();
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  }, [loadStats]);

  const getOverdueInvoices = useCallback(async () => {
    try {
      setLoading(true);
      const overdue = await invoiceService.getOverdueInvoices();
      setInvoices(overdue);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInvoices();
    loadStats();
  }, [loadInvoices, loadStats]);

  return {
    invoices,
    loading,
    error,
    stats,
    createInvoice,
    updateInvoice,
    deleteInvoice,
    getOverdueInvoices,
    reload: loadInvoices
  };
}