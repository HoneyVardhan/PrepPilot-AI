import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { adminCompanySchema } from "@/lib/validation/schemas";
import { slugify } from "@/lib/utils";

async function requireAdmin() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { error: NextResponse.json({ error: "Supabase not configured." }, { status: 503 }) };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "admin") {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { supabase, user };
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth && auth.error) return auth.error;
  const { supabase, user } = auth;

  const body = await request.json().catch(() => null);
  const parsed = adminCompanySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid company payload." },
      { status: 400 }
    );
  }

  const slug = slugify(parsed.data.name);
  const { data: company, error } = await supabase
    .from("companies")
    .insert({
      ...parsed.data,
      slug,
    })
    .select("*")
    .single();

  if (error || !company) {
    return NextResponse.json({ error: error?.message || "Failed to add company." }, { status: 500 });
  }

  await supabase.from("admin_audit_logs").insert({
    admin_id: user.id,
    action: "create_company",
    target_type: "company",
    target_id: company.id,
    details: { name: company.name },
  });

  return NextResponse.json({ company }, { status: 201 });
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if ("error" in auth && auth.error) return auth.error;
  const { supabase, user } = auth;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Company id is required." }, { status: 400 });
  }

  const { error } = await supabase.from("companies").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await supabase.from("admin_audit_logs").insert({
    admin_id: user.id,
    action: "delete_company",
    target_type: "company",
    target_id: id,
    details: {},
  });

  return NextResponse.json({ deleted: true });
}
