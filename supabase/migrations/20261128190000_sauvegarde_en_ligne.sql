-- Sauvegarde en ligne (28/11/2026, demande du propriétaire) : la partie d'un joueur connecté (Google / Apple) est
-- gardée dans la table « saves » et le suit d'un téléphone à l'autre (src/game/cloud-save.ts).
--
-- En attendant les fonctions du serveur (étape 3, « le serveur est le juge »), le téléphone écrit LUI-MÊME sa ligne :
-- chacun ne peut créer, modifier et effacer que SA partie (jamais celle d'un autre). Limite connue : un joueur peut
-- tricher sur sa propre partie ; ce sera fermé quand les actions passeront par le serveur (ces trois règles seront
-- alors retirées).

drop policy if exists "saves: créer sa partie" on public.saves;
create policy "saves: créer sa partie" on public.saves for insert to authenticated
  with check (auth.uid() = player_id);

drop policy if exists "saves: modifier sa partie" on public.saves;
create policy "saves: modifier sa partie" on public.saves for update to authenticated
  using (auth.uid() = player_id) with check (auth.uid() = player_id);

drop policy if exists "saves: effacer sa partie" on public.saves;
create policy "saves: effacer sa partie" on public.saves for delete to authenticated
  using (auth.uid() = player_id);

grant select, insert, update, delete on public.saves to authenticated;

-- Une partie pèse quelques dizaines de Ko : on refuse ce qui est démesuré (2 Mo).
alter table public.saves drop constraint if exists saves_taille;
alter table public.saves add constraint saves_taille check (pg_column_size(data) < 2000000);
