import { redirect } from "next/navigation";
import { resolveStudioForRequest } from "@/lib/tenant";
import { StudioWorkPage } from "@/components/studio-work-page";

export default async function WorkPage() {
  const resolution = await resolveStudioForRequest();
  if (!resolution) redirect("/");
  return <StudioWorkPage slug={resolution.slug} basePath={resolution.basePath} />;
}
