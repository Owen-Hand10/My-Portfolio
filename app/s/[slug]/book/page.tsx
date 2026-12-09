import { StudioBookingPage } from "@/components/studio-booking-page";

export default async function StudioBookingRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <StudioBookingPage slug={slug} basePath={`/s/${slug}`} />;
}
