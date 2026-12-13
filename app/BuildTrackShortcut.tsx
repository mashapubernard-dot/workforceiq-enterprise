"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CarFront } from "lucide-react";
import { supabase } from "../supabase/client";

const LEMON_TREE_ORG = "e6ec8064-0f6a-4dee-9a87-4d672d6a659d";

export default function BuildTrackShortcut() {
  const pathname = usePathname();
  const [visible,setVisible] = useState(false);
  useEffect(() => {
    let active = true;
    (async () => {
      const { data:{user} } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("user_profiles")
        .select("org_id,organization_id").eq("id",user.id).maybeSingle();
      if (active) setVisible((data?.org_id || data?.organization_id) === LEMON_TREE_ORG);
    })();
    return () => { active = false; };
  },[]);
  if (!visible || pathname === "/buildtrack") return null;
  return <Link href="/buildtrack" className="fixed bottom-5 right-5 z-[80] inline-flex items-center gap-2 rounded-full bg-orange-500 px-4 py-3 text-sm font-black text-white shadow-xl ring-4 ring-white/80 hover:bg-orange-600">
    <CarFront size={18}/> BUILDTRACK
  </Link>;
}
