import { ImageResponse } from "next/og";
import { FridgeArt } from "./fridge-art";

// Served at /icon/32, /icon/192, /icon/512. The manifest points at the big ones.
const SIZES = [32, 192, 512];

export function generateImageMetadata() {
  return SIZES.map((n) => ({ id: String(n), size: { width: n, height: n }, contentType: "image/png" }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const n = Number(await id);
  return new ImageResponse(<FridgeArt s={n} rounded />, { width: n, height: n });
}
