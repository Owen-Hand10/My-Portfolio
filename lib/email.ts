import "server-only";

/** Resend's shared test sender. It only delivers to the address the Resend account was opened with. */
const TEST_SENDER = "onboarding@resend.dev";

/** Clients can only be written to from the studio platform's own verified address. */
export const canEmailClients = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

/** Sends one plain email. Returns whether it went out; a failed email never undoes what the person just did. */
export async function sendEmail({ to, subject, text, replyTo, fromName }: { to: string; subject: string; text: string; replyTo?: string; fromName: string }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const name = fromName.replace(/[^\p{L}\p{N} .'&-]/gu, "").trim() || "Stillside";
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: `${name} <${process.env.EMAIL_FROM || TEST_SENDER}>`,
        to: [to],
        subject: subject.replace(/\s+/g, " ").slice(0, 200),
        text,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) console.error("Email was refused:", response.status, (await response.text()).slice(0, 300));
    return response.ok;
  } catch (error) {
    console.error("Email could not be sent:", error);
    return false;
  }
}
