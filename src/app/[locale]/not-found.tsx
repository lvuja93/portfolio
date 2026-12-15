import Link from 'next/link';
import { useLocale } from 'next-intl';

export default function NotFound() {
  const locale = useLocale();

  return (
    <section className="mx-auto flex min-h-[60vh] w-full max-w-6xl flex-col items-center justify-center px-4 text-center">
      <h1 className="text-4xl font-semibold tracking-tight text-fg">404</h1>
      <Link
        href={`/${locale}`}
        className="mt-6 rounded-2xl border border-border/70 bg-card/20 px-4 py-2 text-sm font-medium text-fg transition hover:bg-card/40"
      >
        ← lazarvujovic.com
      </Link>
    </section>
  );
}
