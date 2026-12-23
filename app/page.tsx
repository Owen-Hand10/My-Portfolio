import { PlatformHome } from "@/components/platform-home";
import { resolveStudioForRequest } from "@/lib/tenant";
import { StudioPage } from "@/components/studio/studio-page";

export default async function HomePage() {
  const resolution = await resolveStudioForRequest();
  if (!resolution) return <PlatformHome />;
  return <StudioPage view="home" slug={resolution.slug} basePath={resolution.basePath} />;
}
