// The app icon, drawn with plain boxes so ImageResponse needs no image or emoji font.
// `s` is the icon size in px; everything scales from it.
export function FridgeArt({ s, rounded }: { s: number; rounded: boolean }) {
  const u = s / 100; // 1% of the icon
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(145deg, #10b981, #047857)",
        borderRadius: rounded ? 22 * u : 0,
      }}
    >
      {/* fridge body */}
      <div
        style={{
          width: 46 * u,
          height: 66 * u,
          display: "flex",
          flexDirection: "column",
          gap: 2.5 * u,
          padding: 2.5 * u,
          background: "#ecfdf5",
          borderRadius: 8 * u,
        }}
      >
        {/* freezer door */}
        <div style={{ height: 20 * u, display: "flex", background: "#ffffff", borderRadius: 5 * u, padding: 3 * u }}>
          <div style={{ width: 3 * u, height: 9 * u, background: "#047857", borderRadius: 2 * u }} />
        </div>
        {/* fridge door */}
        <div style={{ flex: 1, display: "flex", background: "#ffffff", borderRadius: 5 * u, padding: 3 * u }}>
          <div style={{ width: 3 * u, height: 14 * u, background: "#047857", borderRadius: 2 * u }} />
        </div>
      </div>
    </div>
  );
}
