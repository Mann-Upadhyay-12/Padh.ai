--
-- PostgreSQL database dump damn proud of these 3 
--

CREATE EXTENSION IF NOT EXISTS vector;


-- Dumped from database version 18.2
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
-- Name: postgres_fdw; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS postgres_fdw WITH SCHEMA public;


--
-- Name: EXTENSION postgres_fdw; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION postgres_fdw IS 'foreign-data wrapper for remote PostgreSQL servers';


--
-- Name: compute_cohort_retention(date); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.compute_cohort_retention(cohort_month_param date) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_users_joined INTEGER;
    v_active_m1 INTEGER;
    v_active_m2 INTEGER;
    v_active_m3 INTEGER;
    v_active_m6 INTEGER;
    v_cohort_start DATE;
    v_cohort_end DATE;
BEGIN
    v_cohort_start := DATE_TRUNC('month', cohort_month_param);
    v_cohort_end := v_cohort_start + INTERVAL '1 month';
    
    -- Users who joined this month
    SELECT COUNT(*) INTO v_users_joined
    FROM users
    WHERE created_at >= v_cohort_start
    AND created_at < v_cohort_end
    AND deleted_at IS NULL;
    
    -- Active in month 1
    SELECT COUNT(DISTINCT u.user_id) INTO v_active_m1
    FROM users u
    JOIN learning_sessions ss ON u.user_id = ss.user_id
    WHERE u.created_at >= v_cohort_start
    AND u.created_at < v_cohort_end
    AND ss.start_time >= v_cohort_end
    AND ss.start_time < v_cohort_end + INTERVAL '1 month';
    
    -- Active in month 2
    SELECT COUNT(DISTINCT u.user_id) INTO v_active_m2
    FROM users u
    JOIN learning_sessions ss ON u.user_id = ss.user_id
    WHERE u.created_at >= v_cohort_start
    AND u.created_at < v_cohort_end
    AND ss.start_time >= v_cohort_end + INTERVAL '1 month'
    AND ss.start_time < v_cohort_end + INTERVAL '2 months';
    
    -- Active in month 3
    SELECT COUNT(DISTINCT u.user_id) INTO v_active_m3
    FROM users u
    JOIN learning_sessions ss ON u.user_id = ss.user_id
    WHERE u.created_at >= v_cohort_start
    AND u.created_at < v_cohort_end
    AND ss.start_time >= v_cohort_end + INTERVAL '2 months'
    AND ss.start_time < v_cohort_end + INTERVAL '3 months';
    
    -- Active in month 6
    SELECT COUNT(DISTINCT u.user_id) INTO v_active_m6
    FROM users u
    JOIN learning_sessions ss ON u.user_id = ss.user_id
    WHERE u.created_at >= v_cohort_start
    AND u.created_at < v_cohort_end
    AND ss.start_time >= v_cohort_end + INTERVAL '5 months'
    AND ss.start_time < v_cohort_end + INTERVAL '6 months';
    
    -- Insert or update cohort data
    INSERT INTO analytics_user_cohorts (
        cohort_month,
        users_joined,
        users_active_month_1,
        users_active_month_2,
        users_active_month_3,
        users_active_month_6,
        retention_rate_month_1,
        retention_rate_month_2,
        retention_rate_month_3,
        retention_rate_month_6
    ) VALUES (
        v_cohort_start,
        v_users_joined,
        v_active_m1,
        v_active_m2,
        v_active_m3,
        v_active_m6,
        CASE WHEN v_users_joined > 0 THEN (v_active_m1::NUMERIC / v_users_joined * 100) ELSE 0 END,
        CASE WHEN v_users_joined > 0 THEN (v_active_m2::NUMERIC / v_users_joined * 100) ELSE 0 END,
        CASE WHEN v_users_joined > 0 THEN (v_active_m3::NUMERIC / v_users_joined * 100) ELSE 0 END,
        CASE WHEN v_users_joined > 0 THEN (v_active_m6::NUMERIC / v_users_joined * 100) ELSE 0 END
    )
    ON CONFLICT (cohort_month) DO UPDATE SET
        users_joined = EXCLUDED.users_joined,
        users_active_month_1 = EXCLUDED.users_active_month_1,
        users_active_month_2 = EXCLUDED.users_active_month_2,
        users_active_month_3 = EXCLUDED.users_active_month_3,
        users_active_month_6 = EXCLUDED.users_active_month_6,
        retention_rate_month_1 = EXCLUDED.retention_rate_month_1,
        retention_rate_month_2 = EXCLUDED.retention_rate_month_2,
        retention_rate_month_3 = EXCLUDED.retention_rate_month_3,
        retention_rate_month_6 = EXCLUDED.retention_rate_month_6,
        computed_at = NOW();
        
    RAISE NOTICE 'Cohort retention computed for %', v_cohort_start;
END;
$$;


ALTER FUNCTION public.compute_cohort_retention(cohort_month_param date) OWNER TO postgres;

--
-- Name: compute_daily_system_metrics(date); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.compute_daily_system_metrics(target_date date DEFAULT CURRENT_DATE) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
    v_total_users INTEGER;
    v_active_today INTEGER;
    v_new_today INTEGER;
    v_total_sessions INTEGER;
    v_avg_duration NUMERIC(10,2);
    v_total_docs INTEGER;
    v_total_questions INTEGER;
    v_total_notes INTEGER;
    v_avg_quiz NUMERIC(5,2);
    v_peak_concurrent INTEGER;
    v_api_calls BIGINT;
    v_error_rate NUMERIC(5,4);
BEGIN
    -- Count total users (not deleted)
    SELECT COUNT(*) INTO v_total_users
    FROM users WHERE deleted_at IS NULL;
    
    -- Active users today
    SELECT COUNT(DISTINCT user_id) INTO v_active_today
    FROM learning_sessions
    WHERE DATE(start_time) = target_date;
    
    -- New users today
    SELECT COUNT(*) INTO v_new_today
    FROM users
    WHERE DATE(created_at) = target_date;
    
    -- Total sessions today
    SELECT COUNT(*) INTO v_total_sessions
    FROM learning_sessions
    WHERE DATE(start_time) = target_date;
    
    -- Average session duration
    SELECT AVG(duration_minutes) INTO v_avg_duration
    FROM learning_sessions
    WHERE DATE(start_time) = target_date
    AND duration_minutes IS NOT NULL;
    
    -- Documents processed today
    SELECT COUNT(*) INTO v_total_docs
    FROM documents
    WHERE DATE(created_at) = target_date
    AND processing_status = 'ready';
    
    -- Questions generated today
    SELECT COUNT(*) INTO v_total_questions
    FROM questions
    WHERE DATE(created_at) = target_date;
    
    -- Notes created today
    SELECT COUNT(*) INTO v_total_notes
    FROM generated_notes
    WHERE DATE(created_at) = target_date;
    
    -- Average quiz score today
    SELECT AVG(score_percentage) INTO v_avg_quiz
    FROM quiz_attempts
    WHERE DATE(start_time) = target_date;
    
    -- Peak concurrent users (estimate from session overlaps)
    SELECT MAX(concurrent_count) INTO v_peak_concurrent
    FROM (
        SELECT 
            start_time,
            COUNT(*) OVER (
                ORDER BY start_time 
                RANGE BETWEEN CURRENT ROW AND INTERVAL '1 hour' FOLLOWING
            ) as concurrent_count
        FROM learning_sessions
        WHERE DATE(start_time) = target_date
    ) counts;
    
    -- API calls today
    SELECT COUNT(*) INTO v_api_calls
    FROM api_usage_logs
    WHERE DATE(timestamp) = target_date;
    
    -- Error rate (4xx and 5xx responses)
    SELECT 
        CASE 
            WHEN COUNT(*) = 0 THEN 0
            ELSE COUNT(*) FILTER (WHERE response_status >= 400)::NUMERIC / COUNT(*)
        END INTO v_error_rate
    FROM api_usage_logs
    WHERE DATE(timestamp) = target_date;
    
    -- Insert or update the metrics
    INSERT INTO analytics_system_metrics (
        metric_date,
        total_users,
        active_users_today,
        new_users_today,
        total_sessions,
        avg_session_duration,
        total_documents_processed,
        total_questions_generated,
        total_notes_created,
        avg_quiz_score,
        peak_concurrent_users,
        api_calls_count,
        error_rate
    ) VALUES (
        target_date,
        v_total_users,
        v_active_today,
        v_new_today,
        v_total_sessions,
        v_avg_duration,
        v_total_docs,
        v_total_questions,
        v_total_notes,
        v_avg_quiz,
        v_peak_concurrent,
        v_api_calls,
        v_error_rate
    )
    ON CONFLICT (metric_date) DO UPDATE SET
        total_users = EXCLUDED.total_users,
        active_users_today = EXCLUDED.active_users_today,
        new_users_today = EXCLUDED.new_users_today,
        total_sessions = EXCLUDED.total_sessions,
        avg_session_duration = EXCLUDED.avg_session_duration,
        total_documents_processed = EXCLUDED.total_documents_processed,
        total_questions_generated = EXCLUDED.total_questions_generated,
        total_notes_created = EXCLUDED.total_notes_created,
        avg_quiz_score = EXCLUDED.avg_quiz_score,
        peak_concurrent_users = EXCLUDED.peak_concurrent_users,
        api_calls_count = EXCLUDED.api_calls_count,
        error_rate = EXCLUDED.error_rate,
        computed_at = NOW();
        
    RAISE NOTICE 'System metrics computed for %', target_date;
