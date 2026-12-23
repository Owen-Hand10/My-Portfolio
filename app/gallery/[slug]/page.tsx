import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClientGallery } from "@/components/gallery/client-gallery";
import { getGalleryDoor } from "@/lib/gallery-studio";
import { siteStyle } from "@/lib/site-style";

export const metadata: Metadata = {
  title: "Your private gallery",
  robots: { index: false, follow: false },
};

/** Stillside's own look, for a gallery whose studio can't be shown. */
const PLAIN = { accentColor: "#2433ff", backgroundColor: "#ffffff", headingFont: "Archivo", bodyFont: "Archivo" };

export default async function GalleryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-zA-Z0-9-]{1,80}$/.test(slug)) notFound();
  if (slug === "sample") return <ClientGallery slug={slug} door="open" studio={null} style={siteStyle(PLAIN)} />;

  const door = await getGalleryDoor(slug).catch((error: unknown) => {
    // The page can still ask for the password; opening it then says what went wrong.
    console.error("Gallery page could not be prepared:", error);
    return { studio: null, hasPassword: true };
  });
  return <ClientGallery slug={slug} door={!door ? "missing" : door.hasPassword ? "locked" : "open"} studio={door?.studio ?? null} style={siteStyle(door?.studio ?? PLAIN)} />;
}
