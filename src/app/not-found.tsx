import Link from "next/link";

export default function NoEncontrado() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
      <h1 className="text-2xl font-semibold">No encontramos esta página</h1>
      <Link href="/" className="text-muted-foreground underline">
        Ir al inicio
      </Link>
    </main>
  );
}
