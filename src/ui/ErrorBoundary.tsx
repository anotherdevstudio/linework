import { Component, type ReactNode } from "react";
import { getState } from "../drawings/store";
import { dataFile, deliver } from "../export/files";

/** If the interface breaks, the drawings can still be saved to a file. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  override render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="broken">
        <h1>Something went wrong</h1>
        <p>Save your drawings to a file, then reload the page.</p>
        <button
          type="button"
          className="btn ink"
          onClick={() => deliver(dataFile(getState().takes))}
        >
          Save my drawings
        </button>
        <button type="button" className="btn" onClick={() => location.reload()}>
          Reload
        </button>
      </main>
    );
  }
}
