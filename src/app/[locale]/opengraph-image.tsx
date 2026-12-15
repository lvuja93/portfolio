import { ImageResponse } from 'next/og';
import { getTranslations } from 'next-intl/server';
import { routing } from '@/i18n/routing';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Lazar Vujović';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

// Preview image used when the site is shared on LinkedIn, Slack, etc.
export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'home' });

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: '#070a12',
          color: '#e8eef8',
        }}
      >
        <div style={{ fontSize: 28, color: '#60a5fa', fontFamily: 'monospace' }}>
          lazarvujovic.com
        </div>
        <div style={{ fontSize: 80, fontWeight: 700, marginTop: 24 }}>
          Lazar Vujović
        </div>
        <div style={{ fontSize: 40, marginTop: 12, opacity: 0.75 }}>
          {t('role')}
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: 48,
            paddingLeft: 24,
            borderLeft: '4px solid #60a5fa',
            fontSize: 28,
            opacity: 0.7,
          }}
        >
          Windows Server · Hyper-V · Microsoft 365 · Linux · Networking
        </div>
      </div>
    ),
    size
  );
}
