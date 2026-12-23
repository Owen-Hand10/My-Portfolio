import { redirect } from "next/navigation";
import { resolveStudioForRequest } from "@/lib/tenant";
import { StudioPage } from "@/components/studio/studio-page";

export default async function BookingPage() {
  const resolution = await resolveStudioForRequest();
  if (!resolution) redirect("/");
  return <StudioPage view="book" slug={resolution.slug} basePath={resolution.basePath} />;
}
