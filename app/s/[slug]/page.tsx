import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StudioPublicSite } from "@/components/studio-site";
import { getPublicStudioSite } from "@/lib/tenant";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const site = await getPublicStudioSite(slug);
  return site ? { title: site.settings.seoTitle, description: site.settings.seoDescription } : { title: "Studio not found" };
}

export default async function StudioPage({ params }: Props) {
  const { slug } = await params;
  const site = await getPublicStudioSite(slug);
  if (!site) notFound();
  return <StudioPublicSite slug={slug} basePath={`/s/${slug}`} />;
}
