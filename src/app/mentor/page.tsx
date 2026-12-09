import type { Metadata } from "next";
import { AuthenticatedPage } from "@/components/layout/authenticated-page";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { MentorClient } from "@/components/mentor/mentor-client";
import type { MentorConversation, MentorMessage } from "@/types/database";

export const metadata: Metadata = {
  title: "AI Career Mentor",
};

export default function MentorPage() {
  return (
    <AuthenticatedPage
      render={async ({ userId }) => {
        const supabase = await createServerSupabaseClient();
        if (!supabase) {
          return <MentorClient initialConversations={[]} initialMessages={[]} />;
        }

        const [convsRes, msgsRes] = await Promise.all([
          supabase
            .from("mentor_conversations")
            .select("*")
            .eq("user_id", userId)
            .order("updated_at", { ascending: false })
            .limit(25),
          supabase
            .from("mentor_messages")
            .select("*")
            .eq("user_id", userId)
            .order("created_at", { ascending: true })
            .limit(200),
        ]);

        return (
          <MentorClient
            initialConversations={(convsRes.data as MentorConversation[] | null) ?? []}
            initialMessages={(msgsRes.data as MentorMessage[] | null) ?? []}
          />
        );
      }}
    />
  );
}
