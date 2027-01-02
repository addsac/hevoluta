import { RoutineCartProvider } from 'components/cart/routine-context';
import Footer from 'components/layout/footer';
import Navbar from 'components/layout/navbar';
import ChatScript from 'components/ui/chat/chat-script';
import LastLink from 'components/ui/last-link';
import { getAnnouncements, getCustomer, loginCustomer, registerCustomer } from 'lib/shopify';
import { ensureStartsWith } from 'lib/utils';
import localFont from 'next/font/local';
import { cookies } from 'next/headers';
import Script from 'next/script';
import { ReactNode, Suspense } from 'react';
import './globals.css';

const manrope = localFont({
  src: './fonts/Manrope-latin.woff2',
  weight: '200 800',
  display: 'swap',
  variable: '--font-manrope'
});

const { TWITTER_CREATOR, TWITTER_SITE, SITE_NAME } = process.env;
const baseUrl = process.env.NEXT_PUBLIC_VERCEL_URL
  ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`
  : 'http://localhost:3000';
const twitterCreator = TWITTER_CREATOR ? ensureStartsWith(TWITTER_CREATOR, '@') : undefined;
const twitterSite = TWITTER_SITE ? ensureStartsWith(TWITTER_SITE, 'https://') : undefined;

export const metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: SITE_NAME!,
    template: `%s | ${SITE_NAME}`
  },
  robots: {
    follow: true,
    index: true
  },
  ...(twitterCreator &&
    twitterSite && {
      twitter: {
        card: 'summary_large_image',
        creator: twitterCreator,
        site: twitterSite
      }
    })
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [customer, announcements] = await Promise.all([
    getCustomer(cookies().get('login-token')?.value),
    getAnnouncements('announcements_bar')
  ]);

  // Register api to register a new customer
  const register = async ({ email, password }) => {
    'use server';

    const res = await registerCustomer({
      email,
      password
    });

    return res;
  };

  // Login api to get customer access token
  const login = async ({ email, password }) => {
    'use server';

    const res = await loginCustomer({
      email,
      password
    });

    return res;
  };

  return (
    <html lang="it" className={`${manrope.variable} font-sans`}>
      <body>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-2P26D2PZB1"
          strategy="afterInteractive"
          async
        />
        <Script id="google-analytics-script" strategy="afterInteractive">
          {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'G-2P26D2PZB1');
        `}
        </Script>

        <ChatScript />
        <RoutineCartProvider>
          <Navbar customer={customer} announcements={announcements} />

          <Suspense fallback={null}>
            <main>{children}</main>
          </Suspense>
        </RoutineCartProvider>

        <LastLink register={register} login={login} />

        <Suspense fallback={null}>
          <Footer customer={customer} />
        </Suspense>
      </body>
    </html>
  );
}
