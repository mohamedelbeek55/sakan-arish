import { MetadataRoute } from "next";
import { createPublicClient } from "@/lib/supabase/server";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://sakan-arish.vercel.app";

  let properties: { id: string; created_at: string }[] = [];
  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const supabase = createPublicClient();
      const { data } = await supabase
        .from("properties")
        .select("id, created_at");
      if (data) {
        properties = data;
      }
    }
  } catch (err) {
    console.warn("Could not load properties for sitemap:", err);
  }

  const propertyEntries: MetadataRoute.Sitemap = properties.map((p) => ({
    url: `${baseUrl}/property/${p.id}`,
    lastModified: new Date(p.created_at || Date.now()),
    changeFrequency: "daily",
    priority: 0.9,
  }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/list-your-property`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...propertyEntries,
  ];
}
