create extension if not exists pgcrypto with schema extensions;

create table if not exists public.win_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 24),
  created_at timestamptz not null default now()
);
create table if not exists public.win_rooms (
  id uuid primary key default gen_random_uuid(),
  invite_hash text unique not null,
  title text not null default '새 대화' check (char_length(title) between 1 and 60),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.win_room_members (
  room_id uuid not null references public.win_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key(room_id,user_id)
);
create table if not exists public.win_friends (
  owner_id uuid not null references auth.users(id) on delete cascade,
  friend_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(owner_id,friend_id),
  check(owner_id <> friend_id)
);

alter table public.win_profiles enable row level security;
alter table public.win_rooms enable row level security;
alter table public.win_room_members enable row level security;
alter table public.win_friends enable row level security;
grant select,insert,update on public.win_profiles to authenticated;
grant select,insert,delete on public.win_rooms to authenticated;
grant select,insert,delete on public.win_room_members to authenticated;
grant select,insert,delete on public.win_friends to authenticated;

drop policy if exists "profiles visible to signed users" on public.win_profiles;
create policy "profiles visible to signed users" on public.win_profiles for select to authenticated using(true);
drop policy if exists "profile owner inserts" on public.win_profiles;
create policy "profile owner inserts" on public.win_profiles for insert to authenticated with check(user_id=(select auth.uid()));
drop policy if exists "profile owner updates" on public.win_profiles;
create policy "profile owner updates" on public.win_profiles for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
drop policy if exists "room members can view room" on public.win_rooms;
create policy "room members can view room" on public.win_rooms for select to authenticated using(created_by=(select auth.uid()) or exists(select 1 from public.win_room_members m where m.room_id=id and m.user_id=(select auth.uid())));
drop policy if exists "signed users create rooms" on public.win_rooms;
create policy "signed users create rooms" on public.win_rooms for insert to authenticated with check(created_by=(select auth.uid()));
drop policy if exists "room creator can delete" on public.win_rooms;
create policy "room creator can delete" on public.win_rooms for delete to authenticated using(created_by=(select auth.uid()));
create or replace function public.is_win_room_member(p_room_id uuid,p_user_id uuid) returns boolean
language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.win_room_members m where m.room_id=p_room_id and m.user_id=p_user_id); $$;
revoke all on function public.is_win_room_member(uuid,uuid) from public;
grant execute on function public.is_win_room_member(uuid,uuid) to authenticated;
drop policy if exists "room members can view room" on public.win_rooms;
create policy "room members can view room" on public.win_rooms for select to authenticated using(created_by=(select auth.uid()) or public.is_win_room_member(id,(select auth.uid())));
create or replace function public.can_add_win_room_member(p_room_id uuid,p_target_user uuid,p_actor uuid) returns boolean
language sql stable security definer set search_path=''
as $$ select exists(select 1 from public.win_rooms r where r.id=p_room_id and r.created_by=p_actor and (p_target_user=p_actor or exists(select 1 from public.win_friends f where f.owner_id=p_actor and f.friend_id=p_target_user))); $$;
revoke all on function public.can_add_win_room_member(uuid,uuid,uuid) from public;
grant execute on function public.can_add_win_room_member(uuid,uuid,uuid) to authenticated;
drop policy if exists "users can see own memberships" on public.win_room_members;
create policy "users can see own memberships" on public.win_room_members for select to authenticated using(user_id=(select auth.uid()));
drop policy if exists "users join themselves or invited friends" on public.win_room_members;
create policy "users join themselves or invited friends" on public.win_room_members for insert to authenticated with check(public.can_add_win_room_member(room_id,user_id,(select auth.uid())));
drop policy if exists "users can leave rooms" on public.win_room_members;
create policy "users can leave rooms" on public.win_room_members for delete to authenticated using(user_id=(select auth.uid()));
drop policy if exists "friend owner can view" on public.win_friends;
create policy "friend owner can view" on public.win_friends for select to authenticated using(owner_id=(select auth.uid()));
drop policy if exists "friend owner can add" on public.win_friends;
create policy "friend owner can add" on public.win_friends for insert to authenticated with check(owner_id=(select auth.uid()));
drop policy if exists "friend owner can remove" on public.win_friends;
create policy "friend owner can remove" on public.win_friends for delete to authenticated using(owner_id=(select auth.uid()));

create or replace function public.join_win_room(invite text) returns uuid
language plpgsql security definer set search_path=''
as $$
declare rid uuid;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  select id into rid from public.win_rooms
    where invite_hash=encode(extensions.digest(invite,'sha256'),'hex');
  if rid is null then raise exception 'invalid invite code'; end if;
  insert into public.win_room_members(room_id,user_id) values(rid,auth.uid()) on conflict do nothing;
  return rid;
end;
$$;
revoke all on function public.join_win_room(text) from public;
grant execute on function public.join_win_room(text) to authenticated;

create or replace function public.add_win_friend(friend_nickname text) returns uuid
language plpgsql security definer set search_path=''
as $$
declare target_id uuid; matches integer;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  select count(*) into matches from public.win_profiles
    where lower(nickname)=lower(trim(friend_nickname)) and user_id<>auth.uid();
  if matches=0 then raise exception '친구를 찾을 수 없습니다'; end if;
  if matches>1 then raise exception '같은 닉네임이 여러 명입니다. 상대가 닉네임을 바꿔야 합니다'; end if;
  select user_id into target_id from public.win_profiles
    where lower(nickname)=lower(trim(friend_nickname)) and user_id<>auth.uid();
  insert into public.win_friends(owner_id,friend_id) values(auth.uid(),target_id) on conflict do nothing;
  insert into public.win_friends(owner_id,friend_id) values(target_id,auth.uid()) on conflict do nothing;
  return target_id;
end;
$$;
revoke all on function public.add_win_friend(text) from public;
grant execute on function public.add_win_friend(text) to authenticated;

