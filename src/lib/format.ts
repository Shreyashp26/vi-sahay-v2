export const TYPE_LABEL: Record<string, string> = {
  flood: "Flood", earthquake: "Earthquake", fire: "Fire", cyclone: "Storm / cyclone", landslide: "Landslide", medical: "Medical", other: "Other",
};
export const NEED_LABEL: Record<string, string> = { rescue: "Rescue", medical: "Medical help", food_water: "Food and water", shelter: "Shelter" };
export const STATUS_LABEL: Record<string, string> = { new: "Sent", accepted: "Accepted", en_route: "On the way", resolved: "Resolved" };
export const URGENCY: Record<number, { label: string; cls: string }> = {
  1: { label: "Low", cls: "bg-slate-600/40 text-slate-200 ring-slate-500/50" },
  2: { label: "Medium", cls: "bg-amber-500/20 text-amber-200 ring-amber-400/40" },
  3: { label: "High", cls: "bg-orange-500/25 text-orange-200 ring-orange-400/50" },
  4: { label: "Critical", cls: "bg-red-500/25 text-red-200 ring-red-400/60" },
};
export function timeAgo(iso: string): string {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

export function triageLabel(source: string): string {
  return source === "gemini" ? "AI (Gemini)" : source === "ollama" ? "local AI model" : "offline rules";
}
