--
-- PostgreSQL database dump
--

CREATE EXTENSION IF NOT EXISTS vector;

-- Dumped from database version 15.4
--

-- Dumped by pg_dump version 18.2

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: btree_gin; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS btree_gin WITH SCHEMA public;


--
-- Name: EXTENSION btree_gin; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION btree_gin IS 'support for indexing common datatypes in GIN';


--
-- Name: pg_trgm; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;


--
-- Name: EXTENSION pg_trgm; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pg_trgm IS 'text similarity measurement and index searching based on trigrams';


--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


--
-- Name: anonymize_user_data(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.anonymize_user_data(target_user_id uuid) RETURNS void
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Original cleanup (unchanged)
    DELETE FROM user_stats WHERE user_id = target_user_id;
    DELETE FROM oauth_connections WHERE user_id = target_user_id;
    DELETE FROM user_notification_preferences WHERE user_id = target_user_id;
    DELETE FROM user_preferences_ml WHERE user_id = target_user_id;
    DELETE FROM user_preferred_subjects WHERE user_id = target_user_id;
    DELETE FROM payment_methods WHERE user_id = target_user_id;
    DELETE FROM push_tokens WHERE user_id = target_user_id;
    DELETE FROM bookmarks WHERE user_id = target_user_id;
    DELETE FROM reading_progress WHERE user_id = target_user_id;
    DELETE FROM quiz_attempts WHERE user_id = target_user_id;
    DELETE FROM concept_mastery WHERE user_id = target_user_id;
    DELETE FROM learning_paths WHERE user_id = target_user_id;
    DELETE FROM ai_feedback WHERE user_id = target_user_id;
    DELETE FROM group_members WHERE user_id = target_user_id;
    DELETE FROM user_achievements WHERE user_id = target_user_id;
    DELETE FROM notifications WHERE user_id = target_user_id;
    DELETE FROM learning_sessions WHERE user_id = target_user_id;

    -- NEW: teacher-specific cleanup
    DELETE FROM course_cohort_enrollments WHERE student_id = target_user_id;
    DELETE FROM teacher_profiles WHERE user_id = target_user_id;
    UPDATE course_cohorts SET status = 'archived' WHERE teacher_id = target_user_id;

    -- Original soft-deletes (unchanged)
    UPDATE documents SET deleted_at = NOW() WHERE user_id = target_user_id;
    UPDATE chat_messages SET deleted_at = NOW() WHERE user_id = target_user_id;
    UPDATE study_groups SET creator_user_id = NULL WHERE creator_user_id = target_user_id;
    UPDATE shared_resources SET shared_by_user_id = NULL WHERE shared_by_user_id = target_user_id;
    UPDATE transactions SET user_id = NULL WHERE user_id = target_user_id;

    -- Anonymize user record (unchanged)
    UPDATE users SET
        email = CONCAT('deleted_', target_user_id, '@anonymized.local'),
        password_hash = 'DELETED',
        first_name = 'Deleted',
        last_name = 'User',
        phone_number = NULL,
        bio = NULL,
        date_of_birth = NULL,
        profile_picture_url = NULL,
        preferences = '{}'::JSONB,
        email_verification_token = NULL,
        password_reset_token = NULL,
        account_status = 'deleted',
        deleted_at = NOW()
    WHERE user_id = target_user_id;
END;
$$;


ALTER FUNCTION public.anonymize_user_data(target_user_id uuid) OWNER TO postgres;

--
-- Name: award_coins(uuid, integer, character varying, uuid, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.award_coins(p_user_id uuid, p_amount integer, p_transaction_type character varying, p_reference_id uuid DEFAULT NULL::uuid, p_description text DEFAULT NULL::text) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_new_balance INTEGER;
BEGIN
    -- Insert or update user_coins
    INSERT INTO user_coins (user_id, total_coins, coins_earned_lifetime)
    VALUES (p_user_id, p_amount, p_amount)
    ON CONFLICT (user_id) DO UPDATE
    SET 
        total_coins = user_coins.total_coins + p_amount,
        coins_earned_lifetime = user_coins.coins_earned_lifetime + p_amount,
        last_updated_at = NOW()
    RETURNING total_coins INTO v_new_balance;
    
    -- Record transaction
    INSERT INTO coin_transactions (user_id, amount, transaction_type, reference_id, description, balance_after)
    VALUES (p_user_id, p_amount, p_transaction_type, p_reference_id, p_description, v_new_balance);
END;
$$;


ALTER FUNCTION public.award_coins(p_user_id uuid, p_amount integer, p_transaction_type character varying, p_reference_id uuid, p_description text) OWNER TO postgres;

--
-- Name: award_contest_coins(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.award_contest_coins(p_contest_id uuid) RETURNS void
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Award coins to all participants who haven't claimed yet
    INSERT INTO coin_transactions (user_id, amount, transaction_type, reference_id, description, balance_after)
    SELECT 
        cl.user_id,
        cl.coins_earned,
        'contest_reward',
        p_contest_id,
        format('Contest reward - Rank #%s', cl.rank),
        COALESCE(uc.total_coins, 0) + cl.coins_earned
    FROM contest_leaderboard cl
    LEFT JOIN user_coins uc ON cl.user_id = uc.user_id
    WHERE cl.contest_id = p_contest_id 
    AND cl.coins_claimed = false
    AND cl.coins_earned > 0;
    
    -- Update user_coins
    INSERT INTO user_coins (user_id, total_coins, coins_earned_lifetime)
    SELECT 
        cl.user_id,
        cl.coins_earned,
        cl.coins_earned
    FROM contest_leaderboard cl
    WHERE cl.contest_id = p_contest_id 
    AND cl.coins_claimed = false
    ON CONFLICT (user_id) DO UPDATE
    SET 
        total_coins = user_coins.total_coins + EXCLUDED.total_coins,
        coins_earned_lifetime = user_coins.coins_earned_lifetime + EXCLUDED.coins_earned_lifetime,
        last_updated_at = NOW();
    
    -- Mark as claimed
    UPDATE contest_leaderboard
    SET coins_claimed = true
    WHERE contest_id = p_contest_id;
END;
$$;


ALTER FUNCTION public.award_contest_coins(p_contest_id uuid) OWNER TO postgres;

--
-- Name: cleanup_expired_rate_limits(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.cleanup_expired_rate_limits() RETURNS integer
    LANGUAGE plpgsql
    AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM rate_limits WHERE reset_at < NOW();
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$;


ALTER FUNCTION public.cleanup_expired_rate_limits() OWNER TO postgres;

--
-- Name: convert_points_to_coins(uuid, integer); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.convert_points_to_coins(p_user_id uuid, p_points_to_convert integer) RETURNS boolean
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_available_points INTEGER;
    v_conversion_rate INTEGER;
    v_coins_to_award INTEGER;
BEGIN
    -- Get user's convertible points and conversion rate
    SELECT points_convertible, conversion_rate
    INTO v_available_points, v_conversion_rate
    FROM global_leaderboard
    WHERE user_id = p_user_id;
    
    IF v_available_points IS NULL OR v_available_points < p_points_to_convert THEN
        RETURN FALSE;
    END IF;
    
    -- Calculate coins
    v_coins_to_award := p_points_to_convert / v_conversion_rate;
    
    IF v_coins_to_award = 0 THEN
        RETURN FALSE;
    END IF;
    
    -- Update leaderboard
    UPDATE global_leaderboard
    SET 
        points_convertible = points_convertible - (v_coins_to_award * v_conversion_rate),
        last_updated_at = NOW()
    WHERE user_id = p_user_id;
    
    -- Award coins
    PERFORM award_coins(
        p_user_id,
        v_coins_to_award,
        'leaderboard_conversion',
        NULL,
        format('Converted %s points to %s coins', v_coins_to_award * v_conversion_rate, v_coins_to_award)
    );
    
    RETURN TRUE;
END;
$$;


ALTER FUNCTION public.convert_points_to_coins(p_user_id uuid, p_points_to_convert integer) OWNER TO postgres;

--
-- Name: recalculate_daily_streaks(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.recalculate_daily_streaks() RETURNS void
    LANGUAGE plpgsql
    AS $$
BEGIN
    WITH active_users_today AS (
        SELECT DISTINCT user_id
        FROM learning_sessions
        WHERE start_time >= DATE_TRUNC('day', NOW())
          AND start_time < DATE_TRUNC('day', NOW()) + INTERVAL '1 day'
    ),
    user_streak_data AS (
        SELECT
            u.user_id,
            COALESCE(us.last_study_date, '1970-01-01') as last_study_date,
            COALESCE(us.current_streak_days, 0) as current_streak_days,
            COALESCE(us.longest_streak_days, 0) as longest_streak_days
        FROM active_users_today u
        LEFT JOIN user_stats us ON u.user_id = us.user_id
    ),
    updated_streaks AS (
        SELECT
            user_id,
            CASE
                WHEN last_study_date = CURRENT_DATE - 1 THEN current_streak_days + 1
                ELSE 1
            END as new_current_streak,
            CASE
                WHEN last_study_date = CURRENT_DATE - 1 THEN GREATEST(longest_streak_days, current_streak_days + 1)
                ELSE GREATEST(longest_streak_days, 1)
            END as new_longest_streak
        FROM user_streak_data
        WHERE last_study_date < CURRENT_DATE -- Only update if they haven't been updated today
    )
    UPDATE user_stats us
    SET
        current_streak_days = upd.new_current_streak,
        longest_streak_days = upd.new_longest_streak,
        last_study_date = CURRENT_DATE
    FROM updated_streaks upd
    WHERE us.user_id = upd.user_id;

    -- Handle users who have no stats entry yet
    INSERT INTO user_stats (user_id, last_study_date, current_streak_days, longest_streak_days)
    SELECT user_id, CURRENT_DATE, 1, 1
    FROM active_users_today
    ON CONFLICT (user_id) DO NOTHING;

END;
$$;


ALTER FUNCTION public.recalculate_daily_streaks() OWNER TO postgres;

--
-- Name: spend_coins(uuid, integer, character varying, uuid, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.spend_coins(p_user_id uuid, p_amount integer, p_transaction_type character varying, p_reference_id uuid DEFAULT NULL::uuid, p_description text DEFAULT NULL::text) RETURNS boolean
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_current_balance INTEGER;
    v_new_balance INTEGER;
BEGIN
    -- Check if user has enough coins
    SELECT total_coins INTO v_current_balance
    FROM user_coins
    WHERE user_id = p_user_id;
    
    IF v_current_balance IS NULL OR v_current_balance < p_amount THEN
        RETURN FALSE;
    END IF;
    
    -- Deduct coins
    UPDATE user_coins
    SET 
        total_coins = total_coins - p_amount,
        coins_spent_lifetime = coins_spent_lifetime + p_amount,
        last_updated_at = NOW()
    WHERE user_id = p_user_id
    RETURNING total_coins INTO v_new_balance;
    
    -- Record transaction (negative amount)
    INSERT INTO coin_transactions (user_id, amount, transaction_type, reference_id, description, balance_after)
    VALUES (p_user_id, -p_amount, p_transaction_type, p_reference_id, p_description, v_new_balance);
    
    RETURN TRUE;
END;
$$;


ALTER FUNCTION public.spend_coins(p_user_id uuid, p_amount integer, p_transaction_type character varying, p_reference_id uuid, p_description text) OWNER TO postgres;

--
-- Name: update_contest_leaderboard(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_contest_leaderboard(p_contest_id uuid) RETURNS void
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Delete existing entries
    DELETE FROM contest_leaderboard WHERE contest_id = p_contest_id;
    
    -- Recalculate leaderboard
    INSERT INTO contest_leaderboard (
        contest_id,
        user_id,
        total_score,
        problems_solved,
        total_time_seconds,
        last_submission_at,
        rank
    )
    SELECT 
        p_contest_id,
        cs.user_id,
        SUM(cs.score) as total_score,
        COUNT(DISTINCT CASE WHEN cs.is_correct THEN cs.problem_id END) as problems_solved,
        SUM(cs.time_taken_seconds) as total_time_seconds,
        MAX(cs.submitted_at) as last_submission_at,
        ROW_NUMBER() OVER (
            ORDER BY 
                SUM(cs.score) DESC,
                SUM(cs.time_taken_seconds) ASC
        ) as rank
    FROM contest_submissions cs
    WHERE cs.contest_id = p_contest_id
    GROUP BY cs.user_id;
    
    -- Award coins based on ranking
    UPDATE contest_leaderboard cl
    SET coins_earned = CASE
        WHEN cl.rank = 1 THEN c.first_place_coins
        WHEN cl.rank = 2 THEN c.second_place_coins
        WHEN cl.rank = 3 THEN c.third_place_coins
        ELSE c.participation_coins
    END
    FROM contests c
    WHERE cl.contest_id = c.contest_id AND cl.contest_id = p_contest_id;
END;
$$;


ALTER FUNCTION public.update_contest_leaderboard(p_contest_id uuid) OWNER TO postgres;

--
-- Name: update_global_leaderboard(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_global_leaderboard() RETURNS void
    LANGUAGE plpgsql
    AS $$
BEGIN
    INSERT INTO global_leaderboard (
        user_id,
        total_points,
        contest_points,
        contests_participated,
        contests_won,
        total_problems_solved,
        points_convertible
    )
    SELECT 
        u.user_id,
        -- Calculate total points from various sources
        COALESCE(contest_stats.total_contest_points, 0) + 
        COALESCE(quiz_stats.total_quiz_points, 0) as total_points,
        COALESCE(contest_stats.total_contest_points, 0) as contest_points,
        COALESCE(contest_stats.contests_count, 0) as contests_participated,
        COALESCE(contest_stats.first_place_count, 0) as contests_won,
        COALESCE(contest_stats.total_solved, 0) as total_problems_solved,
        COALESCE(contest_stats.total_contest_points, 0) + 
        COALESCE(quiz_stats.total_quiz_points, 0) as points_convertible
    FROM users u
    LEFT JOIN (
        SELECT 
            user_id,
            COUNT(*) as contests_count,
            SUM(total_score) as total_contest_points,
            SUM(CASE WHEN rank = 1 THEN 1 ELSE 0 END) as first_place_count,
            SUM(problems_solved) as total_solved
        FROM contest_leaderboard
        GROUP BY user_id
    ) contest_stats ON u.user_id = contest_stats.user_id
    LEFT JOIN (
        SELECT 
            user_id,
            SUM(score_percentage) as total_quiz_points
        FROM quiz_attempts
        GROUP BY user_id
    ) quiz_stats ON u.user_id = quiz_stats.user_id
    ON CONFLICT (user_id) DO UPDATE
    SET 
        total_points = EXCLUDED.total_points,
        contest_points = EXCLUDED.contest_points,
        contests_participated = EXCLUDED.contests_participated,
        contests_won = EXCLUDED.contests_won,
        total_problems_solved = EXCLUDED.total_problems_solved,
        points_convertible = EXCLUDED.points_convertible,
        last_updated_at = NOW();
    
    -- Update rankings
    WITH ranked_users AS (
        SELECT 
            user_id,
            ROW_NUMBER() OVER (ORDER BY total_points DESC, contests_won DESC) as new_rank
        FROM global_leaderboard
    )
    UPDATE global_leaderboard gl
    SET global_rank = ru.new_rank
    FROM ranked_users ru
    WHERE gl.user_id = ru.user_id;
END;
$$;


ALTER FUNCTION public.update_global_leaderboard() OWNER TO postgres;

--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION public.update_updated_at_column() OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: achievements; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.achievements (
    achievement_id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(100) NOT NULL,
    description text,
    icon_url character varying(512),
    category character varying(50),
    points integer DEFAULT 0,
    requirements jsonb NOT NULL,
    rarity character varying(20),
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.achievements OWNER TO postgres;

--
-- Name: ai_assistance_usage; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ai_assistance_usage (
    usage_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    assistance_type character varying(50) NOT NULL,
    coins_spent integer NOT NULL,
    learning_session_id uuid,
    document_id uuid,
    question_id uuid,
    contest_id uuid,
    metadata jsonb,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.ai_assistance_usage OWNER TO postgres;

--
-- Name: ai_feedback; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ai_feedback (
    feedback_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    content_type character varying(50) NOT NULL,
    rating integer,
    feedback_text text,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.ai_feedback OWNER TO postgres;

--
-- Name: ai_feedback_chat; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ai_feedback_chat (
    feedback_id uuid NOT NULL,
    message_id uuid NOT NULL
);


ALTER TABLE public.ai_feedback_chat OWNER TO postgres;

--
-- Name: ai_feedback_notes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ai_feedback_notes (
    feedback_id uuid NOT NULL,
    note_id uuid NOT NULL
);


ALTER TABLE public.ai_feedback_notes OWNER TO postgres;

--
-- Name: ai_feedback_questions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ai_feedback_questions (
    feedback_id uuid NOT NULL,
    question_id uuid NOT NULL
);


ALTER TABLE public.ai_feedback_questions OWNER TO postgres;

--
-- Name: bookmarks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.bookmarks (
    bookmark_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    document_id uuid NOT NULL,
    section_id uuid,
    note text,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.bookmarks OWNER TO postgres;

--
-- Name: chat_messages; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.chat_messages (
    message_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    learning_session_id uuid,
    role character varying(20) NOT NULL,
    message_text text NOT NULL,
    metadata jsonb,
    created_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone
);


ALTER TABLE public.chat_messages OWNER TO postgres;

--
-- Name: coin_prices; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.coin_prices (
    price_id uuid DEFAULT gen_random_uuid() NOT NULL,
    feature_name character varying(100) NOT NULL,
    description text,
    coin_cost integer NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT coin_prices_coin_cost_check CHECK ((coin_cost > 0))
);


ALTER TABLE public.coin_prices OWNER TO postgres;

--
-- Name: coin_transactions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.coin_transactions (
    transaction_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    amount integer NOT NULL,
    transaction_type character varying(50) NOT NULL,
    reference_id uuid,
    description text,
    balance_after integer NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.coin_transactions OWNER TO postgres;

--
-- Name: colleges; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.colleges (
    college_id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(255) NOT NULL,
    slug character varying(100) NOT NULL,
    domain character varying(100),
    logo_url character varying(512),
    address text,
    subscription_plan character varying(50) DEFAULT 'basic'::character varying NOT NULL,
    subscription_expires_at timestamp with time zone,
    is_active boolean DEFAULT true,
    preferences jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT colleges_subscription_plan_check CHECK (((subscription_plan)::text = ANY ((ARRAY['basic'::character varying, 'standard'::character varying, 'premium'::character varying, 'enterprise'::character varying])::text[])))
);


ALTER TABLE public.colleges OWNER TO postgres;

--
-- Name: TABLE colleges; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.colleges IS 'B2B client entity. Each college licenses the platform for its students & teachers.';


--
-- Name: concept_relationships; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.concept_relationships (
    relationship_id uuid DEFAULT gen_random_uuid() NOT NULL,
    concept_a uuid NOT NULL,
    concept_b uuid NOT NULL,
    relationship_type character varying(50) NOT NULL,
    strength numeric(3,2) DEFAULT 0.5
);


ALTER TABLE public.concept_relationships OWNER TO postgres;

--
-- Name: contest_leaderboard; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.contest_leaderboard (
    leaderboard_id uuid DEFAULT gen_random_uuid() NOT NULL,
    contest_id uuid NOT NULL,
    user_id uuid NOT NULL,
    total_score integer DEFAULT 0,
    problems_solved integer DEFAULT 0,
    total_time_seconds integer DEFAULT 0,
    penalty_time_seconds integer DEFAULT 0,
    rank integer,
    rank_change integer,
    coins_earned integer DEFAULT 0,
    coins_claimed boolean DEFAULT false,
    last_submission_at timestamp with time zone,
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.contest_leaderboard OWNER TO postgres;

--
-- Name: contest_problems; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.contest_problems (
    problem_id uuid DEFAULT gen_random_uuid() NOT NULL,
    contest_id uuid NOT NULL,
    problem_number integer NOT NULL,
    title character varying(255) NOT NULL,
    description text NOT NULL,
    difficulty character varying(20) NOT NULL,
    max_score integer DEFAULT 100 NOT NULL,
    question_type character varying(50) NOT NULL,
    question_text text NOT NULL,
    options jsonb,
    correct_answer text,
    test_cases jsonb,
    topic_tags text[],
    estimated_time_minutes integer,
    acceptance_rate numeric(5,2),
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.contest_problems OWNER TO postgres;

--
-- Name: contest_registrations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.contest_registrations (
    registration_id uuid DEFAULT gen_random_uuid() NOT NULL,
    contest_id uuid NOT NULL,
    user_id uuid NOT NULL,
    registered_at timestamp with time zone DEFAULT now(),
    status character varying(20) DEFAULT 'registered'::character varying,
    CONSTRAINT contest_registrations_status_check CHECK (((status)::text = ANY ((ARRAY['registered'::character varying, 'participated'::character varying, 'no_show'::character varying, 'disqualified'::character varying])::text[])))
);


ALTER TABLE public.contest_registrations OWNER TO postgres;

--
-- Name: contest_submissions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.contest_submissions (
    submission_id uuid DEFAULT gen_random_uuid() NOT NULL,
    contest_id uuid NOT NULL,
    problem_id uuid NOT NULL,
    user_id uuid NOT NULL,
    answer_text text,
    answer_data jsonb,
    submitted_at timestamp with time zone DEFAULT now(),
    score integer DEFAULT 0,
    max_score integer NOT NULL,
    is_correct boolean,
    time_taken_seconds integer,
    grading_status character varying(20) DEFAULT 'pending'::character varying,
    graded_at timestamp with time zone,
    graded_by uuid,
    feedback text,
    language character varying(20),
    execution_time_ms integer,
    memory_used_kb integer,
    CONSTRAINT contest_submissions_grading_status_check CHECK (((grading_status)::text = ANY ((ARRAY['pending'::character varying, 'graded'::character varying, 'reviewing'::character varying, 'disputed'::character varying])::text[])))
);


ALTER TABLE public.contest_submissions OWNER TO postgres;

--
-- Name: contests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.contests (
    contest_id uuid DEFAULT gen_random_uuid() NOT NULL,
    title character varying(255) NOT NULL,
    description text,
    contest_type character varying(50) DEFAULT 'regular'::character varying NOT NULL,
    difficulty_level character varying(20),
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone NOT NULL,
    duration_minutes integer NOT NULL,
    max_participants integer,
    current_participants integer DEFAULT 0,
    is_public boolean DEFAULT true,
    registration_required boolean DEFAULT false,
    registration_deadline timestamp with time zone,
    first_place_coins integer DEFAULT 500,
    second_place_coins integer DEFAULT 300,
    third_place_coins integer DEFAULT 200,
    participation_coins integer DEFAULT 50,
    reward_distribution jsonb,
    status character varying(20) DEFAULT 'upcoming'::character varying,
    subject_id uuid,
    grade_id uuid,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT contests_status_check CHECK (((status)::text = ANY ((ARRAY['upcoming'::character varying, 'active'::character varying, 'completed'::character varying, 'cancelled'::character varying])::text[]))),
    CONSTRAINT valid_contest_time CHECK ((end_time > start_time))
);


ALTER TABLE public.contests OWNER TO postgres;

CREATE TABLE public.document_metadata (
    metadata_id uuid DEFAULT gen_random_uuid() NOT NULL,
    document_id uuid NOT NULL,
    key character varying(100) NOT NULL,
    value jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.document_metadata OWNER TO postgres;

--
-- Name: TABLE document_metadata; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.document_metadata IS 'Generic metadata for documents, including AI-generated master summaries and index data.';


--
-- Name: document_sections; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.document_sections (
    section_id uuid DEFAULT gen_random_uuid() NOT NULL,
    document_id uuid NOT NULL,
    section_number integer NOT NULL,
    section_title character varying(255),
    content_text text,
    embedding vector(1536),
    parent_section_id uuid,
    depth_level integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.document_sections OWNER TO postgres;

--
-- Name: concepts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.concepts (
    concept_id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(255) NOT NULL,
    description text,
    subject_id uuid,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.concepts OWNER TO postgres;

--
-- Name: section_concepts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.section_concepts (
    concept_id uuid NOT NULL,
    concept_id uuid NOT NULL,
    relevance_score numeric(3,2) DEFAULT 1.0
);


ALTER TABLE public.section_concepts OWNER TO postgres;

--
-- Name: documents; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.documents (
    document_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    created_by_user_id uuid,
    title character varying(255) NOT NULL,
    source_type character varying(50) NOT NULL,
    source_url character varying(512),
    file_path character varying(512),
    file_size_bytes bigint,
    file_hash character varying(64),
    subject_id uuid,
    grade_id uuid,
    language character varying(20) DEFAULT 'en'::character varying,
    processing_status character varying(20) DEFAULT 'pending'::character varying,
    is_public boolean DEFAULT false,
    quality_score numeric(3,2),
    view_count integer DEFAULT 0,
    bookmark_count integer DEFAULT 0,
    download_count integer DEFAULT 0,
    estimated_read_time_minutes integer,
    created_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone,
    course_cohort_id uuid,
    uploaded_by_role character varying(20) DEFAULT 'student'::character varying,
    CONSTRAINT doc_uploaded_by_role_check CHECK (((uploaded_by_role)::text = ANY ((ARRAY['student'::character varying, 'teacher'::character varying, 'platform_admin'::character varying])::text[])))
);


ALTER TABLE public.documents OWNER TO postgres;

--
-- Name: feature_flags; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.feature_flags (
    flag_id uuid DEFAULT gen_random_uuid() NOT NULL,
    flag_name character varying(100) NOT NULL,
    description text,
    is_enabled boolean DEFAULT false,
    rollout_percentage integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.feature_flags OWNER TO postgres;

--
-- Name: generated_notes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.generated_notes (
    note_id uuid DEFAULT gen_random_uuid() NOT NULL,
    learning_session_id uuid NOT NULL,
    user_id uuid,
    document_id uuid,
    section_id uuid,
    title character varying(255),
    content jsonb NOT NULL,
    user_edited boolean DEFAULT false,
    is_shared boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.generated_notes OWNER TO postgres;

--
-- Name: global_leaderboard; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.global_leaderboard (
    user_id uuid NOT NULL,
    total_points integer DEFAULT 0,
    contest_points integer DEFAULT 0,
    quiz_points integer DEFAULT 0,
    study_points integer DEFAULT 0,
    contests_participated integer DEFAULT 0,
    contests_won integer DEFAULT 0,
    total_problems_solved integer DEFAULT 0,
    global_rank integer,
    weekly_rank integer,
    monthly_rank integer,
    points_convertible integer DEFAULT 0,
    conversion_rate integer DEFAULT 10,
    last_updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.global_leaderboard OWNER TO postgres;

--
-- Name: grade_levels; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.grade_levels (
    grade_id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(50) NOT NULL,
    slug character varying(50) NOT NULL,
    curriculum_type character varying(50) NOT NULL,
    display_order integer NOT NULL,
    description text,
    age_range character varying(20),
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.grade_levels OWNER TO postgres;

--
-- Name: group_members; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.group_members (
    group_id uuid NOT NULL,
    user_id uuid NOT NULL,
    role character varying(20) DEFAULT 'member'::character varying,
    joined_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.group_members OWNER TO postgres;

--
-- Name: learning_path_sections; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.learning_path_sections (
    path_id uuid NOT NULL,
    concept_id uuid NOT NULL,
    "position" integer NOT NULL
);


ALTER TABLE public.learning_path_sections OWNER TO postgres;

--
-- Name: learning_paths; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.learning_paths (
    path_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    name character varying(255) NOT NULL,
    description text,
    completion_percentage numeric(5,2) DEFAULT 0,
    is_template boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.learning_paths OWNER TO postgres;

--
-- Name: note_versions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.note_versions (
    version_id uuid DEFAULT gen_random_uuid() NOT NULL,
    note_id uuid NOT NULL,
    content jsonb NOT NULL,
    version_number integer NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.note_versions OWNER TO postgres;

--
-- Name: notification_templates; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.notification_templates (
    template_id uuid DEFAULT gen_random_uuid() NOT NULL,
    template_name character varying(100) NOT NULL,
    channel character varying(20) NOT NULL,
    subject_template text,
    body_template text NOT NULL,
    variables jsonb,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.notification_templates OWNER TO postgres;

--
-- Name: notifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.notifications (
    notification_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    template_id uuid,
    channel character varying(20) NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying,
    subject text,
    body text NOT NULL,
    scheduled_for timestamp with time zone,
    sent_at timestamp with time zone,
    read_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.notifications OWNER TO postgres;

--
-- Name: oauth_connections; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.oauth_connections (
    connection_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    provider character varying(50) NOT NULL,
    provider_user_id character varying(255) NOT NULL,
    access_token text,
    refresh_token text,
    token_expires_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.oauth_connections OWNER TO postgres;

--
-- Name: payment_methods; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.payment_methods (
    payment_method_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    payment_provider character varying(50) NOT NULL,
    provider_payment_method_id character varying(255) NOT NULL,
    card_last4 character varying(4),
    card_brand character varying(20),
    expiry_month integer,
    expiry_year integer,
    is_default boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.payment_methods OWNER TO postgres;

--
-- Name: push_tokens; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.push_tokens (
    token_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    device_token text NOT NULL,
    device_type character varying(20) NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.push_tokens OWNER TO postgres;

--
-- Name: questions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.questions (
    question_id uuid DEFAULT gen_random_uuid() NOT NULL,
    learning_session_id uuid,
    document_id uuid,
    course_cohort_id uuid,
    session_knowledge_unit_id uuid,
    question_text text NOT NULL,
    question_type character varying(50) NOT NULL,
    difficulty_level character varying(20),
    options jsonb,
    correct_answer text,
    explanation text,
    concept_tags text[],
    ai_generated boolean DEFAULT true,
    times_used integer DEFAULT 0,
    average_score numeric(5,2),
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.questions OWNER TO postgres;

--
-- Name: quiz_assignments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quiz_assignments (
    assignment_id uuid DEFAULT gen_random_uuid() NOT NULL,
    quiz_id uuid NOT NULL,
    course_cohort_id uuid NOT NULL,
    assigned_by uuid NOT NULL,
    assigned_at timestamp with time zone DEFAULT now(),
    available_from timestamp with time zone,
    available_until timestamp with time zone,
    is_mandatory boolean DEFAULT true,
    max_attempts integer DEFAULT 1,
    weight_in_grading numeric(5,2),
    status character varying(20) DEFAULT 'scheduled'::character varying NOT NULL,
    CONSTRAINT qa_status_check CHECK (((status)::text = ANY ((ARRAY['scheduled'::character varying, 'active'::character varying, 'closed'::character varying, 'cancelled'::character varying])::text[]))),
    CONSTRAINT qa_valid_window CHECK (((available_until IS NULL) OR (available_from IS NULL) OR (available_until > available_from)))
);


ALTER TABLE public.quiz_assignments OWNER TO postgres;

--
-- Name: TABLE quiz_assignments; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.quiz_assignments IS 'Assigns a quiz_definition to a course_cohort. Controls availability window and attempt limits.';


--
-- Name: quiz_attempt_questions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quiz_attempt_questions (
    attempt_id uuid NOT NULL,
    question_id uuid NOT NULL
);


ALTER TABLE public.quiz_attempt_questions OWNER TO postgres;

--
-- Name: quiz_attempts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quiz_attempts (
    attempt_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    learning_session_id uuid,
    quiz_type character varying(50),
    start_time timestamp with time zone DEFAULT now(),
    end_time timestamp with time zone,
    score_percentage numeric(5,2),
    created_at timestamp with time zone DEFAULT now(),
    assignment_id uuid,
    course_cohort_id uuid,
    attempt_number integer DEFAULT 1
);


ALTER TABLE public.quiz_attempts OWNER TO postgres;

--
-- Name: quiz_definitions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.quiz_definitions (
    quiz_id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_by uuid NOT NULL,
    college_id uuid NOT NULL,
    course_cohort_id uuid,
    title character varying(255) NOT NULL,
    description text,
    quiz_type character varying(30) DEFAULT 'mixed'::character varying NOT NULL,
    time_limit_minutes integer,
    total_marks integer,
    pass_marks integer,
    shuffle_questions boolean DEFAULT true,
    show_answers_after boolean DEFAULT true,
    is_published boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT qd_type_check CHECK (((quiz_type)::text = ANY ((ARRAY['objective'::character varying, 'subjective'::character varying, 'mixed'::character varying])::text[])))
);


ALTER TABLE public.quiz_definitions OWNER TO postgres;

--
-- Name: TABLE quiz_definitions; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.quiz_definitions IS 'Teacher-authored quiz templates. Separate from quiz_attempts (which track student performance).';


--
-- Name: reading_progress; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.reading_progress (
    user_id uuid NOT NULL,
    document_id uuid NOT NULL,
    current_section_id uuid,
    completion_percentage numeric(5,2) DEFAULT 0.0,
    last_read_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.reading_progress OWNER TO postgres;

--
-- Name: learning_session_documents; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.learning_session_documents (
    learning_session_id uuid NOT NULL,
    document_id uuid NOT NULL,
    added_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.learning_session_documents OWNER TO postgres;

--
-- Name: learning_session_knowledge_units; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.learning_session_knowledge_units (
    sku_id uuid DEFAULT gen_random_uuid() NOT NULL,
    learning_session_id uuid NOT NULL,
    source_type character varying(30) NOT NULL,
    source_ref_id uuid,
    content_text text NOT NULL,
    embedding vector(1536),
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.learning_session_knowledge_units OWNER TO postgres;

--
-- Name: shared_resource_documents; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.shared_resource_documents (
    resource_id uuid NOT NULL,
    document_id uuid NOT NULL
);


ALTER TABLE public.shared_resource_documents OWNER TO postgres;

--
-- Name: shared_resource_notes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.shared_resource_notes (
    resource_id uuid NOT NULL,
    note_id uuid NOT NULL
);


ALTER TABLE public.shared_resource_notes OWNER TO postgres;

--
-- Name: shared_resources; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.shared_resources (
    resource_id uuid DEFAULT gen_random_uuid() NOT NULL,
    group_id uuid NOT NULL,
    shared_by_user_id uuid,
    resource_type character varying(50) NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.shared_resources OWNER TO postgres;

--
-- Name: course_cohort_enrollments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.course_cohort_enrollments (
    enrollment_id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    course_cohort_id uuid NOT NULL,
    enrolled_at timestamp with time zone DEFAULT now(),
    enrolled_by character varying(20) DEFAULT 'self'::character varying NOT NULL,
    status character varying(20) DEFAULT 'active'::character varying NOT NULL,
    completion_pct numeric(5,2) DEFAULT 0.0,
    last_active_at timestamp with time zone,
    dropped_at timestamp with time zone,
    CONSTRAINT course_cohort_enrollments_enrolled_by_check CHECK (((enrolled_by)::text = ANY ((ARRAY['self'::character varying, 'teacher'::character varying, 'college_admin'::character varying, 'import'::character varying])::text[]))),
    CONSTRAINT course_cohort_enrollments_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'completed'::character varying, 'dropped'::character varying, 'suspended'::character varying])::text[])))
);


ALTER TABLE public.course_cohort_enrollments OWNER TO postgres;

--
-- Name: TABLE course_cohort_enrollments; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.course_cohort_enrollments IS 'Junction table: student ↔ course_cohort. Tracks enrollment status and progress.';


--
-- Name: study_groups; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.study_groups (
    group_id uuid DEFAULT gen_random_uuid() NOT NULL,
    group_name character varying(255) NOT NULL,
    description text,
    creator_user_id uuid,
    is_active boolean DEFAULT true,
    is_public boolean DEFAULT false,
    join_code character varying(10),
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.study_groups OWNER TO postgres;

--
-- Name: learning_sessions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.learning_sessions (
    learning_session_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    course_cohort_id uuid,
    start_time timestamp with time zone DEFAULT now() NOT NULL,
    end_time timestamp with time zone,
    duration_minutes integer,
    learning_session_type character varying(50),
    is_public boolean DEFAULT false,
    is_system_generated boolean DEFAULT false,
    focus_score numeric(3,2),
    notes_created_count integer DEFAULT 0,
    questions_asked_count integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.learning_sessions OWNER TO postgres;

--
-- Name: subjective_marking_schemes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.subjective_marking_schemes (
    scheme_id uuid DEFAULT gen_random_uuid() NOT NULL,
    question_id uuid NOT NULL,
    created_by uuid NOT NULL,
    total_marks integer NOT NULL,
    key_points jsonb NOT NULL,
    grading_rubric text,
    example_good_answer text,
    example_bad_answer text,
    strictness_level character varying(20) DEFAULT 'moderate'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT sms_strictness_check CHECK (((strictness_level)::text = ANY ((ARRAY['lenient'::character varying, 'moderate'::character varying, 'strict'::character varying])::text[])))
);


ALTER TABLE public.subjective_marking_schemes OWNER TO postgres;

--
-- Name: TABLE subjective_marking_schemes; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.subjective_marking_schemes IS 'AI grading instructions per subjective question. Defined by teacher at quiz creation time.';


--
-- Name: subjects; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.subjects (
    subject_id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(100) NOT NULL,
    slug character varying(100) NOT NULL,
    description text,
    parent_subject_id uuid,
    display_order integer DEFAULT 0,
    is_active boolean DEFAULT true,
    icon_url character varying(512),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.subjects OWNER TO postgres;

--
-- Name: subscriptions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.subscriptions (
    subscription_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    plan_name character varying(50) NOT NULL,
    billing_cycle character varying(20) NOT NULL,
    amount numeric(10,2) NOT NULL,
    currency character varying(3) DEFAULT 'INR'::character varying,
    status character varying(20) DEFAULT 'active'::character varying,
    current_period_start timestamp with time zone NOT NULL,
    current_period_end timestamp with time zone NOT NULL,
    cancel_at_period_end boolean DEFAULT false,
    cancelled_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.subscriptions OWNER TO postgres;

--
-- Name: teacher_profiles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.teacher_profiles (
    user_id uuid NOT NULL,
    college_id uuid NOT NULL,
    employee_id character varying(100),
    department character varying(150),
    designation character varying(150),
    bio text,
    specializations text[],
    is_verified boolean DEFAULT false,
    verified_at timestamp with time zone,
    verified_by uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.teacher_profiles OWNER TO postgres;

--
-- Name: TABLE teacher_profiles; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.teacher_profiles IS '1:1 extension of users for role=teacher. Stores faculty-specific metadata.';


--
-- Name: course_cohort_documents; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.course_cohort_documents (
    course_cohort_id uuid NOT NULL,
    document_id uuid NOT NULL,
    display_order integer DEFAULT 0 NOT NULL,
    is_mandatory boolean DEFAULT true,
    unlock_after_pct numeric(5,2) DEFAULT 0.0,
    added_at timestamp with time zone DEFAULT now(),
    added_by uuid,
    CONSTRAINT tsd_unlock_pct_check CHECK (((unlock_after_pct >= (0)::numeric) AND (unlock_after_pct <= (100)::numeric)))
);


ALTER TABLE public.course_cohort_documents OWNER TO postgres;

--
-- Name: TABLE course_cohort_documents; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.course_cohort_documents IS 'Links course_cohorts to documents. Controls display order and progressive unlock.';


--
-- Name: course_cohorts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.course_cohorts (
    course_cohort_id uuid DEFAULT gen_random_uuid() NOT NULL,
    teacher_id uuid NOT NULL,
    college_id uuid NOT NULL,
    subject_id uuid,
    grade_id uuid,
    title character varying(255) NOT NULL,
    description text,
    course_cohort_code character varying(20) NOT NULL,
    course_cohort_type character varying(30) DEFAULT 'progressive'::character varying NOT NULL,
    status character varying(20) DEFAULT 'draft'::character varying NOT NULL,
    starts_at timestamp with time zone,
    ends_at timestamp with time zone,
    max_students integer,
    is_public boolean DEFAULT false,
    visibility character varying(20) DEFAULT 'private'::character varying,
    allow_self_enroll boolean DEFAULT true,
    preferences jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT course_cohorts_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'active'::character varying, 'archived'::character varying, 'completed'::character varying])::text[]))),
    CONSTRAINT course_cohorts_type_check CHECK (((course_cohort_type)::text = ANY ((ARRAY['progressive'::character varying, 'complete'::character varying, 'restricted'::character varying])::text[]))),
    CONSTRAINT course_cohorts_valid_dates CHECK (((ends_at IS NULL) OR (starts_at IS NULL) OR (ends_at > starts_at)))
);


ALTER TABLE public.course_cohorts OWNER TO postgres;

--
-- Name: TABLE course_cohorts; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.course_cohorts IS 'A "class session" created by a teacher. Students enroll, documents + quizzes are attached. Not to be confused with learning_sessions which tracks individual student reading time.';


--
-- Name: concept_mastery; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.concept_mastery (
    user_id uuid NOT NULL,
    concept_id uuid NOT NULL,
    mastery_level integer DEFAULT 0,
    last_reviewed_at timestamp with time zone,
    next_review_at timestamp with time zone,
    ease_factor numeric(3,2) DEFAULT 2.5,
    interval_days integer DEFAULT 1
);


ALTER TABLE public.concept_mastery OWNER TO postgres;

--
-- Name: transactions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.transactions (
    transaction_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    subscription_id uuid,
    amount numeric(10,2) NOT NULL,
    currency character varying(3) DEFAULT 'INR'::character varying,
    status character varying(20) NOT NULL,
    payment_provider character varying(50),
    provider_transaction_id character varying(255),
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.transactions OWNER TO postgres;

--
-- Name: user_achievements; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_achievements (
    user_achievement_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    achievement_id uuid NOT NULL,
    earned_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.user_achievements OWNER TO postgres;

--
-- Name: user_answers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_answers (
    answer_id uuid DEFAULT gen_random_uuid() NOT NULL,
    attempt_id uuid NOT NULL,
    question_id uuid,
    user_answer text,
    is_correct boolean,
    time_taken_seconds integer,
    answered_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.user_answers OWNER TO postgres;

--
-- Name: user_coins; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_coins (
    user_id uuid NOT NULL,
    total_coins integer DEFAULT 0,
    coins_earned_lifetime integer DEFAULT 0,
    coins_spent_lifetime integer DEFAULT 0,
    last_updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT user_coins_total_coins_check CHECK ((total_coins >= 0))
);


ALTER TABLE public.user_coins OWNER TO postgres;

--
-- Name: user_notification_preferences; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_notification_preferences (
    user_id uuid NOT NULL,
    email_enabled boolean DEFAULT true,
    push_enabled boolean DEFAULT true,
    sms_enabled boolean DEFAULT false,
    in_app_enabled boolean DEFAULT true,
    study_reminders boolean DEFAULT true,
    quiz_reminders boolean DEFAULT true,
    streak_notifications boolean DEFAULT true,
    achievement_notifications boolean DEFAULT true,
    group_notifications boolean DEFAULT true,
    marketing_emails boolean DEFAULT false,
    updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.user_notification_preferences OWNER TO postgres;

--
-- Name: user_preferences_ml; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_preferences_ml (
    user_id uuid NOT NULL,
    learning_style character varying(50),
    preferred_difficulty character varying(20),
    study_time_preference character varying(20),
    session_duration_preference integer,
    embedding vector(1536),
    last_updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.user_preferences_ml OWNER TO postgres;

--
-- Name: user_preferred_subjects; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_preferred_subjects (
    user_id uuid NOT NULL,
    subject_id uuid NOT NULL,
    preference_order integer,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.user_preferred_subjects OWNER TO postgres;

--
-- Name: user_stats; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_stats (
    user_id uuid NOT NULL,
    total_study_time_minutes integer DEFAULT 0,
    total_quizzes_taken integer DEFAULT 0,
    average_quiz_score numeric(5,2) DEFAULT 0.0,
    current_streak_days integer DEFAULT 0,
    longest_streak_days integer DEFAULT 0,
    topics_mastered_count integer DEFAULT 0,
    last_study_date date,
    total_notes_created integer DEFAULT 0,
    total_documents_uploaded integer DEFAULT 0,
    total_questions_answered integer DEFAULT 0,
    last_updated_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.user_stats OWNER TO postgres;

--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    user_id uuid DEFAULT gen_random_uuid() NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    first_name character varying(100) NOT NULL,
    last_name character varying(100) NOT NULL,
    phone_number character varying(20),
    date_of_birth date,
    profile_picture_url character varying(512),
    bio text,
    subscription_tier character varying(50) DEFAULT 'free'::character varying,
    subscription_expires_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now(),
    last_login_at timestamp with time zone,
    account_status character varying(20) DEFAULT 'active'::character varying,
    deleted_at timestamp with time zone,
    onboarding_completed boolean DEFAULT false,
    onboarding_step character varying(50),
    preferences jsonb DEFAULT '{}'::jsonb,
    timezone character varying(50) DEFAULT 'UTC'::character varying,
    language_preference character varying(10) DEFAULT 'en'::character varying,
    monthly_ai_queries integer DEFAULT 0,
    last_query_reset timestamp with time zone DEFAULT now(),
    email_verified boolean DEFAULT false,
    email_verification_token character varying(255),
    email_verification_expires timestamp with time zone,
    password_reset_token character varying(255),
    password_reset_expires timestamp with time zone,
    role character varying(30) DEFAULT 'student'::character varying NOT NULL,
    college_id uuid,
    CONSTRAINT users_account_status_check CHECK (((account_status)::text = ANY ((ARRAY['active'::character varying, 'suspended'::character varying, 'deleted'::character varying, 'banned'::character varying])::text[]))),
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['student'::character varying, 'teacher'::character varying, 'college_admin'::character varying, 'platform_admin'::character varying])::text[]))),
    CONSTRAINT users_subscription_tier_check CHECK (((subscription_tier)::text = ANY ((ARRAY['free'::character varying, 'basic'::character varying, 'premium'::character varying, 'enterprise'::character varying])::text[]))),
    CONSTRAINT valid_email CHECK (((email)::text ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'::text))
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: COLUMN users.role; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.users.role IS 'student | teacher | college_admin | platform_admin';


--
-- Name: COLUMN users.college_id; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON COLUMN public.users.college_id IS 'Which college this user belongs to. NULL for platform-level admins.';


--
-- Name: v_student_enrolled_sessions; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_student_enrolled_sessions AS
 SELECT se.student_id,
    se.course_cohort_id,
    ts.title AS session_title,
    ts.course_cohort_type,
    ts.status AS session_status,
    se.status AS enrollment_status,
    se.completion_pct,
    se.enrolled_at,
    (((u.first_name)::text || ' '::text) || (u.last_name)::text) AS teacher_name,
    s.name AS subject_name,
    count(DISTINCT tsd.document_id) AS total_documents,
    count(DISTINCT qa.assignment_id) FILTER (WHERE ((qa.status)::text = 'active'::text)) AS active_quizzes
   FROM (((((public.course_cohort_enrollments se
     JOIN public.course_cohorts ts ON ((se.course_cohort_id = ts.course_cohort_id)))
     JOIN public.users u ON ((ts.teacher_id = u.user_id)))
     LEFT JOIN public.subjects s ON ((ts.subject_id = s.subject_id)))
     LEFT JOIN public.course_cohort_documents tsd ON ((ts.course_cohort_id = tsd.course_cohort_id)))
     LEFT JOIN public.quiz_assignments qa ON ((ts.course_cohort_id = qa.course_cohort_id)))
  GROUP BY se.student_id, se.course_cohort_id, ts.title, ts.course_cohort_type, ts.status, se.status, se.completion_pct, se.enrolled_at, u.first_name, u.last_name, s.name;


ALTER VIEW public.v_student_enrolled_sessions OWNER TO postgres;

--
-- Name: VIEW v_student_enrolled_sessions; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON VIEW public.v_student_enrolled_sessions IS 'Student dashboard: all enrolled teacher sessions with progress and quiz availability.';


--
-- Name: v_course_cohort_overview; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_course_cohort_overview AS
SELECT
    NULL::uuid AS learning_session_id,
    NULL::uuid AS teacher_id,
    NULL::text AS teacher_name,
    NULL::character varying(255) AS college_name,
    NULL::character varying(255) AS session_title,
    NULL::character varying(30) AS course_cohort_type,
    NULL::character varying(20) AS status,
    NULL::timestamp with time zone AS starts_at,
    NULL::timestamp with time zone AS ends_at,
    NULL::bigint AS active_students,
    NULL::bigint AS document_count,
    NULL::bigint AS quiz_count;


ALTER VIEW public.v_course_cohort_overview OWNER TO postgres;

--
-- Name: VIEW v_course_cohort_overview; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON VIEW public.v_course_cohort_overview IS 'Teacher dashboard: session stats with student count, doc count, quiz count.';


--
-- Name: achievements achievements_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.achievements
    ADD CONSTRAINT achievements_name_key UNIQUE (name);


--
-- Name: achievements achievements_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.achievements
    ADD CONSTRAINT achievements_pkey PRIMARY KEY (achievement_id);


--
-- Name: ai_assistance_usage ai_assistance_usage_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_assistance_usage
    ADD CONSTRAINT ai_assistance_usage_pkey PRIMARY KEY (usage_id);


--
-- Name: ai_feedback_chat ai_feedback_chat_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_feedback_chat
    ADD CONSTRAINT ai_feedback_chat_pkey PRIMARY KEY (feedback_id, message_id);


--
-- Name: ai_feedback_notes ai_feedback_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_feedback_notes
    ADD CONSTRAINT ai_feedback_notes_pkey PRIMARY KEY (feedback_id, note_id);


--
-- Name: ai_feedback ai_feedback_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_feedback
    ADD CONSTRAINT ai_feedback_pkey PRIMARY KEY (feedback_id);


--
-- Name: ai_feedback_questions ai_feedback_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_feedback_questions
    ADD CONSTRAINT ai_feedback_questions_pkey PRIMARY KEY (feedback_id, question_id);


--
-- Name: bookmarks bookmarks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookmarks
    ADD CONSTRAINT bookmarks_pkey PRIMARY KEY (bookmark_id);


--
-- Name: chat_messages chat_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chat_messages
    ADD CONSTRAINT chat_messages_pkey PRIMARY KEY (message_id);


--
-- Name: coin_prices coin_prices_feature_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.coin_prices
    ADD CONSTRAINT coin_prices_feature_name_key UNIQUE (feature_name);


--
-- Name: coin_prices coin_prices_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.coin_prices
    ADD CONSTRAINT coin_prices_pkey PRIMARY KEY (price_id);


--
-- Name: coin_transactions coin_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.coin_transactions
    ADD CONSTRAINT coin_transactions_pkey PRIMARY KEY (transaction_id);


--
-- Name: colleges colleges_domain_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.colleges
    ADD CONSTRAINT colleges_domain_key UNIQUE (domain);


--
-- Name: colleges colleges_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.colleges
    ADD CONSTRAINT colleges_pkey PRIMARY KEY (college_id);


--
-- Name: colleges colleges_slug_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.colleges
    ADD CONSTRAINT colleges_slug_key UNIQUE (slug);


--
-- Name: concept_relationships concept_relationships_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.concept_relationships
    ADD CONSTRAINT concept_relationships_pkey PRIMARY KEY (relationship_id);


--
-- Name: contest_leaderboard contest_leaderboard_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contest_leaderboard
    ADD CONSTRAINT contest_leaderboard_pkey PRIMARY KEY (leaderboard_id);


--
-- Name: contest_problems contest_problems_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contest_problems
    ADD CONSTRAINT contest_problems_pkey PRIMARY KEY (problem_id);


--
-- Name: contest_registrations contest_registrations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contest_registrations
    ADD CONSTRAINT contest_registrations_pkey PRIMARY KEY (registration_id);


--
-- Name: contest_submissions contest_submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contest_submissions
    ADD CONSTRAINT contest_submissions_pkey PRIMARY KEY (submission_id);


--
-- Name: contests contests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contests
    ADD CONSTRAINT contests_pkey PRIMARY KEY (contest_id);


--
-- Name: document_sections document_sections_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_sections
    ADD CONSTRAINT document_sections_pkey PRIMARY KEY (section_id);


ALTER TABLE ONLY public.document_metadata
    ADD CONSTRAINT document_metadata_pkey PRIMARY KEY (metadata_id);

ALTER TABLE ONLY public.document_metadata
    ADD CONSTRAINT document_metadata_unique_key UNIQUE (document_id, key);

CREATE INDEX idx_document_metadata_doc ON public.document_metadata USING btree (document_id);

ALTER TABLE ONLY public.document_metadata
    ADD CONSTRAINT document_metadata_document_id_fkey FOREIGN KEY (document_id) REFERENCES public.documents(document_id) ON DELETE CASCADE;

--
-- Name: documents documents_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT documents_pkey PRIMARY KEY (document_id);


--
-- Name: feature_flags feature_flags_flag_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.feature_flags
    ADD CONSTRAINT feature_flags_flag_name_key UNIQUE (flag_name);


--
-- Name: feature_flags feature_flags_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.feature_flags
    ADD CONSTRAINT feature_flags_pkey PRIMARY KEY (flag_id);


--
-- Name: generated_notes generated_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.generated_notes
    ADD CONSTRAINT generated_notes_pkey PRIMARY KEY (note_id);


--
-- Name: global_leaderboard global_leaderboard_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.global_leaderboard
    ADD CONSTRAINT global_leaderboard_pkey PRIMARY KEY (user_id);


--
-- Name: grade_levels grade_levels_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.grade_levels
    ADD CONSTRAINT grade_levels_name_key UNIQUE (name);


--
-- Name: grade_levels grade_levels_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.grade_levels
    ADD CONSTRAINT grade_levels_pkey PRIMARY KEY (grade_id);


--
-- Name: grade_levels grade_levels_slug_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.grade_levels
    ADD CONSTRAINT grade_levels_slug_key UNIQUE (slug);


--
-- Name: group_members group_members_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.group_members
    ADD CONSTRAINT group_members_pkey PRIMARY KEY (group_id, user_id);


--
-- Name: learning_path_sections learning_path_sections_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_path_sections
    ADD CONSTRAINT learning_path_sections_pkey PRIMARY KEY (path_id, section_id);


--
-- Name: learning_paths learning_paths_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_paths
    ADD CONSTRAINT learning_paths_pkey PRIMARY KEY (path_id);


--
-- Name: note_versions note_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.note_versions
    ADD CONSTRAINT note_versions_pkey PRIMARY KEY (version_id);


--
-- Name: notification_templates notification_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notification_templates
    ADD CONSTRAINT notification_templates_pkey PRIMARY KEY (template_id);


--
-- Name: notification_templates notification_templates_template_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notification_templates
    ADD CONSTRAINT notification_templates_template_name_key UNIQUE (template_name);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (notification_id);


--
-- Name: oauth_connections oauth_connections_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.oauth_connections
    ADD CONSTRAINT oauth_connections_pkey PRIMARY KEY (connection_id);


--
-- Name: payment_methods payment_methods_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment_methods
    ADD CONSTRAINT payment_methods_pkey PRIMARY KEY (payment_method_id);


--
-- Name: push_tokens push_tokens_device_token_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.push_tokens
    ADD CONSTRAINT push_tokens_device_token_key UNIQUE (device_token);


--
-- Name: push_tokens push_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.push_tokens
    ADD CONSTRAINT push_tokens_pkey PRIMARY KEY (token_id);


--
-- Name: questions questions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.questions
    ADD CONSTRAINT questions_pkey PRIMARY KEY (question_id);


--
-- Name: quiz_assignments quiz_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_assignments
    ADD CONSTRAINT quiz_assignments_pkey PRIMARY KEY (assignment_id);


--
-- Name: quiz_assignments quiz_assignments_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_assignments
    ADD CONSTRAINT quiz_assignments_unique UNIQUE (quiz_id, course_cohort_id);


--
-- Name: quiz_attempt_questions quiz_attempt_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempt_questions
    ADD CONSTRAINT quiz_attempt_questions_pkey PRIMARY KEY (attempt_id, question_id);


--
-- Name: quiz_attempts quiz_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_pkey PRIMARY KEY (attempt_id);


--
-- Name: quiz_definitions quiz_definitions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_definitions
    ADD CONSTRAINT quiz_definitions_pkey PRIMARY KEY (quiz_id);


--
-- Name: reading_progress reading_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reading_progress
    ADD CONSTRAINT reading_progress_pkey PRIMARY KEY (user_id, document_id);


--
-- Name: learning_session_documents learning_session_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_session_documents
    ADD CONSTRAINT learning_session_documents_pkey PRIMARY KEY (learning_session_id, document_id);


--
-- Name: learning_session_knowledge_units learning_session_knowledge_units_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_session_knowledge_units
    ADD CONSTRAINT learning_session_knowledge_units_pkey PRIMARY KEY (sku_id);


--
-- Name: shared_resource_documents shared_resource_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.shared_resource_documents
    ADD CONSTRAINT shared_resource_documents_pkey PRIMARY KEY (resource_id, document_id);


--
-- Name: shared_resource_notes shared_resource_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.shared_resource_notes
    ADD CONSTRAINT shared_resource_notes_pkey PRIMARY KEY (resource_id, note_id);


--
-- Name: shared_resources shared_resources_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.shared_resources
    ADD CONSTRAINT shared_resources_pkey PRIMARY KEY (resource_id);


--
-- Name: subjective_marking_schemes sms_question_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subjective_marking_schemes
    ADD CONSTRAINT sms_question_id_key UNIQUE (question_id);


--
-- Name: course_cohort_enrollments course_cohort_enrollments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_cohort_enrollments
    ADD CONSTRAINT course_cohort_enrollments_pkey PRIMARY KEY (enrollment_id);


--
-- Name: course_cohort_enrollments course_cohort_enrollments_unique; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_cohort_enrollments
    ADD CONSTRAINT course_cohort_enrollments_unique UNIQUE (student_id, course_cohort_id);


--
-- Name: study_groups study_groups_join_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.study_groups
    ADD CONSTRAINT study_groups_join_code_key UNIQUE (join_code);


--
-- Name: study_groups study_groups_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.study_groups
    ADD CONSTRAINT study_groups_pkey PRIMARY KEY (group_id);


--
-- Name: learning_sessions learning_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_sessions
    ADD CONSTRAINT learning_sessions_pkey PRIMARY KEY (learning_session_id);


--
-- Name: subjective_marking_schemes subjective_marking_schemes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subjective_marking_schemes
    ADD CONSTRAINT subjective_marking_schemes_pkey PRIMARY KEY (scheme_id);


--
-- Name: subjects subjects_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subjects
    ADD CONSTRAINT subjects_name_key UNIQUE (name);


--
-- Name: subjects subjects_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subjects
    ADD CONSTRAINT subjects_pkey PRIMARY KEY (subject_id);


--
-- Name: subjects subjects_slug_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subjects
    ADD CONSTRAINT subjects_slug_key UNIQUE (slug);


--
-- Name: subscriptions subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_pkey PRIMARY KEY (subscription_id);


--
-- Name: teacher_profiles teacher_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_profiles
    ADD CONSTRAINT teacher_profiles_pkey PRIMARY KEY (user_id);


--
-- Name: course_cohort_documents course_cohort_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_cohort_documents
    ADD CONSTRAINT course_cohort_documents_pkey PRIMARY KEY (course_cohort_id, document_id);


--
-- Name: course_cohorts course_cohorts_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_cohorts
    ADD CONSTRAINT course_cohorts_code_key UNIQUE (course_cohort_code);


--
-- Name: course_cohorts course_cohorts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_cohorts
    ADD CONSTRAINT course_cohorts_pkey PRIMARY KEY (course_cohort_id);


--
-- Name: concepts concepts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.concepts
    ADD CONSTRAINT concepts_pkey PRIMARY KEY (concept_id);


--
-- Name: concepts concepts_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.concepts
    ADD CONSTRAINT concepts_name_key UNIQUE (name);


--
-- Name: section_concepts section_concepts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.section_concepts
    ADD CONSTRAINT section_concepts_pkey PRIMARY KEY (section_id, concept_id);


--
-- Name: concept_mastery concept_mastery_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.concept_mastery
    ADD CONSTRAINT concept_mastery_pkey PRIMARY KEY (user_id, concept_id);


--
-- Name: transactions transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.transactions
    ADD CONSTRAINT transactions_pkey PRIMARY KEY (transaction_id);


--
-- Name: concept_relationships unique_concept_pair; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.concept_relationships
    ADD CONSTRAINT unique_concept_pair UNIQUE (concept_a, concept_b);


--
-- Name: contest_problems unique_contest_problem_number; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contest_problems
    ADD CONSTRAINT unique_contest_problem_number UNIQUE (contest_id, problem_number);


--
-- Name: contest_leaderboard unique_contest_user_leaderboard; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contest_leaderboard
    ADD CONSTRAINT unique_contest_user_leaderboard UNIQUE (contest_id, user_id);


--
-- Name: oauth_connections unique_provider_user; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.oauth_connections
    ADD CONSTRAINT unique_provider_user UNIQUE (provider, provider_user_id);


--
-- Name: document_sections unique_section_per_doc; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_sections
    ADD CONSTRAINT unique_section_per_doc UNIQUE (document_id, section_number);


--
-- Name: user_achievements unique_user_achievement; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_achievements
    ADD CONSTRAINT unique_user_achievement UNIQUE (user_id, achievement_id);


--
-- Name: bookmarks unique_user_bookmark; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookmarks
    ADD CONSTRAINT unique_user_bookmark UNIQUE (user_id, document_id);


--
-- Name: contest_registrations unique_user_contest; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contest_registrations
    ADD CONSTRAINT unique_user_contest UNIQUE (contest_id, user_id);


--
-- Name: user_achievements user_achievements_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_achievements
    ADD CONSTRAINT user_achievements_pkey PRIMARY KEY (user_achievement_id);


--
-- Name: user_answers user_answers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_answers
    ADD CONSTRAINT user_answers_pkey PRIMARY KEY (answer_id);


--
-- Name: user_coins user_coins_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_coins
    ADD CONSTRAINT user_coins_pkey PRIMARY KEY (user_id);


--
-- Name: user_notification_preferences user_notification_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_notification_preferences
    ADD CONSTRAINT user_notification_preferences_pkey PRIMARY KEY (user_id);


--
-- Name: user_preferences_ml user_preferences_ml_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_preferences_ml
    ADD CONSTRAINT user_preferences_ml_pkey PRIMARY KEY (user_id);


--
-- Name: user_preferred_subjects user_preferred_subjects_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_preferred_subjects
    ADD CONSTRAINT user_preferred_subjects_pkey PRIMARY KEY (user_id, subject_id);


--
-- Name: user_stats user_stats_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_stats
    ADD CONSTRAINT user_stats_pkey PRIMARY KEY (user_id);


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (user_id);


--
-- Name: idx_ai_usage_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_ai_usage_user ON public.ai_assistance_usage USING btree (user_id, created_at DESC);


--
-- Name: idx_chat_session; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_chat_session ON public.chat_messages USING btree (learning_session_id) WHERE (deleted_at IS NULL);


--
-- Name: idx_chat_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_chat_user ON public.chat_messages USING btree (user_id) WHERE (user_id IS NOT NULL);


--
-- Name: idx_coin_transactions_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_coin_transactions_user ON public.coin_transactions USING btree (user_id, created_at DESC);


--
-- Name: idx_contest_problems_contest; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_contest_problems_contest ON public.contest_problems USING btree (contest_id, problem_number);


--
-- Name: idx_contests_status_time; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_contests_status_time ON public.contests USING btree (status, start_time);


--
-- Name: idx_contests_subject; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_contests_subject ON public.contests USING btree (subject_id) WHERE (subject_id IS NOT NULL);


--
-- Name: idx_documents_course_cohort; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_documents_course_cohort ON public.documents USING btree (course_cohort_id) WHERE (course_cohort_id IS NOT NULL);


--
-- Name: idx_documents_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_documents_user_id ON public.documents USING btree (user_id) WHERE (deleted_at IS NULL);


--
-- Name: idx_global_leaderboard_rank; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_global_leaderboard_rank ON public.global_leaderboard USING btree (global_rank);


--
-- Name: idx_leaderboard_contest_rank; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_leaderboard_contest_rank ON public.contest_leaderboard USING btree (contest_id, rank);


--
-- Name: idx_leaderboard_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_leaderboard_user ON public.contest_leaderboard USING btree (user_id);


--
-- Name: idx_mastery_review; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mastery_review ON public.concept_mastery USING btree (user_id, next_review_at) WHERE (next_review_at IS NOT NULL);


--
-- Name: idx_notes_session; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notes_session ON public.generated_notes USING btree (learning_session_id);


--
-- Name: idx_notes_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notes_user ON public.generated_notes USING btree (user_id) WHERE (user_id IS NOT NULL);


--
-- Name: idx_notifications_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_notifications_user ON public.notifications USING btree (user_id);


--
-- Name: idx_oauth_user_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_oauth_user_id ON public.oauth_connections USING btree (user_id);


--
-- Name: idx_payment_methods_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_payment_methods_user ON public.payment_methods USING btree (user_id);


--
-- Name: idx_push_tokens_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_push_tokens_user ON public.push_tokens USING btree (user_id);


--
-- Name: idx_qaq_question; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_qaq_question ON public.quiz_attempt_questions USING btree (question_id);


--
-- Name: idx_questions_session; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_questions_session ON public.questions USING btree (learning_session_id);


--
-- Name: idx_quiz_assignments_quiz; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_assignments_quiz ON public.quiz_assignments USING btree (quiz_id);


--
-- Name: idx_quiz_assignments_session; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_assignments_session ON public.quiz_assignments USING btree (course_cohort_id);


--
-- Name: idx_quiz_attempts_assignment; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_attempts_assignment ON public.quiz_attempts USING btree (assignment_id) WHERE (assignment_id IS NOT NULL);


--
-- Name: idx_quiz_attempts_teacher_sess; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_attempts_teacher_sess ON public.quiz_attempts USING btree (course_cohort_id) WHERE (course_cohort_id IS NOT NULL);


--
-- Name: idx_quiz_attempts_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_attempts_user ON public.quiz_attempts USING btree (user_id);


--
-- Name: idx_quiz_definitions_session; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_definitions_session ON public.quiz_definitions USING btree (course_cohort_id) WHERE (course_cohort_id IS NOT NULL);


--
-- Name: idx_quiz_definitions_teacher; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_quiz_definitions_teacher ON public.quiz_definitions USING btree (created_by);


--
-- Name: idx_reading_progress_doc; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_reading_progress_doc ON public.reading_progress USING btree (document_id);


--
-- Name: idx_registrations_contest; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_registrations_contest ON public.contest_registrations USING btree (contest_id);


--
-- Name: idx_registrations_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_registrations_user ON public.contest_registrations USING btree (user_id);


--
-- Name: idx_sections_document; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sections_document ON public.document_sections USING btree (document_id);


--
-- Name: idx_sessions_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sessions_user ON public.learning_sessions USING btree (user_id);


--
-- Name: idx_sku_session; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_sku_session ON public.learning_session_knowledge_units USING btree (learning_session_id);


--
-- Name: idx_course_cohort_enrollments_session; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_course_cohort_enrollments_session ON public.course_cohort_enrollments USING btree (course_cohort_id);


--
-- Name: idx_course_cohort_enrollments_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_course_cohort_enrollments_status ON public.course_cohort_enrollments USING btree (status) WHERE ((status)::text = 'active'::text);


--
-- Name: idx_course_cohort_enrollments_student; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_course_cohort_enrollments_student ON public.course_cohort_enrollments USING btree (student_id);


--
-- Name: idx_subjects_parent; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_subjects_parent ON public.subjects USING btree (parent_subject_id) WHERE (parent_subject_id IS NOT NULL);


--
-- Name: idx_submissions_contest_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_submissions_contest_user ON public.contest_submissions USING btree (contest_id, user_id);


--
-- Name: idx_submissions_problem; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_submissions_problem ON public.contest_submissions USING btree (problem_id);


--
-- Name: idx_subscriptions_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_subscriptions_user ON public.subscriptions USING btree (user_id);


--
-- Name: idx_teacher_profiles_college; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_teacher_profiles_college ON public.teacher_profiles USING btree (college_id);


--
-- Name: idx_course_cohorts_code; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_course_cohorts_code ON public.course_cohorts USING btree (course_cohort_code);


--
-- Name: idx_course_cohorts_college; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_course_cohorts_college ON public.course_cohorts USING btree (college_id);


--
-- Name: idx_course_cohorts_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_course_cohorts_status ON public.course_cohorts USING btree (status);


--
-- Name: idx_course_cohorts_teacher; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_course_cohorts_teacher ON public.course_cohorts USING btree (teacher_id);


--
-- Name: idx_transactions_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_transactions_user ON public.transactions USING btree (user_id);


--
-- Name: idx_tsd_document; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tsd_document ON public.course_cohort_documents USING btree (document_id);


--
-- Name: idx_tsd_session; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_tsd_session ON public.course_cohort_documents USING btree (course_cohort_id, display_order);


--
-- Name: idx_user_answers_attempt; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_user_answers_attempt ON public.user_answers USING btree (attempt_id);


--
-- Name: idx_users_college_id; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_college_id ON public.users USING btree (college_id) WHERE (college_id IS NOT NULL);


--
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_email ON public.users USING btree (email);


--
-- Name: idx_users_role; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_role ON public.users USING btree (role);


--
-- Name: idx_users_verification_token; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_users_verification_token ON public.users USING btree (email_verification_token) WHERE (email_verification_token IS NOT NULL);


--
-- Name: v_course_cohort_overview _RETURN; Type: RULE; Schema: public; Owner: postgres
--

CREATE OR REPLACE VIEW public.v_course_cohort_overview AS
 SELECT ts.course_cohort_id,
    ts.teacher_id,
    (((u.first_name)::text || ' '::text) || (u.last_name)::text) AS teacher_name,
    c.name AS college_name,
    ts.title AS session_title,
    ts.course_cohort_type,
    ts.status,
    ts.starts_at,
    ts.ends_at,
    count(DISTINCT se.student_id) FILTER (WHERE ((se.status)::text = 'active'::text)) AS active_students,
    count(DISTINCT tsd.document_id) AS document_count,
    count(DISTINCT qa_assign.assignment_id) AS quiz_count
   FROM (((((public.course_cohorts ts
     JOIN public.users u ON ((ts.teacher_id = u.user_id)))
     JOIN public.colleges c ON ((ts.college_id = c.college_id)))
     LEFT JOIN public.course_cohort_enrollments se ON ((ts.course_cohort_id = se.course_cohort_id)))
     LEFT JOIN public.course_cohort_documents tsd ON ((ts.course_cohort_id = tsd.course_cohort_id)))
     LEFT JOIN public.quiz_assignments qa_assign ON ((ts.course_cohort_id = qa_assign.course_cohort_id)))
  GROUP BY ts.course_cohort_id, u.first_name, u.last_name, c.name;


--
-- Name: coin_prices trg_coin_prices_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_coin_prices_updated_at BEFORE UPDATE ON public.coin_prices FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: colleges trg_colleges_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_colleges_updated_at BEFORE UPDATE ON public.colleges FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: contests trg_contests_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_contests_updated_at BEFORE UPDATE ON public.contests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: generated_notes trg_notes_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_notes_updated_at BEFORE UPDATE ON public.generated_notes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: quiz_definitions trg_quiz_definitions_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_quiz_definitions_updated_at BEFORE UPDATE ON public.quiz_definitions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: subjective_marking_schemes trg_sms_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_sms_updated_at BEFORE UPDATE ON public.subjective_marking_schemes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: teacher_profiles trg_teacher_profiles_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_teacher_profiles_updated_at BEFORE UPDATE ON public.teacher_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: course_cohorts trg_course_cohorts_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_course_cohorts_updated_at BEFORE UPDATE ON public.course_cohorts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: users trg_users_updated_at; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: ai_assistance_usage ai_assistance_usage_contest_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_assistance_usage
    ADD CONSTRAINT ai_assistance_usage_contest_id_fkey FOREIGN KEY (contest_id) REFERENCES public.contests(contest_id) ON DELETE SET NULL;


--
-- Name: ai_assistance_usage ai_assistance_usage_document_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_assistance_usage
    ADD CONSTRAINT ai_assistance_usage_document_id_fkey FOREIGN KEY (document_id) REFERENCES public.documents(document_id) ON DELETE SET NULL;


--
-- Name: ai_assistance_usage ai_assistance_usage_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_assistance_usage
    ADD CONSTRAINT ai_assistance_usage_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.questions(question_id) ON DELETE SET NULL;


--
-- Name: ai_assistance_usage ai_assistance_usage_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_assistance_usage
    ADD CONSTRAINT ai_assistance_usage_session_id_fkey FOREIGN KEY (learning_session_id) REFERENCES public.learning_sessions(learning_session_id) ON DELETE SET NULL;


--
-- Name: ai_assistance_usage ai_assistance_usage_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_assistance_usage
    ADD CONSTRAINT ai_assistance_usage_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: ai_feedback_chat ai_feedback_chat_feedback_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_feedback_chat
    ADD CONSTRAINT ai_feedback_chat_feedback_id_fkey FOREIGN KEY (feedback_id) REFERENCES public.ai_feedback(feedback_id) ON DELETE CASCADE;


--
-- Name: ai_feedback_chat ai_feedback_chat_message_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_feedback_chat
    ADD CONSTRAINT ai_feedback_chat_message_id_fkey FOREIGN KEY (message_id) REFERENCES public.chat_messages(message_id) ON DELETE CASCADE;


--
-- Name: ai_feedback_notes ai_feedback_notes_feedback_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_feedback_notes
    ADD CONSTRAINT ai_feedback_notes_feedback_id_fkey FOREIGN KEY (feedback_id) REFERENCES public.ai_feedback(feedback_id) ON DELETE CASCADE;


--
-- Name: ai_feedback_notes ai_feedback_notes_note_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_feedback_notes
    ADD CONSTRAINT ai_feedback_notes_note_id_fkey FOREIGN KEY (note_id) REFERENCES public.generated_notes(note_id) ON DELETE CASCADE;


--
-- Name: ai_feedback_questions ai_feedback_questions_feedback_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_feedback_questions
    ADD CONSTRAINT ai_feedback_questions_feedback_id_fkey FOREIGN KEY (feedback_id) REFERENCES public.ai_feedback(feedback_id) ON DELETE CASCADE;


--
-- Name: ai_feedback_questions ai_feedback_questions_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_feedback_questions
    ADD CONSTRAINT ai_feedback_questions_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.questions(question_id) ON DELETE CASCADE;


--
-- Name: ai_feedback ai_feedback_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ai_feedback
    ADD CONSTRAINT ai_feedback_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: bookmarks bookmarks_document_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookmarks
    ADD CONSTRAINT bookmarks_document_id_fkey FOREIGN KEY (document_id) REFERENCES public.documents(document_id) ON DELETE CASCADE;


--
-- Name: bookmarks bookmarks_section_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookmarks
    ADD CONSTRAINT bookmarks_section_id_fkey FOREIGN KEY (section_id) REFERENCES public.concepts(concept_id) ON DELETE SET NULL;


--
-- Name: bookmarks bookmarks_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.bookmarks
    ADD CONSTRAINT bookmarks_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: chat_messages chat_messages_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chat_messages
    ADD CONSTRAINT chat_messages_session_id_fkey FOREIGN KEY (learning_session_id) REFERENCES public.learning_sessions(learning_session_id) ON DELETE SET NULL;


--
-- Name: chat_messages chat_messages_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.chat_messages
    ADD CONSTRAINT chat_messages_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: coin_transactions coin_transactions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.coin_transactions
    ADD CONSTRAINT coin_transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: concept_relationships concept_relationships_concept_a_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.concept_relationships
    ADD CONSTRAINT concept_relationships_concept_a_fkey FOREIGN KEY (concept_a) REFERENCES public.concepts(concept_id) ON DELETE CASCADE;


--
-- Name: concept_relationships concept_relationships_concept_b_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.concept_relationships
    ADD CONSTRAINT concept_relationships_concept_b_fkey FOREIGN KEY (concept_b) REFERENCES public.concepts(concept_id) ON DELETE CASCADE;


--
-- Name: contest_leaderboard contest_leaderboard_contest_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contest_leaderboard
    ADD CONSTRAINT contest_leaderboard_contest_id_fkey FOREIGN KEY (contest_id) REFERENCES public.contests(contest_id) ON DELETE CASCADE;


--
-- Name: contest_leaderboard contest_leaderboard_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contest_leaderboard
    ADD CONSTRAINT contest_leaderboard_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: contest_problems contest_problems_contest_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contest_problems
    ADD CONSTRAINT contest_problems_contest_id_fkey FOREIGN KEY (contest_id) REFERENCES public.contests(contest_id) ON DELETE CASCADE;


--
-- Name: contest_registrations contest_registrations_contest_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contest_registrations
    ADD CONSTRAINT contest_registrations_contest_id_fkey FOREIGN KEY (contest_id) REFERENCES public.contests(contest_id) ON DELETE CASCADE;


--
-- Name: contest_registrations contest_registrations_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contest_registrations
    ADD CONSTRAINT contest_registrations_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: contest_submissions contest_submissions_contest_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contest_submissions
    ADD CONSTRAINT contest_submissions_contest_id_fkey FOREIGN KEY (contest_id) REFERENCES public.contests(contest_id) ON DELETE CASCADE;


--
-- Name: contest_submissions contest_submissions_graded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contest_submissions
    ADD CONSTRAINT contest_submissions_graded_by_fkey FOREIGN KEY (graded_by) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: contest_submissions contest_submissions_problem_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contest_submissions
    ADD CONSTRAINT contest_submissions_problem_id_fkey FOREIGN KEY (problem_id) REFERENCES public.contest_problems(problem_id) ON DELETE CASCADE;


--
-- Name: contest_submissions contest_submissions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contest_submissions
    ADD CONSTRAINT contest_submissions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: contests contests_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contests
    ADD CONSTRAINT contests_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: contests contests_grade_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contests
    ADD CONSTRAINT contests_grade_id_fkey FOREIGN KEY (grade_id) REFERENCES public.grade_levels(grade_id) ON DELETE SET NULL;


--
-- Name: contests contests_subject_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.contests
    ADD CONSTRAINT contests_subject_id_fkey FOREIGN KEY (subject_id) REFERENCES public.subjects(subject_id) ON DELETE SET NULL;


--
-- Name: documents doc_course_cohort_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT doc_course_cohort_fkey FOREIGN KEY (course_cohort_id) REFERENCES public.course_cohorts(course_cohort_id) ON DELETE SET NULL;


--
-- Name: document_sections document_sections_document_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_sections
    ADD CONSTRAINT document_sections_document_id_fkey FOREIGN KEY (document_id) REFERENCES public.documents(document_id) ON DELETE CASCADE;


--
-- Name: document_sections document_sections_parent_section_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_sections
    ADD CONSTRAINT document_sections_parent_section_id_fkey FOREIGN KEY (parent_section_id) REFERENCES public.concepts(concept_id) ON DELETE CASCADE;


--
-- Name: documents documents_created_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT documents_created_by_user_id_fkey FOREIGN KEY (created_by_user_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: documents documents_grade_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT documents_grade_id_fkey FOREIGN KEY (grade_id) REFERENCES public.grade_levels(grade_id) ON DELETE SET NULL;


--
-- Name: documents documents_subject_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT documents_subject_id_fkey FOREIGN KEY (subject_id) REFERENCES public.subjects(subject_id) ON DELETE SET NULL;


--
-- Name: documents documents_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT documents_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: generated_notes generated_notes_document_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.generated_notes
    ADD CONSTRAINT generated_notes_document_id_fkey FOREIGN KEY (document_id) REFERENCES public.documents(document_id) ON DELETE SET NULL;


--
-- Name: generated_notes generated_notes_section_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.generated_notes
    ADD CONSTRAINT generated_notes_section_id_fkey FOREIGN KEY (section_id) REFERENCES public.concepts(concept_id) ON DELETE SET NULL;


--
-- Name: generated_notes generated_notes_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.generated_notes
    ADD CONSTRAINT generated_notes_session_id_fkey FOREIGN KEY (learning_session_id) REFERENCES public.learning_sessions(learning_session_id) ON DELETE CASCADE;


--
-- Name: generated_notes generated_notes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.generated_notes
    ADD CONSTRAINT generated_notes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: global_leaderboard global_leaderboard_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.global_leaderboard
    ADD CONSTRAINT global_leaderboard_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: group_members group_members_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.group_members
    ADD CONSTRAINT group_members_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.study_groups(group_id) ON DELETE CASCADE;


--
-- Name: group_members group_members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.group_members
    ADD CONSTRAINT group_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: learning_path_sections learning_path_sections_path_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_path_sections
    ADD CONSTRAINT learning_path_sections_path_id_fkey FOREIGN KEY (path_id) REFERENCES public.learning_paths(path_id) ON DELETE CASCADE;


--
-- Name: learning_path_sections learning_path_sections_section_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_path_sections
    ADD CONSTRAINT learning_path_sections_section_id_fkey FOREIGN KEY (section_id) REFERENCES public.concepts(concept_id) ON DELETE CASCADE;


--
-- Name: learning_paths learning_paths_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_paths
    ADD CONSTRAINT learning_paths_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: note_versions note_versions_note_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.note_versions
    ADD CONSTRAINT note_versions_note_id_fkey FOREIGN KEY (note_id) REFERENCES public.generated_notes(note_id) ON DELETE CASCADE;


--
-- Name: notifications notifications_template_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_template_id_fkey FOREIGN KEY (template_id) REFERENCES public.notification_templates(template_id) ON DELETE SET NULL;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: oauth_connections oauth_connections_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.oauth_connections
    ADD CONSTRAINT oauth_connections_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: payment_methods payment_methods_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.payment_methods
    ADD CONSTRAINT payment_methods_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: push_tokens push_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.push_tokens
    ADD CONSTRAINT push_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: quiz_assignments qa_assigned_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_assignments
    ADD CONSTRAINT qa_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: quiz_attempts qa_assignment_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT qa_assignment_fkey FOREIGN KEY (assignment_id) REFERENCES public.quiz_assignments(assignment_id) ON DELETE SET NULL;


--
-- Name: quiz_assignments qa_quiz_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_assignments
    ADD CONSTRAINT qa_quiz_fkey FOREIGN KEY (quiz_id) REFERENCES public.quiz_definitions(quiz_id) ON DELETE CASCADE;


--
-- Name: quiz_assignments qa_session_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_assignments
    ADD CONSTRAINT qa_session_fkey FOREIGN KEY (course_cohort_id) REFERENCES public.course_cohorts(course_cohort_id) ON DELETE CASCADE;


--
-- Name: quiz_attempts qa_course_cohort_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT qa_course_cohort_fkey FOREIGN KEY (course_cohort_id) REFERENCES public.course_cohorts(course_cohort_id) ON DELETE SET NULL;


--
-- Name: quiz_definitions qd_college_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_definitions
    ADD CONSTRAINT qd_college_id_fkey FOREIGN KEY (college_id) REFERENCES public.colleges(college_id) ON DELETE CASCADE;


--
-- Name: quiz_definitions qd_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_definitions
    ADD CONSTRAINT qd_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: quiz_definitions qd_session_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_definitions
    ADD CONSTRAINT qd_session_fkey FOREIGN KEY (course_cohort_id) REFERENCES public.course_cohorts(course_cohort_id) ON DELETE SET NULL;


--
-- Name: questions questions_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.questions
    ADD CONSTRAINT questions_session_id_fkey FOREIGN KEY (learning_session_id) REFERENCES public.learning_sessions(learning_session_id) ON DELETE CASCADE;

ALTER TABLE ONLY public.questions
    ADD CONSTRAINT questions_document_id_fkey FOREIGN KEY (document_id) REFERENCES public.documents(document_id) ON DELETE CASCADE;

ALTER TABLE ONLY public.questions
    ADD CONSTRAINT questions_course_cohort_id_fkey FOREIGN KEY (course_cohort_id) REFERENCES public.course_cohorts(course_cohort_id) ON DELETE CASCADE;


--
-- Name: questions questions_session_knowledge_unit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.questions
    ADD CONSTRAINT questions_session_knowledge_unit_id_fkey FOREIGN KEY (session_knowledge_unit_id) REFERENCES public.learning_session_knowledge_units(sku_id) ON DELETE SET NULL;


--
-- Name: quiz_attempt_questions quiz_attempt_questions_attempt_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempt_questions
    ADD CONSTRAINT quiz_attempt_questions_attempt_id_fkey FOREIGN KEY (attempt_id) REFERENCES public.quiz_attempts(attempt_id) ON DELETE CASCADE;


--
-- Name: quiz_attempt_questions quiz_attempt_questions_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempt_questions
    ADD CONSTRAINT quiz_attempt_questions_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.questions(question_id) ON DELETE CASCADE;


--
-- Name: quiz_attempts quiz_attempts_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_session_id_fkey FOREIGN KEY (learning_session_id) REFERENCES public.learning_sessions(learning_session_id) ON DELETE SET NULL;


--
-- Name: quiz_attempts quiz_attempts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: reading_progress reading_progress_current_section_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reading_progress
    ADD CONSTRAINT reading_progress_current_section_id_fkey FOREIGN KEY (current_section_id) REFERENCES public.concepts(concept_id) ON DELETE SET NULL;


--
-- Name: reading_progress reading_progress_document_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reading_progress
    ADD CONSTRAINT reading_progress_document_id_fkey FOREIGN KEY (document_id) REFERENCES public.documents(document_id) ON DELETE CASCADE;


--
-- Name: reading_progress reading_progress_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.reading_progress
    ADD CONSTRAINT reading_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: learning_session_documents learning_session_documents_document_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_session_documents
    ADD CONSTRAINT learning_session_documents_document_id_fkey FOREIGN KEY (document_id) REFERENCES public.documents(document_id) ON DELETE CASCADE;


--
-- Name: learning_session_documents learning_session_documents_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_session_documents
    ADD CONSTRAINT learning_session_documents_session_id_fkey FOREIGN KEY (learning_session_id) REFERENCES public.learning_sessions(learning_session_id) ON DELETE CASCADE;


--
-- Name: learning_session_knowledge_units learning_session_knowledge_units_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_session_knowledge_units
    ADD CONSTRAINT learning_session_knowledge_units_session_id_fkey FOREIGN KEY (learning_session_id) REFERENCES public.learning_sessions(learning_session_id) ON DELETE CASCADE;


--
-- Name: shared_resource_documents shared_resource_documents_document_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.shared_resource_documents
    ADD CONSTRAINT shared_resource_documents_document_id_fkey FOREIGN KEY (document_id) REFERENCES public.documents(document_id) ON DELETE CASCADE;


--
-- Name: shared_resource_documents shared_resource_documents_resource_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.shared_resource_documents
    ADD CONSTRAINT shared_resource_documents_resource_id_fkey FOREIGN KEY (resource_id) REFERENCES public.shared_resources(resource_id) ON DELETE CASCADE;


--
-- Name: shared_resource_notes shared_resource_notes_note_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.shared_resource_notes
    ADD CONSTRAINT shared_resource_notes_note_id_fkey FOREIGN KEY (note_id) REFERENCES public.generated_notes(note_id) ON DELETE CASCADE;


--
-- Name: shared_resource_notes shared_resource_notes_resource_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.shared_resource_notes
    ADD CONSTRAINT shared_resource_notes_resource_id_fkey FOREIGN KEY (resource_id) REFERENCES public.shared_resources(resource_id) ON DELETE CASCADE;


--
-- Name: shared_resources shared_resources_group_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.shared_resources
    ADD CONSTRAINT shared_resources_group_id_fkey FOREIGN KEY (group_id) REFERENCES public.study_groups(group_id) ON DELETE CASCADE;


--
-- Name: shared_resources shared_resources_shared_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.shared_resources
    ADD CONSTRAINT shared_resources_shared_by_user_id_fkey FOREIGN KEY (shared_by_user_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: subjective_marking_schemes sms_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subjective_marking_schemes
    ADD CONSTRAINT sms_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: subjective_marking_schemes sms_question_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subjective_marking_schemes
    ADD CONSTRAINT sms_question_fkey FOREIGN KEY (question_id) REFERENCES public.questions(question_id) ON DELETE CASCADE;


--
-- Name: course_cohort_enrollments course_cohort_enrollments_session_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_cohort_enrollments
    ADD CONSTRAINT course_cohort_enrollments_session_fkey FOREIGN KEY (course_cohort_id) REFERENCES public.course_cohorts(course_cohort_id) ON DELETE CASCADE;


--
-- Name: course_cohort_enrollments course_cohort_enrollments_student_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_cohort_enrollments
    ADD CONSTRAINT course_cohort_enrollments_student_fkey FOREIGN KEY (student_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: study_groups study_groups_creator_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.study_groups
    ADD CONSTRAINT study_groups_creator_user_id_fkey FOREIGN KEY (creator_user_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: learning_sessions learning_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_sessions
    ADD CONSTRAINT learning_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


ALTER TABLE ONLY public.learning_sessions
    ADD CONSTRAINT learning_sessions_course_cohort_id_fkey FOREIGN KEY (course_cohort_id) REFERENCES public.course_cohorts(course_cohort_id) ON DELETE SET NULL;


--
-- Name: subjects subjects_parent_subject_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subjects
    ADD CONSTRAINT subjects_parent_subject_id_fkey FOREIGN KEY (parent_subject_id) REFERENCES public.subjects(subject_id) ON DELETE SET NULL;


--
-- Name: subscriptions subscriptions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.subscriptions
    ADD CONSTRAINT subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: teacher_profiles teacher_profiles_college_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_profiles
    ADD CONSTRAINT teacher_profiles_college_id_fkey FOREIGN KEY (college_id) REFERENCES public.colleges(college_id) ON DELETE CASCADE;


--
-- Name: teacher_profiles teacher_profiles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_profiles
    ADD CONSTRAINT teacher_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: teacher_profiles teacher_profiles_verified_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.teacher_profiles
    ADD CONSTRAINT teacher_profiles_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: course_cohorts course_cohorts_college_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_cohorts
    ADD CONSTRAINT course_cohorts_college_id_fkey FOREIGN KEY (college_id) REFERENCES public.colleges(college_id) ON DELETE CASCADE;


--
-- Name: course_cohorts course_cohorts_grade_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_cohorts
    ADD CONSTRAINT course_cohorts_grade_id_fkey FOREIGN KEY (grade_id) REFERENCES public.grade_levels(grade_id) ON DELETE SET NULL;


--
-- Name: course_cohorts course_cohorts_subject_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_cohorts
    ADD CONSTRAINT course_cohorts_subject_id_fkey FOREIGN KEY (subject_id) REFERENCES public.subjects(subject_id) ON DELETE SET NULL;


--
-- Name: course_cohorts course_cohorts_teacher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_cohorts
    ADD CONSTRAINT course_cohorts_teacher_id_fkey FOREIGN KEY (teacher_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: concept_mastery concept_mastery_concept_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.concept_mastery
    ADD CONSTRAINT concept_mastery_concept_id_fkey FOREIGN KEY (section_id) REFERENCES public.concepts(concept_id) ON DELETE CASCADE;


--
-- Name: concept_mastery concept_mastery_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.concept_mastery
    ADD CONSTRAINT concept_mastery_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: transactions transactions_subscription_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.transactions
    ADD CONSTRAINT transactions_subscription_id_fkey FOREIGN KEY (subscription_id) REFERENCES public.subscriptions(subscription_id) ON DELETE SET NULL;


--
-- Name: transactions transactions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.transactions
    ADD CONSTRAINT transactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: course_cohort_documents tsd_added_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_cohort_documents
    ADD CONSTRAINT tsd_added_by_fkey FOREIGN KEY (added_by) REFERENCES public.users(user_id) ON DELETE SET NULL;


--
-- Name: course_cohort_documents tsd_document_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_cohort_documents
    ADD CONSTRAINT tsd_document_fkey FOREIGN KEY (document_id) REFERENCES public.documents(document_id) ON DELETE CASCADE;


--
-- Name: course_cohort_documents tsd_session_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.course_cohort_documents
    ADD CONSTRAINT tsd_session_fkey FOREIGN KEY (course_cohort_id) REFERENCES public.course_cohorts(course_cohort_id) ON DELETE CASCADE;


--
-- Name: user_achievements user_achievements_achievement_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_achievements
    ADD CONSTRAINT user_achievements_achievement_id_fkey FOREIGN KEY (achievement_id) REFERENCES public.achievements(achievement_id) ON DELETE CASCADE;


--
-- Name: user_achievements user_achievements_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_achievements
    ADD CONSTRAINT user_achievements_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: user_answers user_answers_attempt_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_answers
    ADD CONSTRAINT user_answers_attempt_id_fkey FOREIGN KEY (attempt_id) REFERENCES public.quiz_attempts(attempt_id) ON DELETE CASCADE;


--
-- Name: user_answers user_answers_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_answers
    ADD CONSTRAINT user_answers_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.questions(question_id) ON DELETE SET NULL;


--
-- Name: user_coins user_coins_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_coins
    ADD CONSTRAINT user_coins_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: user_notification_preferences user_notification_preferences_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_notification_preferences
    ADD CONSTRAINT user_notification_preferences_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: user_preferences_ml user_preferences_ml_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_preferences_ml
    ADD CONSTRAINT user_preferences_ml_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: user_preferred_subjects user_preferred_subjects_subject_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_preferred_subjects
    ADD CONSTRAINT user_preferred_subjects_subject_id_fkey FOREIGN KEY (subject_id) REFERENCES public.subjects(subject_id) ON DELETE CASCADE;


--
-- Name: user_preferred_subjects user_preferred_subjects_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_preferred_subjects
    ADD CONSTRAINT user_preferred_subjects_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: user_stats user_stats_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_stats
    ADD CONSTRAINT user_stats_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(user_id) ON DELETE CASCADE;


--
-- Name: users users_college_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_college_id_fkey FOREIGN KEY (college_id) REFERENCES public.colleges(college_id) ON DELETE SET NULL;


--
-- PostgreSQL database dump complete
--


