create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  profile_full_name text;
begin
  profile_full_name := nullif(trim(coalesce(new.raw_user_meta_data->>'full_name', '')), '');

  if profile_full_name is null then
    profile_full_name := nullif(trim(split_part(coalesce(new.email, ''), '@', 1)), '');
  end if;

  if profile_full_name is null then
    profile_full_name := concat('user_', left(new.id::text, 8));
  end if;

  insert into public.profiles (id, full_name, email, role)
  values (new.id, profile_full_name, new.email, 'user')
  on conflict (id) do update
  set
    email = excluded.email,
    full_name = case
      when public.profiles.full_name = '' then excluded.full_name
      else public.profiles.full_name
    end;

  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (
    new.id,
    'AUTH_SIGNUP',
    'auth_user',
    new.id,
    jsonb_build_object(
      'email', new.email,
      'role', 'user'
    )
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

create or replace function public.handle_auth_sign_in_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.last_sign_in_at is distinct from old.last_sign_in_at and new.last_sign_in_at is not null then
    insert into public.audit_logs (actor_id, action, target_type, target_id, details)
    values (
      new.id,
      'AUTH_SIGNIN',
      'auth_user',
      new.id,
      jsonb_build_object(
        'email', new.email,
        'last_sign_in_at', new.last_sign_in_at
      )
    );
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_sign_in_audit on auth.users;

create trigger on_auth_sign_in_audit
after update of last_sign_in_at on auth.users
for each row
when (new.last_sign_in_at is distinct from old.last_sign_in_at)
execute function public.handle_auth_sign_in_audit();

create or replace function public.handle_profile_role_change_audit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    insert into public.audit_logs (actor_id, action, target_type, target_id, details)
    values (
      new.id,
      'ROLE_CHANGED',
      'profile',
      new.id,
      jsonb_build_object(
        'previous_role', old.role,
        'next_role', new.role,
        'changed_by', auth.uid()
      )
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_profile_role_changed_audit on public.profiles;

create trigger trg_profile_role_changed_audit
after update of role on public.profiles
for each row
when (new.role is distinct from old.role)
execute function public.handle_profile_role_change_audit();
