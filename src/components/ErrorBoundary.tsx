"use client";

import { Component, type ReactNode } from "react";
import { Button } from "./ui";

interface Props {
  children: ReactNode;
  /** Optional custom fallback — defaults to a full-screen error UI. */
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Catches rendering errors anywhere in the subtree and shows a fallback instead
 * of crashing the whole app. Must be a class component — React has no hook
 * equivalent for getDerivedStateFromError / componentDidCatch.
 *
 * In production, componentDidCatch is the integration point for error reporting
 * services (Sentry, Datadog, etc.).
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Production: send to Sentry / Datadog here.
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  reset = () => this.setState({ hasError: false });

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="flex h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
          <p className="text-ink-soft">Something went wrong.</p>
          <Button onClick={this.reset}>Try again</Button>
        </div>
      );
    }

    return this.props.children;
  }
}
