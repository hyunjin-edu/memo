import { createClient } from "@supabase/supabase-js";

// 브라우저에서 쓰는 공개(publishable) 키만 사용한다. 접근 제어는 DB의 RLS 정책이 맡는다.
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
);