END;
$$;


ALTER FUNCTION public.compute_daily_system_metrics(target_date date) OWNER TO postgres;

--
-- Name: refresh_all_materialized_views(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.refresh_all_materialized_views() RETURNS void
    LANGUAGE plpgsql
    AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_daily_active_users;
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_document_stats;
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_popular_documents;
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_user_engagement;
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_user_engagement_daily;
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_document_analytics;
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_quiz_performance_by_section;
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_user_learning_journey;
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_leaderboard_rankings;
   
    RAISE NOTICE 'All materialized views refreshed successfully at %', NOW();
END;
$$;


ALTER FUNCTION public.refresh_all_materialized_views() OWNER TO postgres;

--
-- Name: app_db_server; Type: SERVER; Schema: -; Owner: postgres
--

CREATE SERVER app_db_server FOREIGN DATA WRAPPER postgres_fdw OPTIONS (
    dbname 'padhai_app_db',
    host 'localhost',
    port '5432'
);


ALTER SERVER app_db_server OWNER TO postgres;

--
-- Name: USER MAPPING postgres SERVER app_db_server; Type: USER MAPPING; Schema: -; Owner: postgres
--

CREATE USER MAPPING FOR postgres SERVER app_db_server OPTIONS (
    password 'root',
    "user" 'postgres'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: analytics_jobs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.analytics_jobs (
    job_id uuid DEFAULT gen_random_uuid() NOT NULL,
    job_name character varying(100) NOT NULL,
    job_type character varying(50) NOT NULL,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    status character varying(20) DEFAULT 'running'::character varying,
    error_message text,
    rows_affected integer,
    execution_time_ms integer
);


ALTER TABLE public.analytics_jobs OWNER TO postgres;

--
-- Name: analytics_system_metrics; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.analytics_system_metrics (
    metric_date date NOT NULL,
    total_users integer,
    active_users_today integer,
    new_users_today integer,
    total_sessions integer,
    avg_session_duration numeric(10,2),
    total_documents_processed integer,
    total_questions_generated integer,
    total_notes_created integer,
    avg_quiz_score numeric(5,2),
    peak_concurrent_users integer,
    api_calls_count bigint,
    error_rate numeric(5,4),
    computed_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.analytics_system_metrics OWNER TO postgres;

--
-- Name: TABLE analytics_system_metrics; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.analytics_system_metrics IS 'Daily system-wide metrics snapshot';


--
-- Name: analytics_user_cohorts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.analytics_user_cohorts (
    cohort_id uuid DEFAULT gen_random_uuid() NOT NULL,
    cohort_month date NOT NULL,
    users_joined integer DEFAULT 0,
    users_active_month_1 integer DEFAULT 0,
    users_active_month_2 integer DEFAULT 0,
    users_active_month_3 integer DEFAULT 0,
    users_active_month_6 integer DEFAULT 0,
    retention_rate_month_1 numeric(5,2),
    retention_rate_month_2 numeric(5,2),
    retention_rate_month_3 numeric(5,2),
    retention_rate_month_6 numeric(5,2),
    computed_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.analytics_user_cohorts OWNER TO postgres;

--
-- Name: TABLE analytics_user_cohorts; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON TABLE public.analytics_user_cohorts IS 'Cohort analysis with retention rates computed monthly';


--
-- Name: bookmarks; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.bookmarks (
    bookmark_id uuid NOT NULL,
    user_id uuid NOT NULL,
    document_id uuid NOT NULL,
    section_id uuid,
    note text,
    created_at timestamp with time zone
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'bookmarks'
);
ALTER FOREIGN TABLE ONLY public.bookmarks ALTER COLUMN bookmark_id OPTIONS (
    column_name 'bookmark_id'
);
ALTER FOREIGN TABLE ONLY public.bookmarks ALTER COLUMN user_id OPTIONS (
    column_name 'user_id'
);
ALTER FOREIGN TABLE ONLY public.bookmarks ALTER COLUMN document_id OPTIONS (
    column_name 'document_id'
);
ALTER FOREIGN TABLE ONLY public.bookmarks ALTER COLUMN section_id OPTIONS (
    column_name 'section_id'
);
ALTER FOREIGN TABLE ONLY public.bookmarks ALTER COLUMN note OPTIONS (
    column_name 'note'
);
ALTER FOREIGN TABLE ONLY public.bookmarks ALTER COLUMN created_at OPTIONS (
    column_name 'created_at'
);


ALTER FOREIGN TABLE public.bookmarks OWNER TO postgres;

--
-- Name: document_sections; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.document_sections (
    section_id uuid NOT NULL,
    document_id uuid NOT NULL,
    section_number integer NOT NULL,
    section_title character varying(255),
    content_text text,
    parent_section_id uuid,
    depth_level integer,
    created_at timestamp with time zone
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'document_sections'
);
ALTER FOREIGN TABLE ONLY public.document_sections ALTER COLUMN section_id OPTIONS (
    column_name 'section_id'
);
ALTER FOREIGN TABLE ONLY public.document_sections ALTER COLUMN document_id OPTIONS (
    column_name 'document_id'
);
ALTER FOREIGN TABLE ONLY public.document_sections ALTER COLUMN section_number OPTIONS (
    column_name 'section_number'
);
ALTER FOREIGN TABLE ONLY public.document_sections ALTER COLUMN section_title OPTIONS (
    column_name 'section_title'
);
ALTER FOREIGN TABLE ONLY public.document_sections ALTER COLUMN content_text OPTIONS (
    column_name 'content_text'
);
ALTER FOREIGN TABLE ONLY public.document_sections ALTER COLUMN parent_section_id OPTIONS (
    column_name 'parent_section_id'
);
ALTER FOREIGN TABLE ONLY public.document_sections ALTER COLUMN depth_level OPTIONS (
    column_name 'depth_level'
);
ALTER FOREIGN TABLE ONLY public.document_sections ALTER COLUMN created_at OPTIONS (
    column_name 'created_at'
);


ALTER FOREIGN TABLE public.document_sections OWNER TO postgres;

--
-- Name: documents; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.documents (
    document_id uuid NOT NULL,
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
    language character varying(20),
    processing_status character varying(20),
    is_public boolean,
    quality_score numeric(3,2),
    view_count integer,
    bookmark_count integer,
    download_count integer,
    estimated_read_time_minutes integer,
    created_at timestamp with time zone,
    deleted_at timestamp with time zone
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'documents'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN document_id OPTIONS (
    column_name 'document_id'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN user_id OPTIONS (
    column_name 'user_id'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN created_by_user_id OPTIONS (
    column_name 'created_by_user_id'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN title OPTIONS (
    column_name 'title'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN source_type OPTIONS (
    column_name 'source_type'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN source_url OPTIONS (
    column_name 'source_url'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN file_path OPTIONS (
    column_name 'file_path'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN file_size_bytes OPTIONS (
    column_name 'file_size_bytes'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN file_hash OPTIONS (
    column_name 'file_hash'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN subject_id OPTIONS (
    column_name 'subject_id'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN grade_id OPTIONS (
    column_name 'grade_id'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN language OPTIONS (
    column_name 'language'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN processing_status OPTIONS (
    column_name 'processing_status'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN is_public OPTIONS (
    column_name 'is_public'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN quality_score OPTIONS (
    column_name 'quality_score'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN view_count OPTIONS (
    column_name 'view_count'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN bookmark_count OPTIONS (
    column_name 'bookmark_count'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN download_count OPTIONS (
    column_name 'download_count'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN estimated_read_time_minutes OPTIONS (
    column_name 'estimated_read_time_minutes'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN created_at OPTIONS (
    column_name 'created_at'
);
ALTER FOREIGN TABLE ONLY public.documents ALTER COLUMN deleted_at OPTIONS (
    column_name 'deleted_at'
);


ALTER FOREIGN TABLE public.documents OWNER TO postgres;

--
-- Name: generated_notes; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.generated_notes (
    note_id uuid NOT NULL,
    learning_session_id uuid NOT NULL,
    user_id uuid,
    document_id uuid,
    section_id uuid,
    title character varying(255),
    content jsonb NOT NULL,
    user_edited boolean,
    is_shared boolean,
    created_at timestamp with time zone,
    updated_at timestamp with time zone
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'generated_notes'
);
ALTER FOREIGN TABLE ONLY public.generated_notes ALTER COLUMN note_id OPTIONS (
    column_name 'note_id'
);
ALTER FOREIGN TABLE ONLY public.generated_notes ALTER COLUMN learning_session_id OPTIONS (
    column_name 'learning_session_id'
);
ALTER FOREIGN TABLE ONLY public.generated_notes ALTER COLUMN user_id OPTIONS (
    column_name 'user_id'
);
ALTER FOREIGN TABLE ONLY public.generated_notes ALTER COLUMN document_id OPTIONS (
    column_name 'document_id'
);
ALTER FOREIGN TABLE ONLY public.generated_notes ALTER COLUMN section_id OPTIONS (
    column_name 'section_id'
);
ALTER FOREIGN TABLE ONLY public.generated_notes ALTER COLUMN title OPTIONS (
    column_name 'title'
);
ALTER FOREIGN TABLE ONLY public.generated_notes ALTER COLUMN content OPTIONS (
    column_name 'content'
);
ALTER FOREIGN TABLE ONLY public.generated_notes ALTER COLUMN user_edited OPTIONS (
    column_name 'user_edited'
);
ALTER FOREIGN TABLE ONLY public.generated_notes ALTER COLUMN is_shared OPTIONS (
    column_name 'is_shared'
);
ALTER FOREIGN TABLE ONLY public.generated_notes ALTER COLUMN created_at OPTIONS (
    column_name 'created_at'
);
ALTER FOREIGN TABLE ONLY public.generated_notes ALTER COLUMN updated_at OPTIONS (
    column_name 'updated_at'
);


ALTER FOREIGN TABLE public.generated_notes OWNER TO postgres;

--
-- Name: leaderboard_scores; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.leaderboard_scores (
    user_id uuid NOT NULL,
    leaderboard_type character varying(50) NOT NULL,
    reference_id uuid,
    score integer DEFAULT 0,
    period character varying(20) NOT NULL,
    period_start date NOT NULL,
    period_end date NOT NULL
);


ALTER TABLE public.leaderboard_scores OWNER TO postgres;

--
-- Name: users; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.users (
    user_id uuid NOT NULL,
    email character varying(255) NOT NULL,
    password_hash character varying(255) NOT NULL,
    first_name character varying(100) NOT NULL,
    last_name character varying(100) NOT NULL,
    phone_number character varying(20),
    date_of_birth date,
    profile_picture_url character varying(512),
    bio text,
    subscription_tier character varying(50),
    subscription_expires_at timestamp with time zone,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone,
    last_login_at timestamp with time zone,
    account_status character varying(20),
    deleted_at timestamp with time zone,
    onboarding_completed boolean,
    onboarding_step character varying(50),
    preferences jsonb,
    timezone character varying(50),
    language_preference character varying(10),
    monthly_ai_queries integer,
    last_query_reset timestamp with time zone,
    email_verified boolean,
    email_verification_token character varying(255),
    email_verification_expires timestamp with time zone,
    password_reset_token character varying(255),
    password_reset_expires timestamp with time zone
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'users'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN user_id OPTIONS (
    column_name 'user_id'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN email OPTIONS (
    column_name 'email'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN password_hash OPTIONS (
    column_name 'password_hash'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN first_name OPTIONS (
    column_name 'first_name'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN last_name OPTIONS (
    column_name 'last_name'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN phone_number OPTIONS (
    column_name 'phone_number'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN date_of_birth OPTIONS (
    column_name 'date_of_birth'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN profile_picture_url OPTIONS (
    column_name 'profile_picture_url'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN bio OPTIONS (
    column_name 'bio'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN subscription_tier OPTIONS (
    column_name 'subscription_tier'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN subscription_expires_at OPTIONS (
    column_name 'subscription_expires_at'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN created_at OPTIONS (
    column_name 'created_at'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN updated_at OPTIONS (
    column_name 'updated_at'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN last_login_at OPTIONS (
    column_name 'last_login_at'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN account_status OPTIONS (
    column_name 'account_status'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN deleted_at OPTIONS (
    column_name 'deleted_at'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN onboarding_completed OPTIONS (
    column_name 'onboarding_completed'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN onboarding_step OPTIONS (
    column_name 'onboarding_step'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN preferences OPTIONS (
    column_name 'preferences'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN timezone OPTIONS (
    column_name 'timezone'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN language_preference OPTIONS (
    column_name 'language_preference'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN monthly_ai_queries OPTIONS (
    column_name 'monthly_ai_queries'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN last_query_reset OPTIONS (
    column_name 'last_query_reset'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN email_verified OPTIONS (
    column_name 'email_verified'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN email_verification_token OPTIONS (
    column_name 'email_verification_token'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN email_verification_expires OPTIONS (
    column_name 'email_verification_expires'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN password_reset_token OPTIONS (
    column_name 'password_reset_token'
);
ALTER FOREIGN TABLE ONLY public.users ALTER COLUMN password_reset_expires OPTIONS (
    column_name 'password_reset_expires'
);


ALTER FOREIGN TABLE public.users OWNER TO postgres;

--
-- Name: mv_daily_active_users; Type: MATERIALIZED VIEW; Schema: public; Owner: postgres
--

CREATE MATERIALIZED VIEW public.mv_daily_active_users AS
 SELECT date(last_login_at) AS activity_date,
    count(DISTINCT user_id) AS active_users,
    count(DISTINCT user_id) FILTER (WHERE ((subscription_tier)::text <> 'free'::text)) AS paid_users
   FROM public.users
  WHERE ((last_login_at >= (CURRENT_DATE - '90 days'::interval)) AND (deleted_at IS NULL))
  GROUP BY (date(last_login_at))
  WITH NO DATA;


ALTER MATERIALIZED VIEW public.mv_daily_active_users OWNER TO postgres;

--
-- Name: reading_progress; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.reading_progress (
    user_id uuid NOT NULL,
    document_id uuid NOT NULL,
    current_section_id uuid,
    completion_percentage numeric(5,2),
    last_read_at timestamp with time zone
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'reading_progress'
);
ALTER FOREIGN TABLE ONLY public.reading_progress ALTER COLUMN user_id OPTIONS (
    column_name 'user_id'
);
ALTER FOREIGN TABLE ONLY public.reading_progress ALTER COLUMN document_id OPTIONS (
    column_name 'document_id'
);
ALTER FOREIGN TABLE ONLY public.reading_progress ALTER COLUMN current_section_id OPTIONS (
    column_name 'current_section_id'
);
ALTER FOREIGN TABLE ONLY public.reading_progress ALTER COLUMN completion_percentage OPTIONS (
    column_name 'completion_percentage'
);
ALTER FOREIGN TABLE ONLY public.reading_progress ALTER COLUMN last_read_at OPTIONS (
    column_name 'last_read_at'
);


ALTER FOREIGN TABLE public.reading_progress OWNER TO postgres;

--
-- Name: learning_session_documents; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.learning_session_documents (
    learning_session_id uuid NOT NULL,
    document_id uuid NOT NULL,
    added_at timestamp with time zone
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'learning_session_documents'
);
ALTER FOREIGN TABLE ONLY public.learning_session_documents ALTER COLUMN learning_session_id OPTIONS (
    column_name 'learning_session_id'
);
ALTER FOREIGN TABLE ONLY public.learning_session_documents ALTER COLUMN document_id OPTIONS (
    column_name 'document_id'
);
ALTER FOREIGN TABLE ONLY public.learning_session_documents ALTER COLUMN added_at OPTIONS (
    column_name 'added_at'
);


ALTER FOREIGN TABLE public.learning_session_documents OWNER TO postgres;

--
-- Name: subjects; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.subjects (
    subject_id uuid NOT NULL,
    name character varying(100) NOT NULL,
    slug character varying(100) NOT NULL,
    description text,
    parent_subject_id uuid,
    display_order integer,
    is_active boolean,
    icon_url character varying(512),
    created_at timestamp with time zone,
    updated_at timestamp with time zone
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'subjects'
);
ALTER FOREIGN TABLE ONLY public.subjects ALTER COLUMN subject_id OPTIONS (
    column_name 'subject_id'
);
ALTER FOREIGN TABLE ONLY public.subjects ALTER COLUMN name OPTIONS (
    column_name 'name'
);
ALTER FOREIGN TABLE ONLY public.subjects ALTER COLUMN slug OPTIONS (
    column_name 'slug'
);
ALTER FOREIGN TABLE ONLY public.subjects ALTER COLUMN description OPTIONS (
    column_name 'description'
);
ALTER FOREIGN TABLE ONLY public.subjects ALTER COLUMN parent_subject_id OPTIONS (
    column_name 'parent_subject_id'
);
ALTER FOREIGN TABLE ONLY public.subjects ALTER COLUMN display_order OPTIONS (
    column_name 'display_order'
);
ALTER FOREIGN TABLE ONLY public.subjects ALTER COLUMN is_active OPTIONS (
    column_name 'is_active'
);
ALTER FOREIGN TABLE ONLY public.subjects ALTER COLUMN icon_url OPTIONS (
    column_name 'icon_url'
);
ALTER FOREIGN TABLE ONLY public.subjects ALTER COLUMN created_at OPTIONS (
    column_name 'created_at'
);
ALTER FOREIGN TABLE ONLY public.subjects ALTER COLUMN updated_at OPTIONS (
    column_name 'updated_at'
);


ALTER FOREIGN TABLE public.subjects OWNER TO postgres;

--
-- Name: mv_document_analytics; Type: MATERIALIZED VIEW; Schema: public; Owner: postgres
--

CREATE MATERIALIZED VIEW public.mv_document_analytics AS
 SELECT d.document_id,
    d.title,
    d.subject_id,
    s.name AS subject_name,
    d.grade_id,
    d.processing_status,
    d.is_public,
    d.quality_score,
    d.view_count,
    d.bookmark_count,
    d.download_count,
    count(DISTINCT b.user_id) AS unique_bookmarkers,
    count(DISTINCT rp.user_id) AS unique_readers,
    avg(rp.completion_percentage) AS avg_completion_rate,
    count(DISTINCT sd.learning_session_id) AS times_used_in_sessions
   FROM ((((public.documents d
     LEFT JOIN public.subjects s ON ((d.subject_id = s.subject_id)))
     LEFT JOIN public.bookmarks b ON ((d.document_id = b.document_id)))
     LEFT JOIN public.reading_progress rp ON ((d.document_id = rp.document_id)))
     LEFT JOIN public.learning_session_documents sd ON ((d.document_id = sd.document_id)))
  WHERE (d.deleted_at IS NULL)
  GROUP BY d.document_id, d.title, d.subject_id, s.name, d.grade_id, d.processing_status, d.is_public, d.quality_score, d.view_count, d.bookmark_count, d.download_count
  WITH NO DATA;


ALTER MATERIALIZED VIEW public.mv_document_analytics OWNER TO postgres;

--
-- Name: MATERIALIZED VIEW mv_document_analytics; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON MATERIALIZED VIEW public.mv_document_analytics IS 'Document usage and quality metrics - refresh hourly';


--
-- Name: mv_document_stats; Type: MATERIALIZED VIEW; Schema: public; Owner: postgres
--

CREATE MATERIALIZED VIEW public.mv_document_stats AS
 SELECT date(created_at) AS upload_date,
    source_type,
    count(*) AS total_uploads,
    count(*) FILTER (WHERE ((processing_status)::text = 'ready'::text)) AS successful,
    count(*) FILTER (WHERE ((processing_status)::text = 'failed'::text)) AS failed,
    avg(estimated_read_time_minutes) AS avg_read_time,
    avg(quality_score) AS avg_quality_score
   FROM public.documents
  WHERE (deleted_at IS NULL)
  GROUP BY (date(created_at)), source_type
  WITH NO DATA;


ALTER MATERIALIZED VIEW public.mv_document_stats OWNER TO postgres;

--
-- Name: mv_leaderboard_rankings; Type: MATERIALIZED VIEW; Schema: public; Owner: postgres
--

CREATE MATERIALIZED VIEW public.mv_leaderboard_rankings AS
 SELECT user_id,
    leaderboard_type,
    reference_id,
    period,
    period_start,
    period_end,
    score,
    rank() OVER (PARTITION BY leaderboard_type, reference_id, period, period_start ORDER BY score DESC) AS rank,
    dense_rank() OVER (PARTITION BY leaderboard_type, reference_id, period, period_start ORDER BY score DESC) AS dense_rank
   FROM public.leaderboard_scores
  WHERE (period_end >= (CURRENT_DATE - '90 days'::interval))
  WITH NO DATA;


ALTER MATERIALIZED VIEW public.mv_leaderboard_rankings OWNER TO postgres;

--
-- Name: MATERIALIZED VIEW mv_leaderboard_rankings; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON MATERIALIZED VIEW public.mv_leaderboard_rankings IS 'Precomputed leaderboard rankings with RANK() - refresh every 15 minutes';


--
-- Name: mv_popular_documents; Type: MATERIALIZED VIEW; Schema: public; Owner: postgres
--

CREATE MATERIALIZED VIEW public.mv_popular_documents AS
 SELECT d.document_id,
    d.title,
    s.name AS subject_name,
    d.view_count,
    d.bookmark_count,
    d.quality_score,
    count(DISTINCT rp.user_id) AS unique_readers,
    avg(rp.completion_percentage) AS avg_completion
   FROM ((public.documents d
     LEFT JOIN public.subjects s ON ((d.subject_id = s.subject_id)))
     LEFT JOIN public.reading_progress rp ON ((d.document_id = rp.document_id)))
  WHERE ((d.deleted_at IS NULL) AND (d.is_public = true))
  GROUP BY d.document_id, d.title, s.name, d.view_count, d.bookmark_count, d.quality_score
  WITH NO DATA;


ALTER MATERIALIZED VIEW public.mv_popular_documents OWNER TO postgres;

--
-- Name: questions; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.questions (
    question_id uuid NOT NULL,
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
    ai_generated boolean,
    times_used integer,
    average_score numeric(5,2),
    created_at timestamp with time zone
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'questions'
);
ALTER FOREIGN TABLE ONLY public.questions ALTER COLUMN question_id OPTIONS (
    column_name 'question_id'
);
ALTER FOREIGN TABLE ONLY public.questions ALTER COLUMN learning_session_id OPTIONS (
    column_name 'learning_session_id'
);
ALTER FOREIGN TABLE ONLY public.questions ALTER COLUMN document_id OPTIONS (
    column_name 'document_id'
);
ALTER FOREIGN TABLE ONLY public.questions ALTER COLUMN course_cohort_id OPTIONS (
    column_name 'course_cohort_id'
);
ALTER FOREIGN TABLE ONLY public.questions ALTER COLUMN session_knowledge_unit_id OPTIONS (
    column_name 'session_knowledge_unit_id'
);
ALTER FOREIGN TABLE ONLY public.questions ALTER COLUMN question_text OPTIONS (
    column_name 'question_text'
);
ALTER FOREIGN TABLE ONLY public.questions ALTER COLUMN question_type OPTIONS (
    column_name 'question_type'
);
ALTER FOREIGN TABLE ONLY public.questions ALTER COLUMN difficulty_level OPTIONS (
    column_name 'difficulty_level'
);
ALTER FOREIGN TABLE ONLY public.questions ALTER COLUMN options OPTIONS (
    column_name 'options'
);
ALTER FOREIGN TABLE ONLY public.questions ALTER COLUMN correct_answer OPTIONS (
    column_name 'correct_answer'
);
ALTER FOREIGN TABLE ONLY public.questions ALTER COLUMN explanation OPTIONS (
    column_name 'explanation'
);
ALTER FOREIGN TABLE ONLY public.questions ALTER COLUMN concept_tags OPTIONS (
    column_name 'concept_tags'
);
ALTER FOREIGN TABLE ONLY public.questions ALTER COLUMN ai_generated OPTIONS (
    column_name 'ai_generated'
);
ALTER FOREIGN TABLE ONLY public.questions ALTER COLUMN times_used OPTIONS (
    column_name 'times_used'
);
ALTER FOREIGN TABLE ONLY public.questions ALTER COLUMN average_score OPTIONS (
    column_name 'average_score'
);
ALTER FOREIGN TABLE ONLY public.questions ALTER COLUMN created_at OPTIONS (
    column_name 'created_at'
);


ALTER FOREIGN TABLE public.questions OWNER TO postgres;

--
-- Name: quiz_attempt_questions; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.quiz_attempt_questions (
    attempt_id uuid NOT NULL,
    question_id uuid NOT NULL
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'quiz_attempt_questions'
);
ALTER FOREIGN TABLE ONLY public.quiz_attempt_questions ALTER COLUMN attempt_id OPTIONS (
    column_name 'attempt_id'
);
ALTER FOREIGN TABLE ONLY public.quiz_attempt_questions ALTER COLUMN question_id OPTIONS (
    column_name 'question_id'
);


ALTER FOREIGN TABLE public.quiz_attempt_questions OWNER TO postgres;

--
-- Name: quiz_attempts; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.quiz_attempts (
    attempt_id uuid NOT NULL,
    user_id uuid NOT NULL,
    learning_session_id uuid,
    course_cohort_id uuid,
    quiz_type character varying(50),
    start_time timestamp with time zone,
    end_time timestamp with time zone,
    score_percentage numeric(5,2),
    created_at timestamp with time zone
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'quiz_attempts'
);
ALTER FOREIGN TABLE ONLY public.quiz_attempts ALTER COLUMN attempt_id OPTIONS (
    column_name 'attempt_id'
);
ALTER FOREIGN TABLE ONLY public.quiz_attempts ALTER COLUMN user_id OPTIONS (
    column_name 'user_id'
);
ALTER FOREIGN TABLE ONLY public.quiz_attempts ALTER COLUMN learning_session_id OPTIONS (
    column_name 'learning_session_id'
);
ALTER FOREIGN TABLE ONLY public.quiz_attempts ALTER COLUMN course_cohort_id OPTIONS (
    column_name 'course_cohort_id'
);
ALTER FOREIGN TABLE ONLY public.quiz_attempts ALTER COLUMN quiz_type OPTIONS (
    column_name 'quiz_type'
);
ALTER FOREIGN TABLE ONLY public.quiz_attempts ALTER COLUMN start_time OPTIONS (
    column_name 'start_time'
);
ALTER FOREIGN TABLE ONLY public.quiz_attempts ALTER COLUMN end_time OPTIONS (
    column_name 'end_time'
);
ALTER FOREIGN TABLE ONLY public.quiz_attempts ALTER COLUMN score_percentage OPTIONS (
    column_name 'score_percentage'
);
ALTER FOREIGN TABLE ONLY public.quiz_attempts ALTER COLUMN created_at OPTIONS (
    column_name 'created_at'
);


ALTER FOREIGN TABLE public.quiz_attempts OWNER TO postgres;

--
-- Name: learning_session_knowledge_units; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.learning_session_knowledge_units (
    sku_id uuid NOT NULL,
    learning_session_id uuid NOT NULL,
    source_type character varying(30) NOT NULL,
    source_ref_id uuid,
    content_text text NOT NULL,
    embedding vector(1536),
    created_at timestamp with time zone
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'learning_session_knowledge_units'
);
ALTER FOREIGN TABLE ONLY public.learning_session_knowledge_units ALTER COLUMN sku_id OPTIONS (
    column_name 'sku_id'
);
ALTER FOREIGN TABLE ONLY public.learning_session_knowledge_units ALTER COLUMN learning_session_id OPTIONS (
    column_name 'learning_session_id'
);
ALTER FOREIGN TABLE ONLY public.learning_session_knowledge_units ALTER COLUMN source_type OPTIONS (
    column_name 'source_type'
);
ALTER FOREIGN TABLE ONLY public.learning_session_knowledge_units ALTER COLUMN source_ref_id OPTIONS (
    column_name 'source_ref_id'
);
ALTER FOREIGN TABLE ONLY public.learning_session_knowledge_units ALTER COLUMN content_text OPTIONS (
    column_name 'content_text'
);
ALTER FOREIGN TABLE ONLY public.learning_session_knowledge_units ALTER COLUMN embedding OPTIONS (
    column_name 'embedding'
);
ALTER FOREIGN TABLE ONLY public.learning_session_knowledge_units ALTER COLUMN created_at OPTIONS (
    column_name 'created_at'
);


ALTER FOREIGN TABLE public.learning_session_knowledge_units OWNER TO postgres;

--
-- Name: user_answers; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.user_answers (
    answer_id uuid NOT NULL,
    attempt_id uuid NOT NULL,
    question_id uuid,
    user_answer text,
    is_correct boolean,
    time_taken_seconds integer,
    answered_at timestamp with time zone
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'user_answers'
);
ALTER FOREIGN TABLE ONLY public.user_answers ALTER COLUMN answer_id OPTIONS (
    column_name 'answer_id'
);
ALTER FOREIGN TABLE ONLY public.user_answers ALTER COLUMN attempt_id OPTIONS (
    column_name 'attempt_id'
);
ALTER FOREIGN TABLE ONLY public.user_answers ALTER COLUMN question_id OPTIONS (
    column_name 'question_id'
);
ALTER FOREIGN TABLE ONLY public.user_answers ALTER COLUMN user_answer OPTIONS (
    column_name 'user_answer'
);
ALTER FOREIGN TABLE ONLY public.user_answers ALTER COLUMN is_correct OPTIONS (
    column_name 'is_correct'
);
ALTER FOREIGN TABLE ONLY public.user_answers ALTER COLUMN time_taken_seconds OPTIONS (
    column_name 'time_taken_seconds'
);
ALTER FOREIGN TABLE ONLY public.user_answers ALTER COLUMN answered_at OPTIONS (
    column_name 'answered_at'
);


ALTER FOREIGN TABLE public.user_answers OWNER TO postgres;

--
-- Name: mv_quiz_performance_by_section; Type: MATERIALIZED VIEW; Schema: public; Owner: postgres
--

CREATE MATERIALIZED VIEW public.mv_quiz_performance_by_section AS
 SELECT ds.section_id,
    ds.section_title,
    ds.document_id,
    count(DISTINCT qa.attempt_id) AS total_attempts,
    count(DISTINCT qa.user_id) AS unique_users,
    avg(qa.score_percentage) AS avg_score,
    (((count(
        CASE
            WHEN ua.is_correct THEN 1
            ELSE NULL::integer
        END))::numeric / (NULLIF(count(ua.answer_id), 0))::numeric) * (100)::numeric) AS accuracy_rate,
    avg(ua.time_taken_seconds) AS avg_time_per_question
   FROM (((((public.document_sections ds
     JOIN public.learning_session_knowledge_units sku ON ((sku.source_ref_id = ds.section_id)))
     JOIN public.questions q ON ((q.session_knowledge_unit_id = sku.sku_id)))
     JOIN public.quiz_attempt_questions qaq ON ((q.question_id = qaq.question_id)))
     JOIN public.quiz_attempts qa ON ((qaq.attempt_id = qa.attempt_id)))
     JOIN public.user_answers ua ON (((ua.attempt_id = qa.attempt_id) AND (ua.question_id = q.question_id))))
  GROUP BY ds.section_id, ds.section_title, ds.document_id
  WITH NO DATA;


ALTER MATERIALIZED VIEW public.mv_quiz_performance_by_section OWNER TO postgres;

--
-- Name: learning_sessions; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.learning_sessions (
    learning_session_id uuid NOT NULL,
    user_id uuid,
    course_cohort_id uuid,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone,
    duration_minutes integer,
    learning_session_type character varying(50),
    is_public boolean,
    is_system_generated boolean,
    focus_score numeric(3,2),
    notes_created_count integer,
    questions_asked_count integer,
    created_at timestamp with time zone
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'learning_sessions'
);
ALTER FOREIGN TABLE ONLY public.learning_sessions ALTER COLUMN learning_session_id OPTIONS (
    column_name 'learning_session_id'
);
ALTER FOREIGN TABLE ONLY public.learning_sessions ALTER COLUMN user_id OPTIONS (
    column_name 'user_id'
);


ALTER FOREIGN TABLE ONLY public.learning_sessions ALTER COLUMN course_cohort_id OPTIONS (
    column_name 'course_cohort_id'
);


ALTER FOREIGN TABLE ONLY public.learning_sessions ALTER COLUMN start_time OPTIONS (
    column_name 'start_time'
);
ALTER FOREIGN TABLE ONLY public.learning_sessions ALTER COLUMN end_time OPTIONS (
    column_name 'end_time'
);
ALTER FOREIGN TABLE ONLY public.learning_sessions ALTER COLUMN duration_minutes OPTIONS (
    column_name 'duration_minutes'
);
ALTER FOREIGN TABLE ONLY public.learning_sessions ALTER COLUMN learning_session_type OPTIONS (
    column_name 'learning_session_type'
);
ALTER FOREIGN TABLE ONLY public.learning_sessions ALTER COLUMN is_public OPTIONS (
    column_name 'is_public'
);
ALTER FOREIGN TABLE ONLY public.learning_sessions ALTER COLUMN is_system_generated OPTIONS (
    column_name 'is_system_generated'
);
ALTER FOREIGN TABLE ONLY public.learning_sessions ALTER COLUMN focus_score OPTIONS (
    column_name 'focus_score'
);
ALTER FOREIGN TABLE ONLY public.learning_sessions ALTER COLUMN notes_created_count OPTIONS (
    column_name 'notes_created_count'
);
ALTER FOREIGN TABLE ONLY public.learning_sessions ALTER COLUMN questions_asked_count OPTIONS (
    column_name 'questions_asked_count'
);
ALTER FOREIGN TABLE ONLY public.learning_sessions ALTER COLUMN created_at OPTIONS (
    column_name 'created_at'
);


ALTER FOREIGN TABLE public.learning_sessions OWNER TO postgres;

--
-- Name: user_stats; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.user_stats (
    user_id uuid NOT NULL,
    total_study_time_minutes integer,
    total_quizzes_taken integer,
    average_quiz_score numeric(5,2),
    current_streak_days integer,
    longest_streak_days integer,
    topics_mastered_count integer,
    last_study_date date,
    total_notes_created integer,
    total_documents_uploaded integer,
    total_questions_answered integer,
    last_updated_at timestamp with time zone
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'user_stats'
);
ALTER FOREIGN TABLE ONLY public.user_stats ALTER COLUMN user_id OPTIONS (
    column_name 'user_id'
);
ALTER FOREIGN TABLE ONLY public.user_stats ALTER COLUMN total_study_time_minutes OPTIONS (
    column_name 'total_study_time_minutes'
);
ALTER FOREIGN TABLE ONLY public.user_stats ALTER COLUMN total_quizzes_taken OPTIONS (
    column_name 'total_quizzes_taken'
);
ALTER FOREIGN TABLE ONLY public.user_stats ALTER COLUMN average_quiz_score OPTIONS (
    column_name 'average_quiz_score'
);
ALTER FOREIGN TABLE ONLY public.user_stats ALTER COLUMN current_streak_days OPTIONS (
    column_name 'current_streak_days'
);
ALTER FOREIGN TABLE ONLY public.user_stats ALTER COLUMN longest_streak_days OPTIONS (
    column_name 'longest_streak_days'
);
ALTER FOREIGN TABLE ONLY public.user_stats ALTER COLUMN topics_mastered_count OPTIONS (
    column_name 'topics_mastered_count'
);
ALTER FOREIGN TABLE ONLY public.user_stats ALTER COLUMN last_study_date OPTIONS (
    column_name 'last_study_date'
);
ALTER FOREIGN TABLE ONLY public.user_stats ALTER COLUMN total_notes_created OPTIONS (
    column_name 'total_notes_created'
);
ALTER FOREIGN TABLE ONLY public.user_stats ALTER COLUMN total_documents_uploaded OPTIONS (
    column_name 'total_documents_uploaded'
);
ALTER FOREIGN TABLE ONLY public.user_stats ALTER COLUMN total_questions_answered OPTIONS (
    column_name 'total_questions_answered'
);
ALTER FOREIGN TABLE ONLY public.user_stats ALTER COLUMN last_updated_at OPTIONS (
    column_name 'last_updated_at'
);


ALTER FOREIGN TABLE public.user_stats OWNER TO postgres;

--
-- Name: mv_user_engagement; Type: MATERIALIZED VIEW; Schema: public; Owner: postgres
--

CREATE MATERIALIZED VIEW public.mv_user_engagement AS
 SELECT u.user_id,
    us.total_study_time_minutes,
    us.current_streak_days,
    us.longest_streak_days,
    count(DISTINCT ss.learning_session_id) AS total_sessions,
    count(DISTINCT qa.attempt_id) AS total_quizzes,
    avg(qa.score_percentage) AS avg_quiz_score,
    count(DISTINCT gn.note_id) AS total_notes
   FROM ((((public.users u
     LEFT JOIN public.user_stats us ON ((u.user_id = us.user_id)))
     LEFT JOIN public.learning_sessions ss ON ((u.user_id = ss.user_id)))
     LEFT JOIN public.quiz_attempts qa ON ((u.user_id = qa.user_id)))
     LEFT JOIN public.generated_notes gn ON ((u.user_id = gn.user_id)))
  WHERE (u.deleted_at IS NULL)
  GROUP BY u.user_id, us.total_study_time_minutes, us.current_streak_days, us.longest_streak_days
  WITH NO DATA;


ALTER MATERIALIZED VIEW public.mv_user_engagement OWNER TO postgres;

--
-- Name: mv_user_engagement_daily; Type: MATERIALIZED VIEW; Schema: public; Owner: postgres
--

CREATE MATERIALIZED VIEW public.mv_user_engagement_daily AS
 SELECT user_id,
    date(created_at) AS activity_date,
    count(DISTINCT learning_session_id) AS session_count,
    sum(duration_minutes) AS total_study_minutes,
    avg(focus_score) AS avg_focus_score,
    sum(notes_created_count) AS notes_created,
    sum(questions_asked_count) AS questions_asked
   FROM public.learning_sessions
  WHERE (user_id IS NOT NULL)
  GROUP BY user_id, (date(created_at))
  WITH NO DATA;


ALTER MATERIALIZED VIEW public.mv_user_engagement_daily OWNER TO postgres;

--
-- Name: MATERIALIZED VIEW mv_user_engagement_daily; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON MATERIALIZED VIEW public.mv_user_engagement_daily IS 'Daily aggregated user activity metrics - refresh hourly';


--
-- Name: topic_mastery; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.topic_mastery (
    user_id uuid NOT NULL,
    section_id uuid NOT NULL,
    mastery_level integer,
    last_reviewed_at timestamp with time zone,
    next_review_at timestamp with time zone,
    ease_factor numeric(3,2),
    interval_days integer
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'topic_mastery'
);
ALTER FOREIGN TABLE ONLY public.topic_mastery ALTER COLUMN user_id OPTIONS (
    column_name 'user_id'
);
ALTER FOREIGN TABLE ONLY public.topic_mastery ALTER COLUMN section_id OPTIONS (
    column_name 'section_id'
);
ALTER FOREIGN TABLE ONLY public.topic_mastery ALTER COLUMN mastery_level OPTIONS (
    column_name 'mastery_level'
);
ALTER FOREIGN TABLE ONLY public.topic_mastery ALTER COLUMN last_reviewed_at OPTIONS (
    column_name 'last_reviewed_at'
);
ALTER FOREIGN TABLE ONLY public.topic_mastery ALTER COLUMN next_review_at OPTIONS (
    column_name 'next_review_at'
);
ALTER FOREIGN TABLE ONLY public.topic_mastery ALTER COLUMN ease_factor OPTIONS (
    column_name 'ease_factor'
);
ALTER FOREIGN TABLE ONLY public.topic_mastery ALTER COLUMN interval_days OPTIONS (
    column_name 'interval_days'
);


ALTER FOREIGN TABLE public.topic_mastery OWNER TO postgres;

--
-- Name: user_achievements; Type: FOREIGN TABLE; Schema: public; Owner: postgres
--

CREATE FOREIGN TABLE public.user_achievements (
    user_achievement_id uuid NOT NULL,
    user_id uuid NOT NULL,
    achievement_id uuid NOT NULL,
    earned_at timestamp with time zone
)
SERVER app_db_server
OPTIONS (
    schema_name 'public',
    table_name 'user_achievements'
);
ALTER FOREIGN TABLE ONLY public.user_achievements ALTER COLUMN user_achievement_id OPTIONS (
    column_name 'user_achievement_id'
);
ALTER FOREIGN TABLE ONLY public.user_achievements ALTER COLUMN user_id OPTIONS (
    column_name 'user_id'
);
ALTER FOREIGN TABLE ONLY public.user_achievements ALTER COLUMN achievement_id OPTIONS (
    column_name 'achievement_id'
);
ALTER FOREIGN TABLE ONLY public.user_achievements ALTER COLUMN earned_at OPTIONS (
    column_name 'earned_at'
);


ALTER FOREIGN TABLE public.user_achievements OWNER TO postgres;

--
-- Name: mv_user_learning_journey; Type: MATERIALIZED VIEW; Schema: public; Owner: postgres
--

CREATE MATERIALIZED VIEW public.mv_user_learning_journey AS
 SELECT u.user_id,
    u.email,
    u.subscription_tier,
    u.created_at AS user_since,
    us.total_study_time_minutes,
    us.total_quizzes_taken,
    us.average_quiz_score,
    us.current_streak_days,
    us.longest_streak_days,
    us.topics_mastered_count,
    count(DISTINCT ss.learning_session_id) AS total_sessions,
    count(DISTINCT gn.note_id) AS total_notes,
    count(DISTINCT b.bookmark_id) AS total_bookmarks,
    count(DISTINCT tm.section_id) AS sections_with_mastery,
    avg(tm.mastery_level) AS avg_mastery_level,
    count(DISTINCT ua_achievements.achievement_id) AS achievements_earned
   FROM ((((((public.users u
     LEFT JOIN public.user_stats us ON ((u.user_id = us.user_id)))
     LEFT JOIN public.learning_sessions ss ON ((u.user_id = ss.user_id)))
     LEFT JOIN public.generated_notes gn ON ((u.user_id = gn.user_id)))
     LEFT JOIN public.bookmarks b ON ((u.user_id = b.user_id)))
     LEFT JOIN public.topic_mastery tm ON (((u.user_id = tm.user_id) AND (tm.mastery_level >= 70))))
     LEFT JOIN public.user_achievements ua_achievements ON ((u.user_id = ua_achievements.user_id)))
  WHERE (u.deleted_at IS NULL)
  GROUP BY u.user_id, u.email, u.subscription_tier, u.created_at, us.total_study_time_minutes, us.total_quizzes_taken, us.average_quiz_score, us.current_streak_days, us.longest_streak_days, us.topics_mastered_count
  WITH NO DATA;


ALTER MATERIALIZED VIEW public.mv_user_learning_journey OWNER TO postgres;

--
-- Name: v_active_users; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_active_users AS
 SELECT u.user_id,
    u.email,
    u.subscription_tier,
    max(ss.start_time) AS last_activity,
    count(DISTINCT date(ss.start_time)) AS active_days_last_30
   FROM (public.users u
     JOIN public.learning_sessions ss ON ((u.user_id = ss.user_id)))
  WHERE ((ss.start_time >= (CURRENT_DATE - '30 days'::interval)) AND (u.deleted_at IS NULL))
  GROUP BY u.user_id, u.email, u.subscription_tier;


ALTER VIEW public.v_active_users OWNER TO postgres;

--
-- Name: VIEW v_active_users; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON VIEW public.v_active_users IS 'Real-time view of recently active users';


--
-- Name: v_documents_needing_review; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_documents_needing_review AS
 SELECT document_id,
    title,
    processing_status,
    quality_score,
    view_count,
    created_at,
        CASE
            WHEN ((processing_status)::text = 'failed'::text) THEN 'Processing Failed'::text
            WHEN ((quality_score IS NOT NULL) AND (quality_score < 0.5)) THEN 'Low Quality'::text
            WHEN (((processing_status)::text = 'pending'::text) AND (created_at < (now() - '24:00:00'::interval))) THEN 'Stuck Processing'::text
            ELSE 'Unknown Issue'::text
        END AS issue_type
   FROM public.documents
  WHERE ((deleted_at IS NULL) AND (((processing_status)::text = ANY ((ARRAY['failed'::character varying, 'pending'::character varying])::text[])) OR ((quality_score IS NOT NULL) AND (quality_score < 0.5))));


ALTER VIEW public.v_documents_needing_review OWNER TO postgres;

--
-- Name: v_index_usage; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_index_usage AS
 SELECT schemaname,
    relname AS tablename,
    indexrelname AS indexname,
    idx_scan AS index_scans,
    idx_tup_read AS tuples_read,
    idx_tup_fetch AS tuples_fetched,
    pg_size_pretty(pg_relation_size((indexrelid)::regclass)) AS index_size
   FROM pg_stat_user_indexes
  WHERE (schemaname = 'public'::name)
  ORDER BY idx_scan DESC;


ALTER VIEW public.v_index_usage OWNER TO postgres;

--
-- Name: v_leaderboard_rankings; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_leaderboard_rankings AS
 SELECT user_id,
    leaderboard_type,
    reference_id,
    score,
    period,
    period_start,
    period_end,
    rank() OVER (PARTITION BY leaderboard_type, reference_id, period, period_start ORDER BY score DESC) AS rank
   FROM public.leaderboard_scores;


ALTER VIEW public.v_leaderboard_rankings OWNER TO postgres;

--
-- Name: v_spaced_repetition_due; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_spaced_repetition_due AS
 SELECT tm.user_id,
    u.email,
    tm.section_id,
    ds.section_title,
    ds.document_id,
    d.title AS document_title,
    tm.mastery_level,
    tm.next_review_at,
        CASE
            WHEN (tm.next_review_at < now()) THEN 'Overdue'::text
            WHEN (tm.next_review_at < (now() + '1 day'::interval)) THEN 'Due Soon'::text
            ELSE 'Scheduled'::text
        END AS urgency
   FROM (((public.topic_mastery tm
     JOIN public.users u ON ((tm.user_id = u.user_id)))
     JOIN public.document_sections ds ON ((tm.section_id = ds.section_id)))
     JOIN public.documents d ON ((ds.document_id = d.document_id)))
  WHERE ((tm.next_review_at IS NOT NULL) AND (tm.next_review_at <= (now() + '7 days'::interval)) AND (u.deleted_at IS NULL) AND (d.deleted_at IS NULL));


ALTER VIEW public.v_spaced_repetition_due OWNER TO postgres;

--
-- Name: VIEW v_spaced_repetition_due; Type: COMMENT; Schema: public; Owner: postgres
--

COMMENT ON VIEW public.v_spaced_repetition_due IS 'Items due for spaced repetition review';


--
-- Name: v_study_patterns; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_study_patterns AS
 SELECT user_id,
    EXTRACT(hour FROM start_time) AS study_hour,
    count(*) AS session_count,
    avg(duration_minutes) AS avg_duration,
    avg(focus_score) AS avg_focus
   FROM public.learning_sessions
  WHERE ((start_time >= (CURRENT_DATE - '90 days'::interval)) AND (user_id IS NOT NULL))
  GROUP BY user_id, (EXTRACT(hour FROM start_time));


ALTER VIEW public.v_study_patterns OWNER TO postgres;

--
-- Name: v_table_sizes; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_table_sizes AS
 SELECT schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(((((schemaname)::text || '.'::text) || (tablename)::text))::regclass)) AS size,
    pg_total_relation_size(((((schemaname)::text || '.'::text) || (tablename)::text))::regclass) AS size_bytes
   FROM pg_tables
  WHERE (schemaname = 'public'::name)
  ORDER BY (pg_total_relation_size(((((schemaname)::text || '.'::text) || (tablename)::text))::regclass)) DESC;


ALTER VIEW public.v_table_sizes OWNER TO postgres;

--
-- Name: analytics_jobs analytics_jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.analytics_jobs
    ADD CONSTRAINT analytics_jobs_pkey PRIMARY KEY (job_id);


--
-- Name: analytics_system_metrics analytics_system_metrics_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.analytics_system_metrics
    ADD CONSTRAINT analytics_system_metrics_pkey PRIMARY KEY (metric_date);


--
-- Name: analytics_user_cohorts analytics_user_cohorts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.analytics_user_cohorts
    ADD CONSTRAINT analytics_user_cohorts_pkey PRIMARY KEY (cohort_id);


--
-- Name: leaderboard_scores leaderboard_scores_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.leaderboard_scores
    ADD CONSTRAINT leaderboard_scores_pkey PRIMARY KEY (user_id, leaderboard_type, period, period_start);


--
-- Name: analytics_user_cohorts unique_cohort_month; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.analytics_user_cohorts
    ADD CONSTRAINT unique_cohort_month UNIQUE (cohort_month);


--
-- Name: idx_analytics_jobs_status; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_analytics_jobs_status ON public.analytics_jobs USING btree (status, started_at DESC);


--
-- Name: idx_analytics_jobs_type; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_analytics_jobs_type ON public.analytics_jobs USING btree (job_type, started_at DESC);


--
-- Name: idx_mv_dau; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_mv_dau ON public.mv_daily_active_users USING btree (activity_date);


--
-- Name: idx_mv_doc_stats; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_mv_doc_stats ON public.mv_document_stats USING btree (upload_date, source_type);


--
-- Name: idx_mv_document_analytics_pk; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_mv_document_analytics_pk ON public.mv_document_analytics USING btree (document_id);


--
-- Name: idx_mv_document_analytics_quality; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mv_document_analytics_quality ON public.mv_document_analytics USING btree (quality_score DESC NULLS LAST);


--
-- Name: idx_mv_document_analytics_subject; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mv_document_analytics_subject ON public.mv_document_analytics USING btree (subject_id);


--
-- Name: idx_mv_leaderboard_rank; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mv_leaderboard_rank ON public.mv_leaderboard_rankings USING btree (leaderboard_type, period, rank) WHERE (rank <= 100);


--
-- Name: idx_mv_leaderboard_type_period; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mv_leaderboard_type_period ON public.mv_leaderboard_rankings USING btree (leaderboard_type, period, period_start);


--
-- Name: idx_mv_leaderboard_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mv_leaderboard_user ON public.mv_leaderboard_rankings USING btree (user_id);


--
-- Name: idx_mv_popular_docs; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_mv_popular_docs ON public.mv_popular_documents USING btree (document_id);


--
-- Name: idx_mv_quiz_perf_accuracy; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mv_quiz_perf_accuracy ON public.mv_quiz_performance_by_section USING btree (accuracy_rate DESC);


--
-- Name: idx_mv_quiz_perf_document; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mv_quiz_perf_document ON public.mv_quiz_performance_by_section USING btree (document_id);


--
-- Name: idx_mv_quiz_perf_section_pk; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_mv_quiz_perf_section_pk ON public.mv_quiz_performance_by_section USING btree (section_id);


--
-- Name: idx_mv_user_engagement; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_mv_user_engagement ON public.mv_user_engagement USING btree (user_id);


--
-- Name: idx_mv_user_engagement_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mv_user_engagement_date ON public.mv_user_engagement_daily USING btree (activity_date DESC);


--
-- Name: idx_mv_user_engagement_pk; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_mv_user_engagement_pk ON public.mv_user_engagement_daily USING btree (user_id, activity_date);


--
-- Name: idx_mv_user_journey_engagement; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mv_user_journey_engagement ON public.mv_user_learning_journey USING btree (total_sessions DESC);


--
-- Name: idx_mv_user_journey_pk; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX idx_mv_user_journey_pk ON public.mv_user_learning_journey USING btree (user_id);


--
-- Name: idx_mv_user_journey_tier; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_mv_user_journey_tier ON public.mv_user_learning_journey USING btree (subscription_tier);


--
-- PostgreSQL database dump complete
--


