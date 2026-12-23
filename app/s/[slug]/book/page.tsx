import { StudioPage } from "@/components/studio/studio-page";

export default async function StudioBookingRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <StudioPage view="book" slug={slug} basePath={`/s/${slug}`} />;
}
