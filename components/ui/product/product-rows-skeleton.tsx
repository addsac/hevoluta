export default function ProductRowsSkeleton() {
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
      {[1, 2, 3, 4].map((id) => (
        <div key={id} className="aspect-square bg-mist motion-safe:animate-pulse" />
      ))}
    </div>
  );
}
