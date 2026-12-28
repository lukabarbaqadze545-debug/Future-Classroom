export default function Loading() {
  return (
    <main id="main" aria-busy className="mx-auto max-w-6xl space-y-6 p-8 motion-safe:animate-pulse">
      <div className="h-10 w-2/3 rounded bg-muted" />
      <div className="h-52 rounded bg-muted" />
    </main>
  );
}
