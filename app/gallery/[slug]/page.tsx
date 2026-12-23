import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ClientGallery } from "@/components/client-gallery";

export const metadata: Metadata = {
  title: "Your private gallery",
  robots: { index: false, follow: false },
};

export default async function GalleryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-zA-Z0-9-]{1,80}$/.test(slug)) notFound();
  return <ClientGallery slug={slug} />;
}
