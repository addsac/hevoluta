'use client';

import axios from 'axios';
import Alert from 'components/ui/state/alert';
import { AnimatePresence, motion } from 'framer-motion';
import { createCookie } from 'lib/cookie';
import {
  ChatBubbleOvalLeftEllipsisIcon,
  ArrowPathIcon,
  TruckIcon
} from '@heroicons/react/24/outline';
import Link from 'next/link';
import { useState } from 'react';

export default function LastLink({ register, login }: { register: any; login: any }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [checkNewsletter, setCheckNewsletter] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const submit = async () => {
    // check email validation
    if (email.trim().length == 0) {
      setError('Inserisci una email valida.');
      return;
    }

    // check password validation
    if (password.trim().length == 0) {
      setError('Inserisci una password valida.');
      return;
    }

    // check recieve markerting email validation
    if (!checkNewsletter) {
      setError('Per favore accetta i termini e condizioni.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    // api to register the email to the newsletter in mailchimp audience
    const res = await register({
      email,
      password
    });

    // subscribe to Mailchimp
    const url = `/api/subscribe?api_key=${
      process.env.NEXT_PUBLIC_MAILCHIMP_API_KEY
    }&list_id=${'df2c7d505f'}&email=${email}`;
    axios.post(url);

    if (res?.customerUserErrors[0]?.message) {
      setError(res?.customerUserErrors[0]?.message);
    } else {
      setSuccess('Successo, lo sconto ti arriverà via mail.');

      const res = await login({
        email,
        password
      });

      if (res?.customerUserErrors[0]?.message) {
        // setError(res.customerUserErrors[0].message)
        setError('Email o password errati.');
      } else {
        createCookie('login-token', res.customerAccessToken.accessToken, 14);
        window.location.reload();
      }
    }

    setLoading(false);
  };

  return (
    <aside aria-label="Servizi e newsletter" className="px-[5vw] pt-14 lg:pt-[6vw]">
      <div className="grid gap-8 border-y border-line py-8 text-[14px] font-semibold md:grid-cols-3 md:divide-x md:divide-line">
        <Link
          href="/policy/delivery"
          className="flex items-center justify-center gap-3 hover:text-ocean"
        >
          <TruckIcon className="h-7 w-7 text-ocean" /> Spedizioni e consegne
        </Link>
        <Link
          href="/policy/return"
          className="flex items-center justify-center gap-3 hover:text-ocean"
        >
          <ArrowPathIcon className="h-7 w-7 text-ocean" /> Resi e rimborsi
        </Link>
        <Link href="/chat" className="flex items-center justify-center gap-3 hover:text-ocean">
          <ChatBubbleOvalLeftEllipsisIcon className="h-7 w-7 text-ocean" /> Chatta con noi
        </Link>
      </div>
      <div className="grid gap-8 py-14 md:grid-cols-2 md:gap-[7vw] lg:py-[6vw]">
        <div>
          <p className="eyebrow mb-5">Newsletter</p>
          <h2 className="text-title-3">Il 10% di sconto sul primo ordine</h2>
          <p className="mt-4 max-w-md text-slateblue">
            Crea il tuo account e iscriviti alla newsletter per ricevere il codice di benvenuto, le
            novità e le offerte riservate.
          </p>
        </div>
        <div className="flex w-full max-w-[32rem] flex-col items-start gap-4">
          <input
            id="email-newsletter"
            type="email"
            autoComplete="email"
            aria-label="Indirizzo email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyUp={(e) => {
              if (e.key === 'Enter') {
                // go to password input
                document.getElementById('password-newsletter')?.focus();
              }
            }}
            placeholder="nome@esempio.com"
            className="input-base w-full !border-line !bg-white"
          />

          <AnimatePresence>
            {email.trim() !== '' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="w-full"
              >
                <input
                  id="password-newsletter"
                  type="password"
                  autoComplete="new-password"
                  aria-label="Scegli una password"
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyUp={(e) => {
                    if (e.key === 'Enter') {
                      submit();
                    }
                  }}
                  placeholder="scegli una password"
                  className="input-base w-full !border-line !bg-white"
                />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center justify-start gap-2">
            <input
              type="checkbox"
              checked={checkNewsletter}
              onChange={() => setCheckNewsletter(!checkNewsletter)}
              id="newsletter"
              className="checkbox-base shrink-0"
            />
            <label htmlFor="newsletter">
              <p className="inline">
                Accetto i&nbsp;
                <Link href="/policy/terms" className="button-text inline-block">
                  termini e condizioni
                </Link>
                .
              </p>
            </label>
          </div>

          {error !== '' && <Alert text={'Errore: ' + error} state="error" />}

          {success !== '' && <Alert text={success} state="success" />}

          <button className="button-primary-base" onClick={() => submit()} disabled={loading}>
            {loading ? 'Caricamento...' : 'Iscriviti alla newsletter'}
          </button>
        </div>
      </div>
    </aside>
  );
}
