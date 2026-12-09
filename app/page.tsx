import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { HomeExperience } from "@/components/home-experience";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main><HomeExperience /></main>
      <SiteFooter />
    </>
  );
}
