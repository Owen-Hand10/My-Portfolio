import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { SignInForm } from "@/components/sign-in-form";

export const metadata: Metadata = { title: "Create your studio", robots: { index: false, follow: false } };

export default function SignUpPage() {
  return (
    <>
      <SiteHeader />
      <main className="grid min-h-[calc(100svh-76px)] place-items-center bg-[#e6e3da] px-5 py-14">
        <div className="w-full max-w-[440px] bg-paper p-8 shadow-xl md:p-12">
          <p className="eyebrow text-orange">STILLSIDE / YOUR STUDIO</p>
          <h1 className="serif mt-4 text-4xl tracking-[-.04em]">Start your story.</h1>
          <p className="mt-4 text-sm leading-6 text-ink/60">Create an account to set up your photography workspace.</p>
          <SignInForm initialCreateAccount />
        </div>
      </main>
    </>
  );
}
