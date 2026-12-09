import { StudioWorkPage } from "@/components/studio-work-page";

export default async function StudioPortfolioRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <StudioWorkPage slug={slug} basePath={`/s/${slug}`} />;
}
