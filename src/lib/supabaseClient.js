import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const supabase =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

// Si falta el .env (por ejemplo, corriendo local sin configurarlo todavía),
// isSupabaseConfigured da false y la pantalla de login lo dice explícito
// en vez de mostrar un error de "credenciales incorrectas" que confunde.
export const isSupabaseConfigured = Boolean(supabase);
