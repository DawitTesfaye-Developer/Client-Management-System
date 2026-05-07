// src/components/ErrorBoundary.tsx
import type{ReactNode } from 'react';

interface Props { children: ReactNode; fallback?: ReactNode; }
interface State { hasError: boolean; error: Error | null; }

import React from 'react';
export default class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, error: null };
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', minHeight: 300, gap: 12, padding: 32,
        }}>
          <div style={{ fontSize: 40 }}>⚠️</div>
          <p style={{ color: 'var(--red)', fontWeight: 600, fontSize: 16 }}>Something went wrong</p>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            {this.state.error?.message || 'Unknown error'}
          </p>
          <button className="btn btn-ghost" onClick={() => this.setState({ hasError: false, error: null })}>
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}