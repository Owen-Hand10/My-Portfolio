import type { Metadata } from "next";
import { AccountPage } from "@/components/account/account-page";
import styles from "@/components/account/account.module.css";
import { SignInForm } from "@/components/sign-in-form";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <AccountPage title="Welcome back" intro="Sign in to your studio.">
      {error === "confirmation" && <p role="status" className={styles.note}>We couldn’t sign you in from that link. Your email may already be confirmed, so try signing in below.</p>}
      <SignInForm />
    </AccountPage>
  );
}
