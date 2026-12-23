import { Component, type ReactNode } from "react";
import { PathContext } from "@/lib/navigation";

type Props = { path: string; fallback?: (retry: () => void) => ReactNode; children: ReactNode };

/**
 * Root of every React island: tells it which page it is on, and shows `fallback` if something in it throws.
 * Without a fallback the error is left to React.
 */
export class Island extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    const { path, fallback, children } = this.props;
    return (
      <PathContext.Provider value={path}>
        {this.state.failed ? (fallback?.(() => this.setState({ failed: false })) ?? null) : children}
      </PathContext.Provider>
    );
  }
}
