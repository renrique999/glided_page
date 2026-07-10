export type TimeOfDay = "dawn" | "morning" | "afternoon" | "golden" | "dusk" | "night";

export function timeOfDay(d = new Date()): TimeOfDay {
  const h = d.getHours();
  if (h < 6) return "night";
  if (h < 9) return "dawn";
  if (h < 12) return "morning";
  if (h < 16) return "afternoon";
  if (h < 18) return "golden";
  if (h < 21) return "dusk";
  return "night";
}

/** Returns a CSS background for the ambient room behind the diary. */
export function ambientBackground(t: TimeOfDay): string {
  switch (t) {
    case "dawn":
      return "radial-gradient(ellipse at 80% -5%, rgba(255, 210, 180, 0.55), transparent 55%), radial-gradient(ellipse at 10% 100%, rgba(206, 198, 232, 0.30), transparent 60%), linear-gradient(180deg, #F4E9DC 0%, #F8F6F2 60%)";
    case "morning":
      return "radial-gradient(ellipse at 78% -10%, rgba(255, 232, 180, 0.65), transparent 55%), radial-gradient(ellipse at 0% 110%, rgba(246, 215, 195, 0.20), transparent 60%), linear-gradient(180deg, #FBF4E6 0%, #F8F6F2 70%)";
    case "afternoon":
      return "radial-gradient(ellipse at 60% -20%, rgba(255, 240, 210, 0.45), transparent 50%), linear-gradient(180deg, #F8F6F2 0%, #F4F1EC 100%)";
    case "golden":
      return "radial-gradient(ellipse at 90% 10%, rgba(255, 180, 120, 0.55), transparent 55%), radial-gradient(ellipse at 0% 80%, rgba(246, 180, 140, 0.30), transparent 60%), linear-gradient(180deg, #F8E5CF 0%, #F2D6B8 100%)";
    case "dusk":
      return "radial-gradient(ellipse at 80% 0%, rgba(201, 140, 140, 0.45), transparent 55%), radial-gradient(ellipse at 10% 100%, rgba(120, 110, 160, 0.35), transparent 60%), linear-gradient(180deg, #E8D2D2 0%, #C9BCD4 100%)";
    case "night":
      return "radial-gradient(ellipse at 80% -10%, rgba(180, 190, 230, 0.30), transparent 55%), radial-gradient(ellipse at 10% 110%, rgba(80, 80, 120, 0.40), transparent 60%), linear-gradient(180deg, #1F2438 0%, #2A2F45 60%, #1A1E30 100%)";
  }
}

export function isNight(t: TimeOfDay) {
  return t === "night" || t === "dusk";
}
