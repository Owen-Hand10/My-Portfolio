import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudioPage } from "@/components/studio/studio-page";
import { getPublicStudioSite } from "@/lib/tenant";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const site = await getPublicStudioSite(slug);
  return site ? { title: site.settings.seoTitle, description: site.settings.seoDescription } : { title: "Studio not found" };
}

export default async function StudioHomeRoute({ params }: Props) {
  const { slug } = await params;
  const site = await getPublicStudioSite(slug);
  if (!site) notFound();
  return <StudioPage view="home" slug={slug} basePath={`/s/${slug}`} />;
}
