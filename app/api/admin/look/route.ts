import { parseLook } from "@/lib/dashboard-look";
import { answer, RequestError } from "@/lib/studio-member";
import { createServerSupabase } from "@/lib/supabase/server";

/** Saves how the signed-in person's own dashboard looks. It is theirs alone, so no studio role is needed. */
export async function PUT(request: Request) {
  return answer(request, async (body) => {
    const supabase = await createServerSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new RequestError("Please sign in again.", 401);
    const look = parseLook(body.look);
    const { error } = await supabase.auth.updateUser({ data: { dashboard_look: look } });
    if (error) throw new Error(`Dashboard look could not be saved: ${error.message}`);
    return { look };
  });
}
