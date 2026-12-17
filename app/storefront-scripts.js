"use client";
import Script from 'next/script';
import { useState } from 'react';
export default function StorefrontScripts() {
  const [ready, setReady] = useState(false);
  return <>
    <Script src="/vendor/lucide.js" strategy="afterInteractive" onReady={() => setReady(true)} />
    {ready && <Script src="/storefront.js" strategy="afterInteractive" />}
  </>;
}
