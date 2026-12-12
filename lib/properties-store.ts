import { unstable_cache } from "next/cache";
import type { Property } from "@/components/property/PropertyCard";
import { createClient, createPublicClient } from "./supabase/server";
import { derivePropertyStatus } from "./utils";

const PUBLIC_LISTING_COLUMNS = [
  "id",
  "code",
  "title",
  "area",
  "gender",
  "rental_type",
  "price",
  "rooms_count",
  "location_desc",
  "status",
  "total_beds",
  "available_beds",
  "amenities",
  "images",
  "description",
  "walking_minutes_to_university",
  "last_verified_at",
  "provider_type",
  "created_at",
].join(", ");

const PUBLIC_DETAIL_COLUMNS = [
  "id",
  "code",
  "title",
  "area",
  "gender",
  "rental_type",
  "price",
  "rooms_count",
  "location_desc",
  "status",
  "total_beds",
  "available_beds",
  "amenities",
  "images",
  "youtube_video_url",
  "description",
  "walking_minutes_to_university",
  "maps_url",
  "floor",
  "furnished",
  "utilities_included",
  "deposit",
  "contract_months",
  "students_per_room",
  "last_verified_at",
  "provider_type",
  "created_at",
].join(", ");

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sanitizePublicProperty(row: unknown): Property {
  const safeItem = { ...(row as Property) };
  delete safeItem.owner_phone;
  return safeItem;
}

/**
 * Cached public listing fetch (uses cookie-free client + narrow column select).
 * Throws on database errors so `unstable_cache` never caches empty results.
 * Invalidated on admin mutations via `properties` cache tag.
 */
export const getPublicPropertyListings = unstable_cache(
  async (): Promise<Property[]> => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("properties")
      .select(PUBLIC_LISTING_COLUMNS)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Database error fetching public properties:", error);
      throw new Error(`تعذر تحميل قائمة السكنات: ${error.message}`);
    }

    return (data || []).map(sanitizePublicProperty);
  },
  ["public-property-listings"],
  { revalidate: 300, tags: ["properties"] }
);

/**
 * Cached public property detail fetch (uses cookie-free client).
 * Throws on database errors so `unstable_cache` never caches null.
 * Invalidated on admin mutations via `properties` cache tag.
 */
export const getPublicPropertyById = unstable_cache(
  async (id: string): Promise<Property | null> => {
    if (!id || !UUID_REGEX.test(id)) return null;
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("properties")
      .select(PUBLIC_DETAIL_COLUMNS)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error(`Database error fetching public property [${id}]:`, error);
      throw new Error(`تعذر تحميل بيانات السكن: ${error.message}`);
    }

    if (!data) return null;
    return sanitizePublicProperty(data);
  },
  ["public-property-by-id"],
  { revalidate: 300, tags: ["properties"] }
);

function extractStoragePath(imageUrl: string): string | null {
  try {
    const marker = "/property-images/";
    const idx = imageUrl.indexOf(marker);
    if (idx !== -1) {
      return decodeURIComponent(imageUrl.substring(idx + marker.length).split("?")[0]);
    }
    return null;
  } catch {
    return null;
  }
}

function extractStoragePathsWithThumbs(imageUrls: string[]): string[] {
  const paths = new Set<string>();
  for (const url of imageUrls) {
    const mainPath = extractStoragePath(url);
    if (mainPath) {
      paths.add(mainPath);
      if (url.includes("?thumb=1") && /\.webp$/i.test(mainPath)) {
        paths.add(mainPath.replace(/\.webp$/i, "_thumb.webp"));
      }
    }
  }
  return Array.from(paths);
}

export async function getAllProperties(options?: {
  forAdmin?: boolean;
}): Promise<Property[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("properties")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Database error fetching properties:", error);
      return [];
    }

    const list: Property[] = (data || []).map((row) => ({
      ...(row as Property),
      owner_phone: null,
    }));

    // Admin query: attach owner_phone from the private table
    if (options?.forAdmin) {
      try {
        const { data: privateRows } = await supabase
          .from("property_private")
          .select("property_id, owner_phone");

        if (privateRows && privateRows.length > 0) {
          const phoneMap = new Map<string, string | null>(
            privateRows.map((r: { property_id: string; owner_phone: string | null }) => [
              r.property_id,
              r.owner_phone,
            ])
          );
          return list.map((item) => ({
            ...item,
            owner_phone: phoneMap.get(item.id) || null,
          }));
        }
      } catch (privErr) {
        console.warn("Could not fetch property_private:", privErr);
      }
      return list;
    }

    // Public query: strictly never select/return owner_phone
    return list.map((item) => {
      const safeItem = { ...item };
      delete safeItem.owner_phone;
      return safeItem as Property;
    });
  } catch (err) {
    console.error("Critical error in getAllProperties:", err);
    return [];
  }
}

export async function getPropertyById(
  id: string,
  options?: { forAdmin?: boolean }
): Promise<Property | null> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("properties")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error(`Database error fetching property [${id}]:`, error);
      return null;
    }

    if (!data) return null;

    const item: Property = {
      ...(data as Property),
      owner_phone: null,
    };

    // Admin query: fetch owner_phone from private table
    if (options?.forAdmin) {
      try {
        const { data: priv } = await supabase
          .from("property_private")
          .select("owner_phone")
          .eq("property_id", id)
          .maybeSingle();

        return {
          ...item,
          owner_phone: priv?.owner_phone || null,
        };
      } catch {
        return item;
      }
    }

    // Public query: strictly never expose owner_phone
    const safeItem = { ...item };
    delete safeItem.owner_phone;
    return safeItem as Property;
  } catch (err) {
    console.error(`Critical error in getPropertyById [${id}]:`, err);
    return null;
  }
}

