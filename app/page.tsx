import { PlatformHome } from "@/components/platform-home";
import { resolveStudioForRequest } from "@/lib/tenant";
import { StudioPublicSite } from "@/components/studio-site";

export default async function HomePage() {
  const resolution = await resolveStudioForRequest();
  if (!resolution) return <PlatformHome />;
  return <StudioPublicSite slug={resolution.slug} basePath={resolution.basePath} />;
}
