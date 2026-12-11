import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  failed: boolean;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info);
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="fatal">
          <h2>কিছু একটা ভুল হয়েছে</h2>
          <p>পাতাটি দেখানো যাচ্ছে না। পাতা রিফ্রেশ করে আবার চেষ্টা করুন।</p>
          <button className="btn" onClick={() => window.location.reload()}>
            পাতা রিফ্রেশ করুন
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
