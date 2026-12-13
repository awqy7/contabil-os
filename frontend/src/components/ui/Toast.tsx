import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '../../utils/cn';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastInput {
  type: ToastType;
  title: string;
  description?: string;
  duration?: number;
}

interface ToastItem extends ToastInput {
  id: string;
  duration: number;
}

interface ToastContextValue {
  pushToast: (toast: ToastInput) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  warning: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const styles: Record<ToastType, { icon: typeof CheckCircle2; ring: string; iconClass: string; bar: string }> = {
  success: {
    icon: CheckCircle2,
    ring: 'ring-emerald-200',
    iconClass: 'text-emerald-600',
    bar: 'bg-emerald-500',
  },
  error: {
    icon: XCircle,
    ring: 'ring-rose-200',
    iconClass: 'text-rose-600',
    bar: 'bg-rose-500',
  },
  warning: {
    icon: AlertTriangle,
    ring: 'ring-amber-200',
    iconClass: 'text-amber-600',
    bar: 'bg-amber-500',
  },
  info: {
    icon: Info,
    ring: 'ring-sky-200',
    iconClass: 'text-sky-600',
    bar: 'bg-sky-500',
  },
};

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: string) => void }) {
  const config = styles[toast.type];
  const Icon = config.icon;

  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(toast.id), toast.duration);
    return () => window.clearTimeout(timer);
  }, [onDismiss, toast.duration, toast.id]);

  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      className={cn(
        'pointer-events-auto relative w-full overflow-hidden rounded-xl bg-white p-4 shadow-lg ring-1',
        'animate-[toast-in_220ms_ease-out]',
        config.ring
      )}
    >
      <div className="flex items-start gap-3">
        <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', config.iconClass)} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
          {toast.description && (
            <p className="mt-1 text-sm leading-5 text-slate-500">{toast.description}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          aria-label="Fechar notificação"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-slate-100">
        <div
          className={cn('h-full animate-[toast-progress_linear_forwards]', config.bar)}
          style={{ animationDuration: `${toast.duration}ms` }}
        />
      </div>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback((toast: ToastInput) => {
    counter.current += 1;
    const id = `toast-${Date.now()}-${counter.current}`;
    setToasts((current) => [
      ...current.slice(-3),
      { ...toast, id, duration: toast.duration ?? 4500 },
    ]);
  }, []);

  const success = useCallback(
    (title: string, description?: string) => pushToast({ type: 'success', title, description }),
    [pushToast]
  );
  const error = useCallback(
    (title: string, description?: string) => pushToast({ type: 'error', title, description }),
    [pushToast]
  );
  const warning = useCallback(
    (title: string, description?: string) => pushToast({ type: 'warning', title, description }),
    [pushToast]
  );
  const info = useCallback(
    (title: string, description?: string) => pushToast({ type: 'info', title, description }),
    [pushToast]
  );

  const value = useMemo(
    () => ({ pushToast, success, error, warning, info, dismiss }),
    [dismiss, error, info, pushToast, success, warning]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 print:hidden">
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
