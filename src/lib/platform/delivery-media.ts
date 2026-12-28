export { demonstrationLink as deliveryLink } from "./update-link";

export function deliveryImage(file: {
  status: string;
  mimeType: string;
}): boolean {
  return (
    file.status === "available" &&
    ["image/png", "image/jpeg", "image/webp"].includes(file.mimeType)
  );
}
