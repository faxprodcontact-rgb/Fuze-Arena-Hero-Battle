// Suppression complète d'un compte (29/11/2026, exigée par Apple : « Supprimer mon compte » dans les Réglages).
// Fonction du serveur Supabase (Deno). PAS ENCORE INSTALLÉE : il faut l'accord du propriétaire (docs/connexion-comptes.md §5).
//
// Le téléphone l'appelle avec la session du joueur (en-tête Authorization: Bearer <jeton>) ; elle :
//   1. vérifie qui appelle (le jeton doit être valable : on ne supprime que SON propre compte) ;
//   2. révoque le jeton Apple chez Apple si le joueur s'est connecté par Apple (exigence d'Apple) ;
//   3. efface la partie (saves) et le profil (players), puis le compte de connexion (auth.users).
// Variables du serveur : SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (données d'office par Supabase) ;
// pour Apple : APPLE_CLIENT_ID (com.fuzearena.herobattle, ou l'identifiant web pour une connexion par le site) et
// APPLE_CLIENT_SECRET (le « client secret » JWT déjà fabriqué pour la connexion Apple de Supabase).
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function revokeApple(refreshToken: string): Promise<boolean> {
  const clientId = Deno.env.get('APPLE_CLIENT_ID');
  const secret = Deno.env.get('APPLE_CLIENT_SECRET');
  if (!clientId || !secret) return false;
  const res = await fetch('https://appleid.apple.com/auth/revoke', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, client_secret: secret, token: refreshToken, token_type_hint: 'refresh_token' }),
  });
  return res.ok;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply(405, { error: 'method' });

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return reply(401, { error: 'no token' });

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await admin.auth.getUser(token);
  const user = data?.user;
  if (error || !user) return reply(401, { error: 'bad token' });

  let body: { apple_refresh_token?: string } = {};
  try { body = await req.json(); } catch { /* corps vide : pas de jeton Apple */ }

  const viaApple = (user.identities ?? []).some((i) => i.provider === 'apple') || user.app_metadata?.provider === 'apple';
  let appleRevoked = false;
  if (viaApple && typeof body.apple_refresh_token === 'string' && body.apple_refresh_token) {
    appleRevoked = await revokeApple(body.apple_refresh_token).catch(() => false);
  }

  // les lignes partent aussi d'elles-mêmes avec le compte (on delete cascade), on les efface d'abord par prudence
  for (const [table, key] of [['saves', 'player_id'], ['players', 'id']] as const) {
    const { error: e } = await admin.from(table).delete().eq(key, user.id);
    if (e) return reply(500, { error: table });
  }
  const { error: del } = await admin.auth.admin.deleteUser(user.id);
  if (del) return reply(500, { error: 'user' });

  return reply(200, { deleted: true, appleRevoked });
});
