import type { Metadata } from 'next';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { ToastProvider } from '@/components/ui/Toast';
import './globals.css';

export const metadata: Metadata = {
  title: 'FlowGate | Approval workflows',
  description: 'Route requests to the right reviewers and track every decision in one place.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Synchronous No-Flash Theme Initialization Script */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('flowgate-theme');if(t==='dark'||t==='light'){document.documentElement.dataset.theme=t;}else{var m=window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.dataset.theme=m?'dark':'light';}}catch(e){document.documentElement.dataset.theme='dark';}})();`,
          }}
        />
      </head>
      <body className="antialiased font-sans selection:bg-accent selection:text-white bg-canvas text-fg-primary min-h-screen relative overflow-x-hidden">
        <ThemeProvider>
          <ToastProvider>
            <div className="relative z-10 flex min-h-screen flex-col">{children}</div>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
