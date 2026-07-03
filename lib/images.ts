// Builds a public URL for a file stored in the "Mizo" bucket.
// The bucket is public, so no signed URL is needed — this is a
// plain, predictable URL pattern.
export function getPublicImageUrl(imagePath: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return `${base}/storage/v1/object/public/Mizo/${imagePath}`;
}
