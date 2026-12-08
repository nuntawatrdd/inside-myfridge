import { db } from "@/lib/supabase";
import { reply, verifySignature } from "@/lib/line";
import { parseCommand } from "@/lib/commands";
import { suggestMenus } from "@/lib/menu-data";
import type { Command, Item } from "@/lib/types";

// LINE calls this URL (set it as the Webhook URL in LINE Developers: https://<your-app>.vercel.app/api/line)
export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifySignature(raw, request.headers.get("x-line-signature"))) {
    return new Response("bad signature", { status: 401 });
  }

  const { events } = JSON.parse(raw) as {
    events: { type: string; replyToken?: string; message?: { type: string; text?: string } }[];
  };

  for (const e of events) {
    if (e.type !== "message" || e.message?.type !== "text" || !e.replyToken) continue;
    const text = await handle(parseCommand(e.message.text ?? ""));
    await reply(e.replyToken, text);
  }
  return new Response("ok");
}

async function handle(cmd: Command): Promise<string> {
  switch (cmd.type) {
    case "add": {
      const { error } = await db.from("items").insert({
        owner: cmd.owner, name: cmd.name, qty: cmd.qty, unit: cmd.unit, storage: cmd.storage,
      });
      return error ? `❌ ${error.message}` : `✅ เพิ่ม ${cmd.name} ${cmd.qty} ${cmd.unit === "piece" ? "ชิ้น" : "g"} ลงตู้ของ @${cmd.owner}${cmd.storage === "freezer" ? " (ฟรีซ)" : ""}`;
    }
    case "list": {
      const { data, error } = await db
        .from("items").select("*").eq("owner", cmd.owner).gt("qty", 0).order("added_at");
      if (error) return `❌ ${error.message}`;
      if (!data.length) return `ตู้ของ @${cmd.owner} ว่างเปล่า 🧊`;
      return (data as Item[])
        .map((i) => `• ${i.name} ${i.qty} ${i.unit === "piece" ? "ชิ้น" : "g"} (${daysAgo(i.added_at)} วัน, ${i.storage === "freezer" ? "ฟรีซ" : "ตู้เย็น"})`)
        .join("\n");
    }
    case "menu": {
      const list = await suggestMenus(cmd.owner, cmd.combined);
      if (!list.length) return "ยังไม่มีเมนูแนะนำ 🤔";
      return list
        .slice(0, 5)
        .map((s, n) => `${n + 1}. ${s.recipe.name_th ?? s.recipe.name}${s.recipe.area ? ` (${s.recipe.area})` : ""}${s.missing.length ? ` · ขาด ${s.missing.join(", ")}` : ""}`)
        .join("\n");
    }
    case "help":
      return [
        "add @bambam หมูบด 500g",
        "add @nano ไข่ 10 ชิ้น",
        "list @nano",
        "menu @bambam",
        "menu @bambam together",
      ].join("\n");
    case "unknown":
      return `ไม่เข้าใจคำสั่ง ${cmd.reason ? `(${cmd.reason})` : ""}\nพิมพ์ help เพื่อดูคำสั่ง`;
  }
}

function daysAgo(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
}
