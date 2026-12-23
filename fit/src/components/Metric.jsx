export default function Metric({ label, value, unit, icon: Icon, hint }) {
  return (
    <div className="panel p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-white">
            {value}
            {unit && <span className="ml-1 text-sm font-medium text-slate-500">{unit}</span>}
          </p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        {Icon && (
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300">
            <Icon size={20} />
          </span>
        )}
      </div>
    </div>
  );
}
