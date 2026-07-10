import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DeskScene } from "@/components/diary/DeskScene";
import { Diary } from "@/components/diary/Diary";
import { SpaceOnboarding } from "@/components/diary/SpaceOnboarding";
import { ProfileSetup } from "@/components/diary/ProfileSetup";
import { Bookshelf } from "@/components/diary/Bookshelf";
import type { JournalYear } from "@/lib/bookshelf";
import { CoverEditor } from "@/components/diary/CoverEditor";
import { Frontispiece } from "@/components/diary/Frontispiece";
import {
  countMemories,
  fetchMembers,
  fetchMyProfile,
  fetchMySpace,
  fetchSpace,
  type MemorySpace,
  type PartnerProfile,
} from "@/lib/space";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Between Us — Every page holds a memory" },
      {
        name: "description",
        content: "A handcrafted shared diary for two. Warm, peaceful, and entirely yours.",
      },
    ],
  }),
  ssr: false,
  component: Index,
});

type Stage = "loading" | "space" | "profile" | "cover" | "desk" | "frontispiece" | "bookshelf" | "diary";

async function ensureAnonymousSession() {
  const { data } = await supabase.auth.getSession();
  if (data.session) return data.session;
  const { data: signIn, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return signIn.session;
}

function needsProfile(p: PartnerProfile | null) {
  return !p || !p.display_name || p.display_name.trim() === "" || p.display_name.startsWith("anonymous");
}

function Index() {
  const [stage, setStage] = useState<Stage>("loading");
  const [space, setSpace] = useState<MemorySpace | null>(null);
  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [memoryCount, setMemoryCount] = useState(0);
  const [creator, setCreator] = useState<PartnerProfile | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const bootstrap = useCallback(async () => {
    await ensureAnonymousSession();
    const [me, s] = await Promise.all([fetchMyProfile(), fetchMySpace()]);
    setProfile(me);
    if (!s) { setStage("space"); return; }
    setSpace(s);
    if (needsProfile(me)) { setStage("profile"); return; }
    if (!s.first_page_sealed && s.created_by === me?.user_id) { setStage("cover"); return; }
    const [members, count] = await Promise.all([fetchMembers(s.id), countMemories(s.id)]);
    setCreator(members.find((m) => m.role === "creator") ?? null);
    setMemoryCount(count);
    setStage("desk");
  }, []);

  useEffect(() => {
    bootstrap().catch((e) => console.error("bootstrap failed", e));
    const { data: sub } = supabase.auth.onAuthStateChange((evt) => {
      if (evt === "SIGNED_OUT") {
        setSpace(null); setProfile(null); setStage("loading");
        bootstrap();
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [bootstrap]);

  async function refreshCounts(s: MemorySpace) {
    const [members, count] = await Promise.all([fetchMembers(s.id), countMemories(s.id)]);
    setCreator(members.find((m) => m.role === "creator") ?? null);
    setMemoryCount(count);
  }

  if (stage === "loading") {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-paper">
        <p className="font-hand text-2xl text-ink-soft">turning to today's page…</p>
      </main>
    );
  }

  if (stage === "space") {
    return (
      <SpaceOnboarding
        onReady={async (s) => {
          const full = await fetchSpace(s.id) ?? (s as MemorySpace);
          setSpace(full);
          if (needsProfile(profile)) { setStage("profile"); return; }
          if (!full.first_page_sealed && full.created_by === profile?.user_id) { setStage("cover"); return; }
          await refreshCounts(full);
          setStage("desk");
        }}
        onSignOut={async () => { await supabase.auth.signOut(); }}
      />
    );
  }

  if (stage === "profile") {
    return (
      <ProfileSetup
        initial={profile}
        onDone={async (p) => {
          setProfile(p);
          if (space && !space.first_page_sealed && space.created_by === p.user_id) {
            setStage("cover"); return;
          }
          if (space) await refreshCounts(space);
          setStage("desk");
        }}
      />
    );
  }

  if (stage === "cover" && space) {
    return (
      <CoverEditor
        space={space}
        displayName={profile?.nickname || profile?.display_name || ""}
        onDone={async (updated) => {
          setSpace(updated);
          await refreshCounts(updated);
          setStage("desk");
        }}
      />
    );
  }

  if (stage === "desk" && space) {
    return (
      <DeskScene
        onOpen={() => setStage(space.first_page_sealed ? "frontispiece" : "bookshelf")}
        coverColor={space.cover_color ?? undefined}
        ribbonColor={space.ribbon_color ?? undefined}
        title={space.title ?? "Between Us"}
        subtitle={space.subtitle ?? undefined}
        memoryCount={memoryCount}
      />
    );
  }

  if (stage === "frontispiece" && space) {
    return (
      <main className="min-h-dvh px-3 py-8 sm:px-6 sm:py-12">
        <Frontispiece
          space={space}
          creator={creator}
          memoryCount={memoryCount}
          onOpen={() => setStage("bookshelf")}
        />
      </main>
    );
  }

  if (stage === "bookshelf" && space) {
    return (
      <Bookshelf
        spaceId={space.id}
        spaceTitle={space.title ?? undefined}
        onOpenYear={(y: JournalYear, landingDate: string) => {
          setSelectedDate(landingDate);
          setStage("diary");
        }}
      />
    );
  }

  if (stage === "diary" && space) {
    return (
      <Diary
        spaceId={space.id}
        space={space}
        me={profile}
        initialDate={selectedDate ?? undefined}
        onClose={() => setStage("bookshelf")}
        onSignOut={async () => { await supabase.auth.signOut(); }}
      />
    );
  }

  return null;
}
