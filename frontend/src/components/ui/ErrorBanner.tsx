import { AlertCircle } from 'lucide-react';
import { cn } from '../../utils/cn';

/** Aviso de erro inline, usado por todas as telas contábeis. */
export function ErrorBanner({
  message,
  title,
  className,
}: {
  message: string;
  title?: string;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700',
        className
      )}
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <p className={cn('leading-5', !title && 'font-medium')}>{message}</p>
      </div>
    </div>
  );
}
