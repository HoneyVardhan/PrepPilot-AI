import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { z } from "zod";

const updateUserRoleSchema = z.object({
  user_id: z.string().uuid(),
  role: z.enum(["student", "admin"]),
});

export async function PATCH(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (callerProfile?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden: Admin access required." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateUserRoleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid user role update." }, { status: 400 });
  }

  if (parsed.data.user_id === user.id && parsed.data.role !== "admin") {
    return NextResponse.json(
      { error: "Admins cannot remove their own admin role." },
      { status: 400 }
    );
  }

  const { data: updated, error } = await supabase
    .from("profiles")
    .update({ role: parsed.data.role })
    .eq("id", parsed.data.user_id)
    .select("*")
    .single();

  if (error || !updated) {
    return NextResponse.json({ error: error?.message || "Failed to update user." }, { status: 500 });
  }

  await supabase.from("admin_audit_logs").insert({
    admin_id: user.id,
    action: "update_user_role",
    target_type: "profile",
    target_id: parsed.data.user_id,
    details: { new_role: parsed.data.role },
  });

  return NextResponse.json({ profile: updated });
}
