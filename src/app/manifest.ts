import type { MetadataRoute } from "next";

// Lets "Add to Home Screen" install the site as an app (own icon, no browser bars).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Inside My Fridge",
    short_name: "My Fridge",
    description: "ตู้เย็นของ bambam กับ nano: ของในตู้ เมนูแนะนำ และประวัติการทำอาหาร",
    lang: "th",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f7f5",
    theme_color: "#047857",
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png" },
      { src: "/icon/512", sizes: "512x512", type: "image/png" },
    ],
  };
}
