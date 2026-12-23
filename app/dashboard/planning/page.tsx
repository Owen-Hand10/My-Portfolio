import type { Metadata } from "next";
import { PlanningBoard, type PlanningRequest } from "@/components/workspace/planning-board";
import { WorkspaceNav } from "@/components/workspace/workspace-nav";
import styles from "@/components/workspace/workspace.module.css";
import { parseCards, startingCards } from "@/lib/planning";
import { getWorkspaceStudio, MANAGE_BOOKINGS } from "@/lib/studio-member";
import { FALLBACK_SIZE, todayIn } from "@/lib/tenant";
import { addDays } from "@/lib/dates";

export const metadata: Metadata = { title: "Planning board" };

export default async function PlanningPage({ searchParams }: { searchParams: Promise<{ studioId?: string; booking?: string }> }) {
  const { studioId, booking } = await searchParams;
  const { supabase, studio } = await getWorkspaceStudio(studioId, "planning");
  const canPlan = MANAGE_BOOKINGS.includes(studio.role);
  const since = addDays(todayIn(studio.timezone), -30);
  const [bookings, pictures] = await Promise.all([
    supabase.from("bookings")
      .select("id, client_name, client_email, session_type, booking_date, preferred_time, location, notes, reference_url, status, planning_boards!planning_boards_booking_studio_fkey(cards)")
      .eq("studio_id", studio.id).neq("status", "cancelled").gte("booking_date", since).order("booking_date").limit(100),
    supabase.from("portfolio_items").select("id, title, image_path, image_width, image_height").eq("studio_id", studio.id).neq("status", "archived").order("sort_order"),
  ]);
  if (bookings.error) throw new Error(`Requests could not be loaded: ${bookings.error.message}`);
  if (pictures.error) throw new Error(`Pictures could not be loaded: ${pictures.error.message}`);

  const bucket = supabase.storage.from("studio-public-assets");
  const pictureIds = pictures.data.map((picture) => picture.id as string);
  const requests = bookings.data.map((item): PlanningRequest => ({
    id: item.id,
    name: item.client_name,
    email: item.client_email,
    session: item.session_type,
    date: item.booking_date,
    time: item.preferred_time,
    place: item.location,
    idea: item.notes ?? "",
    reference: item.reference_url ?? "",
    status: item.status,
  }));
  const boards = Object.fromEntries(bookings.data.map((item) => {
    const saved = Array.isArray(item.planning_boards) ? item.planning_boards[0] : item.planning_boards as { cards: unknown } | null;
    return [item.id, (saved && parseCards(saved.cards)) ?? startingCards(pictureIds)];
  }));
  const selected = requests.find((item) => item.id === booking) ?? requests.find((item) => item.status === "pending") ?? requests[0];

  return <div className={`${styles.page} ${styles.dark}`}>
    <WorkspaceNav studio={studio} current="planning" />
    <main>
      {selected && canPlan
        ? <PlanningBoard requests={requests} boards={boards} selectedId={selected.id} pictures={pictures.data.map((picture) => ({
          id: picture.id,
          title: picture.title,
          url: bucket.getPublicUrl(picture.image_path).data.publicUrl,
          width: picture.image_width ?? FALLBACK_SIZE.width,
          height: picture.image_height ?? FALLBACK_SIZE.height,
        }))} />
        : <div className={styles.main}><div className={styles.head}><div>
          <h1>Planning board</h1>
          <p>{canPlan ? "Every booking request gets its own board here, with room for pictures, a shot list and a plan for the day. Requests appear as soon as someone books on your site." : "Ask the studio owner for booking access to plan shoots."}</p>
        </div></div></div>}
    </main>
  </div>;
}
