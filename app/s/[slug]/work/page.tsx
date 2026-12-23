import { StudioPage } from "@/components/studio/studio-page";

export default async function StudioPortfolioRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <StudioPage view="work" slug={slug} basePath={`/s/${slug}`} />;
}
