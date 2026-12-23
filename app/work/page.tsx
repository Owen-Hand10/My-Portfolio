import { redirect } from "next/navigation";
import { resolveStudioForRequest } from "@/lib/tenant";
import { StudioPage } from "@/components/studio/studio-page";

export default async function WorkPage() {
  const resolution = await resolveStudioForRequest();
  if (!resolution) redirect("/");
  return <StudioPage view="work" slug={resolution.slug} basePath={resolution.basePath} />;
}
