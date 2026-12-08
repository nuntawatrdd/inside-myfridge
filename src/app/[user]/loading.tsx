// Shown instantly while a page under /[user] loads its data, so clicks never feel frozen.
export default function Loading() {
  return (
    <div className="flex animate-pulse flex-col gap-4">
      <div className="h-8 w-48 rounded-lg bg-subtle" />
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((n) => <div key={n} className="h-20 rounded-2xl bg-subtle" />)}
      </div>
      {[0, 1, 2, 3].map((n) => <div key={n} className="h-16 rounded-2xl bg-subtle" />)}
    </div>
  );
}
