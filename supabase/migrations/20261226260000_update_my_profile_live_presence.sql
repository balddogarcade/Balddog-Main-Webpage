-- Phase 01: Persist show_live_presence inside update_my_profile RPC.
-- Drop previous 6-arg overload to avoid PostgREST/PostgreSQL call ambiguity.
DROP FUNCTION IF EXISTS public.update_my_profile(text, text, text, text, boolean, jsonb);

CREATE OR REPLACE FUNCTION public.update_my_profile(
  p_username text,
  p_bio text DEFAULT NULL::text,
  p_country_code text DEFAULT NULL::text,
  p_avatar_seed text DEFAULT NULL::text,
  p_is_private boolean DEFAULT false,
  p_social_links jsonb DEFAULT '{}'::jsonb,
  p_show_live_presence boolean DEFAULT NULL::boolean
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
declare
    v_uid uuid := auth.uid();
    v_username text := btrim(coalesce(p_username, ''));
    v_bio text := nullif(btrim(coalesce(p_bio, '')), '');
    v_country text := nullif(upper(btrim(coalesce(p_country_code, ''))), '');
    v_seed text := nullif(btrim(coalesce(p_avatar_seed, '')), '');
    v_links jsonb := coalesce(p_social_links, '{}'::jsonb);
    v_clean_links jsonb := '{}'::jsonb;
    v_key text;
    v_val_json jsonb;
    v_val text;
    v_host text;
    v_updated public.profiles;
begin
    if v_uid is null then
        raise exception 'Not authenticated';
    end if;

    if not public._is_registered_user(v_uid) then
        raise exception 'Perfil no encontrado o cuenta anónima no permitida';
    end if;

    if v_username !~ '^[a-zA-Z0-9_]{3,20}$' then
        raise exception 'El username debe tener entre 3 y 20 caracteres (solo letras, números y _)';
    end if;

    if v_bio is not null and char_length(v_bio) > 140 then
        raise exception 'La bio no puede superar los 140 caracteres';
    end if;

    if v_country is not null and v_country !~ '^[A-Z]{2}$' then
        raise exception 'Código de país inválido';
    end if;

    if jsonb_typeof(v_links) <> 'object' then
        raise exception 'Formato de redes sociales inválido';
    end if;

    for v_key, v_val_json in select key, value from jsonb_each(v_links) loop
        if v_key not in ('x', 'instagram', 'youtube', 'twitch', 'discord', 'github', 'website') then
            raise exception 'Red social no soportada: %', v_key;
        end if;
        if jsonb_typeof(v_val_json) = 'null' then
            continue;
        end if;
        if jsonb_typeof(v_val_json) <> 'string' then
            raise exception 'Valor inválido para %', v_key;
        end if;

        v_val := btrim(v_val_json #>> '{}');
        if v_val = '' then
            continue;
        end if;
        if char_length(v_val) > 200 or v_val ~ '[[:cntrl:]]' or v_val ~ '\s' then
            raise exception 'Enlace inválido para %', v_key;
        end if;

        if v_key = 'discord' then
            if v_val ~* '^https://' then
                v_host := lower(split_part(split_part(split_part(substr(v_val, 9), '/', 1), '?', 1), '#', 1));
                if v_host not in ('discord.gg', 'discord.com', 'www.discord.com') then
                    raise exception 'Dominio inválido para discord';
                end if;
            elsif v_val ~* '^[a-z][a-z0-9+.-]*:' or char_length(v_val) < 2 or char_length(v_val) > 37 then
                raise exception 'Usuario/tag de Discord inválido';
            end if;
        else
            if v_val !~* '^https://' then
                raise exception 'El enlace de % debe iniciar con https://', v_key;
            end if;
            v_host := lower(split_part(split_part(split_part(substr(v_val, 9), '/', 1), '?', 1), '#', 1));
            if v_host = '' or position('.' in v_host) = 0 then
                raise exception 'URL inválida para %', v_key;
            end if;
            if v_key = 'x' and v_host not in ('x.com', 'www.x.com', 'twitter.com', 'www.twitter.com') then
                raise exception 'Dominio inválido para x';
            elsif v_key = 'instagram' and v_host not in ('instagram.com', 'www.instagram.com') then
                raise exception 'Dominio inválido para instagram';
            elsif v_key = 'youtube' and v_host not in ('youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be') then
                raise exception 'Dominio inválido para youtube';
            elsif v_key = 'twitch' and v_host not in ('twitch.tv', 'www.twitch.tv') then
                raise exception 'Dominio inválido para twitch';
            elsif v_key = 'github' and v_host not in ('github.com', 'www.github.com') then
                raise exception 'Dominio inválido para github';
            end if;
        end if;

        v_clean_links := v_clean_links || jsonb_build_object(v_key, v_val);
    end loop;

    if exists (
        select 1
        from public.profiles p
        where lower(p.username) = lower(v_username)
          and p.id <> v_uid
    ) then
        raise exception 'Ese nombre de usuario ya está en uso';
    end if;

    update public.profiles
    set
        username = v_username,
        bio = v_bio,
        country_code = v_country,
        avatar_seed = coalesce(v_seed, avatar_seed),
        is_private = coalesce(p_is_private, false),
        show_live_presence = case
            when coalesce(p_is_private, false) then false
            else coalesce(p_show_live_presence, show_live_presence, true)
        end,
        social_links = v_clean_links
    where id = v_uid
    returning * into v_updated;

    if not found then
        raise exception 'Perfil no encontrado';
    end if;

    return v_updated;
end;
$function$;

REVOKE ALL ON FUNCTION public.update_my_profile(text, text, text, text, boolean, jsonb, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_my_profile(text, text, text, text, boolean, jsonb, boolean) TO authenticated, service_role;
