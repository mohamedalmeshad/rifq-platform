import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-[340px] flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-white border border-[#E3EAE6] rounded-2xl p-6 sm:p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" strokeWidth={1.65} />
            </div>

            <div className="space-y-1.5">
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
                حدث خطأ غير متوقع أثناء عرض الصفحة
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                نعتذر عن هذا الخلل المؤقت. يمكنك إعادة تحميل الصفحة للمتابعة بأمان.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.65} />
                <span>إعادة تحميل الصفحة</span>
              </button>

              <button
                type="button"
                onClick={this.handleReset}
                className="px-4 py-2.5 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#F8FAF9] text-xs font-semibold text-[#475569] transition-colors"
              >
                المحاولة مجدداً
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
