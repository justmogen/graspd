import type { ReactNode } from 'react';

/**
 * Centres content on screen with the three blur-blob background
 * decoration shared across all auth pages.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background-main p-4 font-display antialiased selection:bg-primary selection:text-white">
      {/* Decorative blobs – purely visual, hidden from the a11y tree */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
        <div className="absolute -left-[10%] -top-[10%] h-[40%] w-[40%] animate-pulse rounded-full bg-primary opacity-20 mix-blend-multiply blur-[128px]" />
        <div className="absolute -bottom-[10%] -right-[10%] h-[40%] w-[40%] rounded-full bg-accent-blue opacity-20 mix-blend-multiply blur-[128px]" />
        <div className="absolute right-[20%] top-[20%] h-[30%] w-[30%] rounded-full bg-accent-coral opacity-10 mix-blend-multiply blur-[100px]" />
      </div>

      <main className="relative z-10 w-full max-w-[440px] px-4">{children}</main>
    </div>
  );
}
