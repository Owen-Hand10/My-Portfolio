import { notFound } from "next/navigation";
import { getPublicStudioSite, isSignedInMember } from "@/lib/tenant";
import { siteStyle } from "@/lib/site-style";
import { StudioExperience, type StudioView } from "@/components/studio/studio-experience";

export async function StudioPage({ slug, basePath, view }: { slug: string; basePath: string; view: StudioView }) {
  const site = await getPublicStudioSite(slug);
  if (!site) notFound();
  return <StudioExperience site={site} basePath={basePath} view={view} isMember={await isSignedInMember(site.id)} style={siteStyle(site.settings)} />;
}
