import '../styles/tailwind.css';
import '../styles/original.css';
export const metadata = {
  title: 'Platinum Supplements — Platinumsupplements.asia',
  robots: { index: false, follow: false },
};
export default function RootLayout({ children }) {
  return <html lang="vi" className="dark"><head>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
  </head><body className="bg-[#09090b] text-zinc-100 antialiased selection:bg-orange-500/30 selection:text-orange-200">{children}</body></html>;
}
