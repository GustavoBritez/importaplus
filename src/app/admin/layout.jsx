export const metadata = {
  title: 'IMPORTA+ Admin',
  description: 'Panel Administrativo Oficial de IMPORTA+ (Windows y macOS)',
  manifest: '/admin-manifest.webmanifest',
  robots: {
    index: false,
    follow: false
  },
  appleWebApp: {
    capable: true,
    title: 'IMPORTA+ Admin',
    statusBarStyle: 'black-translucent'
  },
  icons: {
    icon: [
      { url: '/admin-icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/admin-icons/icon-512.png', sizes: '512x512', type: 'image/png' }
    ],
    apple: [{ url: '/admin-icons/icon-180.png', sizes: '180x180', type: 'image/png' }]
  }
};

export const viewport = {
  themeColor: '#530618',
  width: 'device-width',
  initialScale: 1
};

export default function AdminLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F]">
      {children}
    </div>
  );
}
