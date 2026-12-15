import type { ReactNode } from 'react';
import './globals.css';

// The <html> element lives in app/[locale]/layout.tsx so that its `lang`
// attribute matches the page's language.
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
