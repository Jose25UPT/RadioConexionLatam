import { Component, type ReactNode } from 'react';
import LoadError from './ui/LoadError';

/** Evita la pantalla en blanco si una sección falla o no se puede descargar. */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Error de interfaz:', error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="container-page py-20">
        <LoadError title="Esta página no se pudo mostrar" />
      </div>
    );
  }
}
