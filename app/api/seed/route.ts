import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/db/supabase";
import { appBusinessToRow, appIdeaToRow, appPostToRow } from "@/lib/db/queries";
import { SEED } from "@/lib/seed";

/**
 * Idempotent per-user seeding: on first call for a user, populates the 4
 * demo businesses + their posts/ideas from `lib/seed/*`. No-ops if the user
 * already has businesses.
 */
export async function POST() {
  try {
    const supabase = await createServerSupabase();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const { data: existing, error: existingError } = await supabase
      .from("business")
      .select("id")
      .eq("user_id", user.id)
      .limit(1);

    if (existingError) throw existingError;

    if (existing && existing.length > 0) {
      return NextResponse.json({ seeded: false });
    }

    const businessRows = Object.values(SEED.businesses).map((biz) =>
      appBusinessToRow(biz, user.id)
    );
    const { error: businessError } = await supabase.from("business").insert(businessRows);
    if (businessError) throw businessError;

    const postRows = SEED.posts.map((post) =>
      appPostToRow({ ...post, id: crypto.randomUUID() }, user.id)
    );
    const { error: postError } = await supabase.from("post").insert(postRows);
    if (postError) throw postError;

    const ideaRows = SEED.ideas.map((idea) =>
      appIdeaToRow({ ...idea, id: crypto.randomUUID() }, user.id)
    );
    const { error: ideaError } = await supabase.from("idea").insert(ideaRows);
    if (ideaError) throw ideaError;

    return NextResponse.json({
      seeded: true,
      counts: {
        businesses: businessRows.length,
        posts: postRows.length,
        ideas: ideaRows.length,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Seeding failed" },
      { status: 500 }
    );
  }
}
