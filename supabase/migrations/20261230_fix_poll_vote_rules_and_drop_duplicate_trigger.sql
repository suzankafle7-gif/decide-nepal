-- 1. Remove duplicate vote_count trigger (enforce_poll_vote_rules already updates vote_count)
DROP TRIGGER IF EXISTS trg_sync_poll_vote_count ON public.poll_votes;

-- 2. Fix cascade deletes, object/id safety, and "0" vs "option-0" matching
CREATE OR REPLACE FUNCTION public.enforce_poll_vote_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_poll RECORD;
  v_options jsonb;
  v_elem RECORD;
  v_option jsonb;
  v_new_options jsonb := '[]'::jsonb;
  v_target_poll_id uuid;
  v_old_option_id text;
  v_new_option_id text;
  v_has_exact_old boolean := false;
  v_has_exact_new boolean := false;
  v_matches_old boolean;
  v_matches_new boolean;
  v_votes int;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_target_poll_id := NEW.poll_id;
    v_new_option_id := NEW.option_id;
  ELSIF TG_OP = 'UPDATE' THEN
    v_target_poll_id := NEW.poll_id;
    v_old_option_id := OLD.option_id;
    v_new_option_id := NEW.option_id;
  ELSIF TG_OP = 'DELETE' THEN
    v_target_poll_id := OLD.poll_id;
    v_old_option_id := OLD.option_id;
  END IF;

  SELECT id, is_closed, expires_at, options, vote_count
    INTO v_poll
    FROM public.polls
   WHERE id = v_target_poll_id
   FOR UPDATE;

  -- Allow parent poll cascade deletes to finish cleanly
  IF NOT FOUND THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    RAISE EXCEPTION 'Poll % does not exist', v_target_poll_id;
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    IF v_poll.is_closed OR (v_poll.expires_at IS NOT NULL AND v_poll.expires_at <= now()) THEN
      RAISE EXCEPTION 'Voting is closed for this poll';
    END IF;
  END IF;

  v_options := COALESCE(v_poll.options, '[]'::jsonb);

  IF v_old_option_id IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(v_options) e(val)
      WHERE jsonb_typeof(e.val) = 'object'
        AND e.val->>'id' = v_old_option_id
    ) INTO v_has_exact_old;
  END IF;

  IF v_new_option_id IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(v_options) e(val)
      WHERE jsonb_typeof(e.val) = 'object'
        AND e.val->>'id' = v_new_option_id
    ) INTO v_has_exact_new;
  END IF;

  IF TG_OP = 'INSERT' THEN
    FOR v_elem IN
      SELECT val, ord FROM jsonb_array_elements(v_options) WITH ORDINALITY AS t(val, ord)
    LOOP
      v_option := v_elem.val;
      IF jsonb_typeof(v_option) = 'object' THEN
        v_matches_new := CASE
          WHEN v_has_exact_new THEN v_option->>'id' = v_new_option_id
          ELSE (v_option->>'id' = 'option-' || v_new_option_id OR (v_elem.ord - 1)::text = v_new_option_id)
        END;
        IF v_matches_new THEN
          v_votes := COALESCE((v_option->>'votes')::int, 0) + 1;
          v_option := jsonb_set(v_option, '{votes}', to_jsonb(v_votes));
        END IF;
      END IF;
      v_new_options := v_new_options || jsonb_build_array(v_option);
    END LOOP;

    UPDATE public.polls
       SET options = v_new_options,
           vote_count = COALESCE(vote_count, 0) + 1
     WHERE id = v_target_poll_id;

    RETURN NEW;

  ELSIF TG_OP = 'UPDATE' AND v_old_option_id IS DISTINCT FROM v_new_option_id THEN
    FOR v_elem IN
      SELECT val, ord FROM jsonb_array_elements(v_options) WITH ORDINALITY AS t(val, ord)
    LOOP
      v_option := v_elem.val;
      IF jsonb_typeof(v_option) = 'object' THEN
        v_matches_old := CASE
          WHEN v_has_exact_old THEN v_option->>'id' = v_old_option_id
          ELSE (v_option->>'id' = 'option-' || v_old_option_id OR (v_elem.ord - 1)::text = v_old_option_id)
        END;
        v_matches_new := CASE
          WHEN v_has_exact_new THEN v_option->>'id' = v_new_option_id
          ELSE (v_option->>'id' = 'option-' || v_new_option_id OR (v_elem.ord - 1)::text = v_new_option_id)
        END;
        IF v_matches_old THEN
          v_votes := GREATEST(COALESCE((v_option->>'votes')::int, 0) - 1, 0);
          v_option := jsonb_set(v_option, '{votes}', to_jsonb(v_votes));
        ELSIF v_matches_new THEN
          v_votes := COALESCE((v_option->>'votes')::int, 0) + 1;
          v_option := jsonb_set(v_option, '{votes}', to_jsonb(v_votes));
        END IF;
      END IF;
      v_new_options := v_new_options || jsonb_build_array(v_option);
    END LOOP;

    UPDATE public.polls
       SET options = v_new_options
     WHERE id = v_target_poll_id;

    RETURN NEW;

  ELSIF TG_OP = 'DELETE' THEN
    FOR v_elem IN
      SELECT val, ord FROM jsonb_array_elements(v_options) WITH ORDINALITY AS t(val, ord)
    LOOP
      v_option := v_elem.val;
      IF jsonb_typeof(v_option) = 'object' THEN
        v_matches_old := CASE
          WHEN v_has_exact_old THEN v_option->>'id' = v_old_option_id
          ELSE (v_option->>'id' = 'option-' || v_old_option_id OR (v_elem.ord - 1)::text = v_old_option_id)
        END;
        IF v_matches_old THEN
          v_votes := GREATEST(COALESCE((v_option->>'votes')::int, 0) - 1, 0);
          v_option := jsonb_set(v_option, '{votes}', to_jsonb(v_votes));
        END IF;
      END IF;
      v_new_options := v_new_options || jsonb_build_array(v_option);
    END LOOP;

    UPDATE public.polls
       SET options = v_new_options,
           vote_count = GREATEST(COALESCE(vote_count, 0) - 1, 0)
     WHERE id = v_target_poll_id;

    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$function$;
