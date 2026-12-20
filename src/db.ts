import {previewOnly,managed} from './gallery/mode'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const db: SupabaseClient | null =
  !managed && !previewOnly && url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null
