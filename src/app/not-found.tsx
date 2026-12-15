import Link from 'next/link';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

// Shown for paths outside a locale. Locale paths use app/[locale]/not-found.tsx.
export default function NotFound() {
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-screen items-center justify-center bg-bg font-sans text-fg">
        <div className="text-center">
          <h1 className="text-2xl font-semibold">404</h1>
          <Link href="/en" className="mt-4 inline-block text-sm underline">
            lazarvujovic.com
          </Link>
        </div>
      </body>
    </html>
  );
}
