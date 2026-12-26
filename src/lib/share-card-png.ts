/**
 * Generates and downloads a 1200x630 PNG share card directly in the browser via Canvas.
 * Compatible with X/Twitter, Discord, Instagram, and WhatsApp uploads.
 */
export function downloadShareCardPng(params: {
  kicker: string;
  title: string;
  subtitle: string;
  metric?: string;
  accentColor?: string;
  filename?: string;
}): void {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const accent = params.accentColor || "#FF8A00";
  ctx.fillStyle = "#050506";
  ctx.fillRect(0, 0, 1200, 630);

  ctx.fillStyle = "#101012";
  ctx.fillRect(32, 32, 1136, 566);
  ctx.strokeStyle = "#2A2A30";
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, 1136, 566);

  ctx.fillStyle = accent;
  ctx.fillRect(32, 32, 1136, 8);

  ctx.font = "700 24px monospace";
  ctx.fillStyle = accent;
  ctx.fillText(params.kicker.toUpperCase().slice(0, 48), 80, 130);

  ctx.font = "800 62px sans-serif";
  ctx.fillStyle = "#FAFAFA";
  ctx.fillText(params.title.slice(0, 36), 80, 245);

  ctx.font = "400 30px sans-serif";
  ctx.fillStyle = "#C8C8D0";
  ctx.fillText(params.subtitle.slice(0, 64), 80, 315);

  if (params.metric) {
    ctx.fillStyle = "#050506";
    ctx.fillRect(80, 380, 480, 96);
    ctx.strokeStyle = accent;
    ctx.strokeRect(80, 380, 480, 96);
    ctx.font = "700 48px monospace";
    ctx.fillStyle = accent;
    ctx.fillText(params.metric.slice(0, 24), 112, 445);
  }

  ctx.font = "700 24px monospace";
  ctx.fillStyle = "#FAFAFA";
  ctx.textAlign = "right";
  ctx.fillText("bald.dog ARCADE", 1120, 545);

  const link = document.createElement("a");
  link.download = params.filename || "bald-dog-card.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
}
