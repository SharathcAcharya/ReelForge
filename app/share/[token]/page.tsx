import crypto from "node:crypto";
import { notFound } from "next/navigation";
import dbConnect from "@/lib/mongodb";
import { Reel } from "@/models/Reel";

export const dynamic = "force-dynamic";

export default async function SharedReelPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) notFound();
  await dbConnect();
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const reel = await Reel.findOne({
    shareTokenHash: tokenHash,
    shareExpiresAt: { $gt: new Date() },
    status: "completed",
  }).select("videoUrl hook caption hashtags isFallback fallbackReason").lean();
  if (!reel?.videoUrl) notFound();

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-5 py-10 md:flex-row md:items-center md:justify-center">
      <video src={reel.videoUrl} controls playsInline preload="metadata" className="mx-auto max-h-[75vh] w-full max-w-sm bg-black object-contain" />
      <section className="w-full max-w-md space-y-4">
        <p className="text-xs font-semibold uppercase text-violet-300">ReelForge preview</p>
        <h1 className="text-2xl font-semibold text-white">{reel.hook || "Video preview"}</h1>
        {reel.isFallback && <p className="text-sm text-amber-300">Basic fallback output. {reel.fallbackReason}</p>}
        {reel.caption && <p className="text-sm leading-relaxed text-white/70">{reel.caption}</p>}
        {reel.hashtags?.length > 0 && <p className="text-sm text-violet-200">{reel.hashtags.join(" ")}</p>}
      </section>
    </main>
  );
}
