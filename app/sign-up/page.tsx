import type { Metadata } from "next";
import { AccountPage } from "@/components/account/account-page";
import { SignInForm } from "@/components/sign-in-form";

export const metadata: Metadata = { title: "Create your account", robots: { index: false, follow: false } };

export default function SignUpPage() {
  return (
    <AccountPage title="Make your site" intro="Create an account, then add your pictures and sessions.">
      <SignInForm createAccount />
    </AccountPage>
  );
}