export async function upsertProperty(
  propertyData: Omit<Property, "id" | "created_at"> & { id?: string }
): Promise<{ success: boolean; property?: Property; error?: string }> {
  try {
    const supabase = await createClient();
    const { id, owner_phone, whatsapp_clicks: _clicks, ...rawSupabaseData } = propertyData;
    void _clicks;

    // Derive status automatically from available_beds, total_beds, and rental_type
    const autoStatus = derivePropertyStatus(
      propertyData.available_beds,
      propertyData.total_beds,
      propertyData.rental_type
    );
    const supabaseData = {
      ...rawSupabaseData,
      status: autoStatus,
    };

    let savedProperty: Property;

    if (id) {
      // Capture existing images before update so removed files can be deleted from Storage
      const { data: existingRow } = await supabase
        .from("properties")
        .select("images")
        .eq("id", id)
        .maybeSingle();

      const previousImages: string[] = Array.isArray(existingRow?.images)
        ? existingRow.images
        : [];

      const { data, error } = await supabase
        .from("properties")
        .update(supabaseData)
        .eq("id", id)
        .select()
        .single();

      if (error) {
        return { success: false, error: error.message };
      }
      savedProperty = data as Property;

      const nextImagesSet = new Set(
        (Array.isArray(supabaseData.images) ? supabaseData.images : []).map(
          (u) => extractStoragePath(u) || u
        )
      );
      const removedUrls = previousImages.filter(
        (prevUrl) => !nextImagesSet.has(extractStoragePath(prevUrl) || prevUrl)
      );
      const pathsToRemove = extractStoragePathsWithThumbs(removedUrls);
      if (pathsToRemove.length > 0) {
        try {
          const { error: storageErr } = await supabase.storage
            .from("property-images")
            .remove(pathsToRemove);
          if (storageErr) {
            console.warn("Warning deleting removed images on edit:", storageErr);
          }
        } catch (storageException) {
          console.warn("Storage cleanup exception on edit:", storageException);
        }
      }
    } else {
      const { data, error } = await supabase
        .from("properties")
        .insert(supabaseData)
        .select()
        .single();

      if (error) {
        return { success: false, error: error.message };
      }
      savedProperty = data as Property;
    }

    // Save owner_phone into property_private table only, checking for errors
    if (owner_phone !== undefined) {
      const cleanPhone =
        owner_phone && typeof owner_phone === "string" ? owner_phone.trim() : null;

      if (cleanPhone) {
        const { error: privErr } = await supabase.from("property_private").upsert({
          property_id: savedProperty.id,
          owner_phone: cleanPhone,
        });

        if (privErr) {
          return {
            success: false,
            error: `فشل حفظ رقم هاتف المالك في السجلات الخاصة: ${privErr.message}`,
          };
        }
        savedProperty.owner_phone = cleanPhone;
      } else {
        const { error: delErr } = await supabase
          .from("property_private")
          .delete()
          .eq("property_id", savedProperty.id);

        if (delErr) {
          return {
            success: false,
            error: `فشل تحديث بيانات هاتف المالك: ${delErr.message}`,
          };
        }
        savedProperty.owner_phone = null;
      }
    }

    return { success: true, property: savedProperty };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "فشلت العملية في قاعدة البيانات";
    return { success: false, error: msg };
  }
}

export async function recordWhatsAppClick(
  propertyId: string
): Promise<{ success: boolean }> {
  try {
    const supabase = createPublicClient();

    // Call rate-limited SECURITY DEFINER RPC instead of direct table insert
    const { data, error } = await supabase.rpc("log_property_click", {
      p_property_id: propertyId,
    });

    if (error) {
      console.warn("Could not record property click via RPC:", error);
      return { success: false };
    }

    return { success: Boolean(data) };
  } catch (e) {
    console.warn("Could not record WhatsApp click:", e);
    return { success: false };
  }
}

export async function updatePropertyStatus(
  id: string,
  newStatus: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const { data: prop, error: fetchErr } = await supabase
      .from("properties")
      .select("total_beds, rental_type")
      .eq("id", id)
      .single();

    if (fetchErr || !prop) {
      return { success: false, error: "السكن غير موجود" };
    }

    const totalBeds = prop.total_beds || 1;
    let available_beds = 0;

    // booked -> 0, one_bed_left -> 1, available -> total_beds
    if (newStatus === "booked") {
      available_beds = 0;
    } else if (newStatus === "one_bed_left") {
      available_beds = 1;
    } else {
      available_beds = totalBeds;
    }

    if (available_beds > totalBeds) {
      available_beds = totalBeds;
    }

    const status = derivePropertyStatus(available_beds, totalBeds, prop.rental_type);

    const { error } = await supabase
      .from("properties")
      .update({
        available_beds,
        status,
      })
      .eq("id", id);

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "فشل تحديث الحالة";
    return { success: false, error: msg };
  }
}

export async function deleteProperty(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    // 1. Fetch property to obtain its images
    const property = await getPropertyById(id);

    // 2. Delete images (and any generated thumbnails) from storage bucket if any exist
    if (property?.images && Array.isArray(property.images) && property.images.length > 0) {
      const pathsToDelete = extractStoragePathsWithThumbs(property.images);

      if (pathsToDelete.length > 0) {
        try {
          const { error: storageErr } = await supabase.storage
            .from("property-images")
            .remove(pathsToDelete);
          if (storageErr) {
            console.warn("Warning deleting property images from storage:", storageErr);
          }
        } catch (storageException) {
          console.warn("Storage deletion exception:", storageException);
        }
      }
    }

    // 3. Delete property record from DB (property_private cascades automatically)
    const { error } = await supabase.from("properties").delete().eq("id", id);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "فشل حذف السكن";
    return { success: false, error: msg };
  }
}
