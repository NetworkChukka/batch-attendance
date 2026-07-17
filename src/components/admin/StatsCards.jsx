export default function StatsCards({ items }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl2 border border-venue-line bg-venue-panel p-4">
          <div className={`font-mono text-2xl font-bold ${item.color || 'text-venue-text'}`}>{item.value}</div>
          <div className="mt-1 text-xs uppercase tracking-wide text-venue-sub">{item.label}</div>
        </div>
      ))}
    </div>
  );
}
