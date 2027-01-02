import { ChatBubbleOvalLeftEllipsisIcon } from '@heroicons/react/24/outline';
import Cart from 'components/cart';
import AuthButtons from 'components/ui/auth-buttons';
import Cookie from 'components/ui/cookie';
import Menu from 'components/ui/menu';
import { Customer, ShopifyMetaobject } from 'lib/shopify/types';
import { cookies } from 'next/headers';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import BlackStripe from './black-stripe';

export default function Navbar({
  customer,
  announcements
}: {
  customer: Customer;
  announcements: ShopifyMetaobject[];
}) {
  const token = cookies().get('login-token')?.value;

  return (
    <>
      <Suspense fallback={null}>
        <Cookie />
      </Suspense>
      <header>
        <BlackStripe announcements={announcements} />
        <nav
          aria-label="Principale"
          className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-line bg-white px-4 py-2.5 lg:px-[5vw] lg:py-[18px]"
        >
          <div className="lg:hidden">
            <Menu />
          </div>
          <div className="hidden items-center gap-[2.25vw] lg:flex">
            <Link href="/search" className="button-menu">
              Prodotti
            </Link>
            <Link href="/about" className="button-menu">
              Chi siamo
            </Link>
            <Link href="/manifesto" className="button-menu">
              Manifesto
            </Link>
            <Link href="/blog" className="button-menu">
              Blog
            </Link>
          </div>
          <Link href="/" aria-label="Hevoluta, home">
            <Image
              src="/img/logo.png"
              width={486}
              height={68}
              unoptimized
              alt="Hevoluta"
              className="h-auto w-[min(34vw,150px)] lg:w-[172px]"
            />
          </Link>
          <div className="flex items-center justify-end gap-1 lg:gap-[2.25vw]">
            <Link
              href="/chat"
              className="hidden items-center gap-2 text-[14px] font-semibold hover:text-ocean lg:flex"
            >
              <ChatBubbleOvalLeftEllipsisIcon className="h-[21px] w-[21px] text-ocean" />
              Chatta con noi
            </Link>
            <AuthButtons customer={customer} token={token} />
            <Suspense fallback={<div className="w-10" />}>
              <Cart />
            </Suspense>
          </div>
        </nav>
      </header>
    </>
  );
}
