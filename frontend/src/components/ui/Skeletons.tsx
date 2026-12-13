import { cn } from '../../utils/cn';

export function TableSkeleton({
  rows = 5,
  columns = 5,
  className,
}: {
  rows?: number;
  columns?: number;
  className?: string;
}) {
  return (
    <div className={cn('animate-pulse', className)} aria-hidden="true">
      <div className="flex items-center gap-4 border-b border-slate-100 bg-slate-50/80 px-5 py-3">
        {Array.from({ length: columns }).map((_, index) => (
          <div
            key={index}
            className={cn('h-3 rounded bg-slate-200', index === 0 ? 'w-24' : 'flex-1')}
          />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div
          key={rowIndex}
          className="flex items-center gap-4 border-b border-slate-100 px-5 py-4 last:border-0"
        >
          {Array.from({ length: columns }).map((_, columnIndex) => (
            <div
              key={columnIndex}
              className={cn(
                'h-4 rounded bg-slate-100',
                columnIndex === 0 ? 'w-24' : columnIndex === columns - 1 ? 'w-20' : 'flex-1'
              )}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-xl border border-slate-200/80 bg-white p-5 shadow-xs',
        className
      )}
      aria-hidden="true"
    >
      <div className="flex items-center justify-between">
        <div className="h-3 w-24 rounded bg-slate-200" />
        <div className="h-8 w-8 rounded-lg bg-slate-100" />
      </div>
      <div className="mt-5 h-8 w-36 rounded bg-slate-200" />
      <div className="mt-3 h-3 w-28 rounded bg-slate-100" />
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-label="Carregando dados">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <CardSkeleton className="lg:col-span-1" />
        <CardSkeleton className="lg:col-span-2" />
      </div>
      <div className="animate-pulse rounded-xl border border-slate-200/80 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-5 py-4">
          <div className="h-4 w-40 rounded bg-slate-200" />
        </div>
        <TableSkeleton rows={4} columns={3} />
      </div>
    </div>
  );
}
