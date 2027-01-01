import React from 'react';
import type { AppProps } from 'next/app';
import '@fontsource-variable/anek-latin/wdth.css';
import '../styles/globals.css';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Toast from '@/components/Toast';
import { StoreProvider } from '@/lib/store';

export default function App({ Component, pageProps }: AppProps) {
  return (
    <StoreProvider>
      <Nav />
      <main id="main" tabIndex={-1} className="outline-none">
        <Component {...pageProps} />
      </main>
      <Footer />
      <Toast />
    </StoreProvider>
  );
}
