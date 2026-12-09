import { redirect } from "next/navigation";
import { resolveStudioForRequest } from "@/lib/tenant";
import { StudioBookingPage } from "@/components/studio-booking-page";

export default async function BookingPage() {
  const resolution = await resolveStudioForRequest();
  if (!resolution) redirect("/");
  return <StudioBookingPage slug={resolution.slug} basePath={resolution.basePath} />;
}
