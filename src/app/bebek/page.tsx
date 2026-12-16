import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { getSupabaseConfig } from "@/lib/supabase/config"
import { getAccountAccess } from "@/lib/budget-access"
import { loadBabyEntries } from "@/data/baby-server"
import { BabyView } from "@/components/baby/baby-view"

export const metadata = { title: "Bebek Takibi · Sarraf" }
export default async function BabyPage() {
  if (!getSupabaseConfig()) redirect("/login")
  const db = await createClient()
  const { data: { user } } = await db.auth.getUser()
  if (!user) redirect("/login")
  const access = await getAccountAccess(db, user)
  const name = user.user_metadata.full_name ?? user.email?.split("@")[0] ?? "Hesabım"
  const avatar = user.user_metadata.avatar_url
  const initial = await loadBabyEntries()
  return <BabyView storageKey={`sarraf:baby-draft:${user.id}:${access.ownerId}`} initial={initial} profile={{ name: String(name), email: user.email ?? "", avatar: typeof avatar === "string" && avatar.startsWith("https://") ? avatar : null, role: access.role }} />
}
