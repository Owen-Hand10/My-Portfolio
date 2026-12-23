import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SignInForm } from "@/components/sign-in-form";

export const metadata: Metadata = { title: "Studio sign in", robots: { index: false, follow: false } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <>
      <SiteHeader />
      <main className="grid min-h-[calc(100svh-76px)] place-items-center bg-[#e6e3da] px-5 py-14">
        <div className="w-full max-w-[440px] bg-paper p-8 shadow-xl md:p-12">
          <p className="eyebrow text-orange">Stillside / Studio</p>
          <h1 className="serif mt-4 text-4xl tracking-[-.04em]">Good to have<br />you back.</h1>
          <p className="mt-4 text-sm leading-6 text-ink/60">Sign in to manage your studio and client galleries.</p>
          {error === "confirmation" && <p role="status" className="mt-6 border border-black/15 p-4 text-sm leading-6">We couldn&apos;t sign you in from that link. Your email may already be confirmed, so try signing in below.</p>}
          <SignInForm />
          <p className="mt-8 border-t border-black/10 pt-5 text-xs text-ink/55">Looking for your photographs? <Link href="/gallery/sample" className="underline underline-offset-4">Visit your gallery</Link></p>
        </div>
      </main>
    </>
  );
}
