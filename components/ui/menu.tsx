'use client';

import { Bars2Icon } from '@heroicons/react/24/outline';
import Modal from 'components/ui/modal';
import { AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useState } from 'react';
import Balancer from 'react-wrap-balancer';

export default function Menu() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const openMenu = () => setIsMenuOpen(true);
  const closeMenu = () => setIsMenuOpen(false);

  return (
    <>
      <AnimatePresence>
        {isMenuOpen && (
          <Modal position="left" closeModal={closeMenu}>
            {/* titles */}
            <div className="flex items-start justify-between">
              <div className="flex flex-col gap-2.5">
                <p className="text-title-4"> Menu </p>
              </div>

              <button
                className="button-close-modal"
                aria-label="Chiudi menu"
                onClick={() => closeMenu()}
              >
                <img src="/img/icon/close.svg" alt="" className="h-6 w-6" />
              </button>
            </div>

            {/* links */}
            <div className="flex flex-col items-start gap-16">
              {/* pagine */}
              <div className="flex flex-col items-start gap-5">
                <p className="opacity-50"> Pagine </p>
                <Link href="/" onClick={() => closeMenu()} className="button-text">
                  {' '}
                  Home{' '}
                </Link>
                <Link href="/manifesto" onClick={closeMenu} className="button-text">
                  {' '}
                  Manifesto{' '}
                </Link>
                <Link href="/search" onClick={() => closeMenu()} className="button-text">
                  {' '}
                  Prodotti{' '}
                </Link>
                <Link href="/blog" onClick={() => closeMenu()} className="button-text">
                  {' '}
                  Blog{' '}
                </Link>
                <Link href="/chat" onClick={() => closeMenu()} className="button-text">
                  {' '}
                  Chatta con noi{' '}
                </Link>
                <Link href="/about" onClick={() => closeMenu()} className="button-text">
                  {' '}
                  Chi siamo{' '}
                </Link>
              </div>

              {/* contatti */}
              <div className="mr-5 flex flex-col items-start gap-5">
                <p className="opacity-50"> Contatti </p>
                <Link
                  href="mailto:moirabonaldo@gmail.com"
                  onClick={() => closeMenu()}
                  className="button-text"
                >
                  {' '}
                  moirabonaldo@gmail.com{' '}
                </Link>
                <p>
                  <Balancer>
                    Siamo a tua disposizione in chat dal lunedì al venerdi (CET), dalle 9:00 alle
                    12:00 e dalle 15:00 alle 18:00.
                  </Balancer>
                </p>
              </div>

              {/* social */}
              <div className="flex flex-col items-start gap-5">
                <p className="opacity-50"> Social </p>
                <div className="flex gap-5">
                  <Link
                    href="https://www.tiktok.com/@moirabonaldocosmetologa"
                    onClick={() => closeMenu()}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-ink"
                  >
                    <img src="/img/social/social-tiktok.png" alt="TikTok" className="h-5 w-auto" />
                  </Link>
                  <Link
                    href="https://instagram.com/hevoluta"
                    onClick={() => closeMenu()}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-ink"
                  >
                    <img
                      src="/img/social/social-instagram.png"
                      alt="Instagram"
                      className="h-6 w-auto"
                    />
                  </Link>
                  <Link
                    href="https://www.facebook.com/drssabonaldomoira"
                    onClick={() => closeMenu()}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-ink"
                  >
                    <img
                      src="/img/social/social-facebook.png"
                      alt="Facebook"
                      className="h-5 w-auto"
                    />
                  </Link>
                </div>
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>

      <button
        className="flex h-11 w-11 items-center"
        aria-label="Apri menu"
        aria-expanded={isMenuOpen}
        onClick={openMenu}
      >
        <Bars2Icon className="h-7 w-7" />
      </button>
    </>
  );
}
