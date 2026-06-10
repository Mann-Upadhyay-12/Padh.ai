--
-- PostgreSQL database dump
--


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
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA public;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


--
-- Name: create_next_quarter_partitions(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.create_next_quarter_partitions() RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
    next_quarter_start DATE;
    next_quarter_end DATE;
    partition_name TEXT;
BEGIN
    next_quarter_start := DATE_TRUNC('quarter', CURRENT_DATE + INTERVAL '3 months');
    next_quarter_end := next_quarter_start + INTERVAL '3 months';
    partition_name := TO_CHAR(next_quarter_start, 'YYYY') || '_q' ||
                     EXTRACT(QUARTER FROM next_quarter_start)::TEXT;
   
    -- Create partitions and indexes for learning_session_activity_logs
    EXECUTE format(
        'CREATE TABLE IF NOT EXISTS learning_session_activity_logs_%s PARTITION OF learning_session_activity_logs FOR VALUES FROM (%L) TO (%L)',
        partition_name, next_quarter_start, next_quarter_end
    );
    EXECUTE format('CREATE INDEX ON learning_session_activity_logs_%s (learning_session_id, timestamp DESC)', partition_name);
    EXECUTE format('CREATE INDEX ON learning_session_activity_logs_%s (user_id, timestamp DESC)', partition_name);
    EXECUTE format('CREATE INDEX ON learning_session_activity_logs_%s (activity_type, timestamp DESC)', partition_name);
   
    -- Create partitions and indexes for api_usage_logs
    EXECUTE format(
        'CREATE TABLE IF NOT EXISTS api_usage_logs_%s PARTITION OF api_usage_logs FOR VALUES FROM (%L) TO (%L)',
        partition_name, next_quarter_start, next_quarter_end
    );
    EXECUTE format('CREATE INDEX ON api_usage_logs_%s (user_id, timestamp DESC)', partition_name);
    EXECUTE format('CREATE INDEX ON api_usage_logs_%s (api_name, timestamp DESC)', partition_name);
    EXECUTE format('CREATE INDEX ON api_usage_logs_%s (response_status) WHERE response_status >= 400', partition_name);
    EXECUTE format('CREATE INDEX ON api_usage_logs_%s (cost DESC) WHERE cost > 0', partition_name);
   
    -- Create partitions and indexes for audit_log
    EXECUTE format(
        'CREATE TABLE IF NOT EXISTS audit_log_%s PARTITION OF audit_log FOR VALUES FROM (%L) TO (%L)',
        partition_name, next_quarter_start, next_quarter_end
    );
    EXECUTE format('CREATE INDEX ON audit_log_%s (table_name, changed_at DESC)', partition_name);
    EXECUTE format('CREATE INDEX ON audit_log_%s (changed_by, changed_at DESC)', partition_name);
    EXECUTE format('CREATE INDEX ON audit_log_%s (record_id, changed_at DESC)', partition_name);
    EXECUTE format('CREATE INDEX ON audit_log_%s (action, changed_at DESC)', partition_name);

    -- Create partitions and indexes for system_metrics
    EXECUTE format(
        'CREATE TABLE IF NOT EXISTS system_metrics_%s PARTITION OF system_metrics FOR VALUES FROM (%L) TO (%L)',
        partition_name, next_quarter_start, next_quarter_end
    );
    EXECUTE format('CREATE INDEX ON system_metrics_%s (metric_name, recorded_at DESC)', partition_name);
    EXECUTE format('CREATE INDEX ON system_metrics_%s (metric_value DESC, recorded_at DESC)', partition_name);
   
    RAISE NOTICE 'Created partitions and indexes for %', partition_name;
END;
$$;


ALTER FUNCTION public.create_next_quarter_partitions() OWNER TO postgres;

SET default_tablespace = '';

--
-- Name: api_usage_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.api_usage_logs (
    log_id uuid DEFAULT gen_random_uuid() NOT NULL,
    api_name character varying(50) NOT NULL,
    endpoint character varying(255),
    user_id uuid,
    request_payload jsonb,
    response_status integer,
    latency_ms integer,
    cost numeric(10,4),
    error_message text,
    "timestamp" timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT api_usage_logs_cost_check CHECK ((cost >= (0)::numeric)),
    CONSTRAINT api_usage_logs_latency_ms_check CHECK ((latency_ms >= 0))
)
PARTITION BY RANGE ("timestamp");


ALTER TABLE public.api_usage_logs OWNER TO postgres;

SET default_table_access_method = heap;

--
-- Name: api_usage_logs_2025_q1; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.api_usage_logs_2025_q1 (
    log_id uuid DEFAULT gen_random_uuid() CONSTRAINT api_usage_logs_log_id_not_null NOT NULL,
    api_name character varying(50) CONSTRAINT api_usage_logs_api_name_not_null NOT NULL,
    endpoint character varying(255),
    user_id uuid,
    request_payload jsonb,
    response_status integer,
    latency_ms integer,
    cost numeric(10,4),
    error_message text,
    "timestamp" timestamp with time zone DEFAULT now() CONSTRAINT api_usage_logs_timestamp_not_null NOT NULL,
    CONSTRAINT api_usage_logs_cost_check CHECK ((cost >= (0)::numeric)),
    CONSTRAINT api_usage_logs_latency_ms_check CHECK ((latency_ms >= 0))
);


ALTER TABLE public.api_usage_logs_2025_q1 OWNER TO postgres;

--
-- Name: api_usage_logs_2025_q2; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.api_usage_logs_2025_q2 (
    log_id uuid DEFAULT gen_random_uuid() CONSTRAINT api_usage_logs_log_id_not_null NOT NULL,
    api_name character varying(50) CONSTRAINT api_usage_logs_api_name_not_null NOT NULL,
    endpoint character varying(255),
    user_id uuid,
    request_payload jsonb,
    response_status integer,
    latency_ms integer,
    cost numeric(10,4),
    error_message text,
    "timestamp" timestamp with time zone DEFAULT now() CONSTRAINT api_usage_logs_timestamp_not_null NOT NULL,
    CONSTRAINT api_usage_logs_cost_check CHECK ((cost >= (0)::numeric)),
    CONSTRAINT api_usage_logs_latency_ms_check CHECK ((latency_ms >= 0))
);


ALTER TABLE public.api_usage_logs_2025_q2 OWNER TO postgres;

--
-- Name: api_usage_logs_2025_q3; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.api_usage_logs_2025_q3 (
    log_id uuid DEFAULT gen_random_uuid() CONSTRAINT api_usage_logs_log_id_not_null NOT NULL,
    api_name character varying(50) CONSTRAINT api_usage_logs_api_name_not_null NOT NULL,
    endpoint character varying(255),
    user_id uuid,
    request_payload jsonb,
    response_status integer,
    latency_ms integer,
    cost numeric(10,4),
    error_message text,
    "timestamp" timestamp with time zone DEFAULT now() CONSTRAINT api_usage_logs_timestamp_not_null NOT NULL,
    CONSTRAINT api_usage_logs_cost_check CHECK ((cost >= (0)::numeric)),
    CONSTRAINT api_usage_logs_latency_ms_check CHECK ((latency_ms >= 0))
);


ALTER TABLE public.api_usage_logs_2025_q3 OWNER TO postgres;

--
-- Name: api_usage_logs_2025_q4; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.api_usage_logs_2025_q4 (
    log_id uuid DEFAULT gen_random_uuid() CONSTRAINT api_usage_logs_log_id_not_null NOT NULL,
    api_name character varying(50) CONSTRAINT api_usage_logs_api_name_not_null NOT NULL,
    endpoint character varying(255),
    user_id uuid,
    request_payload jsonb,
    response_status integer,
    latency_ms integer,
    cost numeric(10,4),
    error_message text,
    "timestamp" timestamp with time zone DEFAULT now() CONSTRAINT api_usage_logs_timestamp_not_null NOT NULL,
    CONSTRAINT api_usage_logs_cost_check CHECK ((cost >= (0)::numeric)),
    CONSTRAINT api_usage_logs_latency_ms_check CHECK ((latency_ms >= 0))
);


ALTER TABLE public.api_usage_logs_2025_q4 OWNER TO postgres;

--
-- Name: audit_log; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_log (
    audit_id uuid DEFAULT gen_random_uuid() NOT NULL,
    table_name character varying(50) NOT NULL,
    record_id uuid,
    action character varying(20) NOT NULL,
    changed_data jsonb,
    changed_by uuid,
    ip_address inet,
    user_agent text,
    changed_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT audit_log_action_check CHECK (((action)::text = ANY ((ARRAY['INSERT'::character varying, 'UPDATE'::character varying, 'DELETE'::character varying])::text[])))
)
PARTITION BY RANGE (changed_at);


ALTER TABLE public.audit_log OWNER TO postgres;

--
-- Name: audit_log_2025_q1; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_log_2025_q1 (
    audit_id uuid DEFAULT gen_random_uuid() CONSTRAINT audit_log_audit_id_not_null NOT NULL,
    table_name character varying(50) CONSTRAINT audit_log_table_name_not_null NOT NULL,
    record_id uuid,
    action character varying(20) CONSTRAINT audit_log_action_not_null NOT NULL,
    changed_data jsonb,
    changed_by uuid,
    ip_address inet,
    user_agent text,
    changed_at timestamp with time zone DEFAULT now() CONSTRAINT audit_log_changed_at_not_null NOT NULL,
    CONSTRAINT audit_log_action_check CHECK (((action)::text = ANY ((ARRAY['INSERT'::character varying, 'UPDATE'::character varying, 'DELETE'::character varying])::text[])))
);


ALTER TABLE public.audit_log_2025_q1 OWNER TO postgres;

--
-- Name: audit_log_2025_q2; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_log_2025_q2 (
    audit_id uuid DEFAULT gen_random_uuid() CONSTRAINT audit_log_audit_id_not_null NOT NULL,
    table_name character varying(50) CONSTRAINT audit_log_table_name_not_null NOT NULL,
    record_id uuid,
    action character varying(20) CONSTRAINT audit_log_action_not_null NOT NULL,
    changed_data jsonb,
    changed_by uuid,
    ip_address inet,
    user_agent text,
    changed_at timestamp with time zone DEFAULT now() CONSTRAINT audit_log_changed_at_not_null NOT NULL,
    CONSTRAINT audit_log_action_check CHECK (((action)::text = ANY ((ARRAY['INSERT'::character varying, 'UPDATE'::character varying, 'DELETE'::character varying])::text[])))
);


ALTER TABLE public.audit_log_2025_q2 OWNER TO postgres;

--
-- Name: audit_log_2025_q3; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_log_2025_q3 (
    audit_id uuid DEFAULT gen_random_uuid() CONSTRAINT audit_log_audit_id_not_null NOT NULL,
    table_name character varying(50) CONSTRAINT audit_log_table_name_not_null NOT NULL,
    record_id uuid,
    action character varying(20) CONSTRAINT audit_log_action_not_null NOT NULL,
    changed_data jsonb,
    changed_by uuid,
    ip_address inet,
    user_agent text,
    changed_at timestamp with time zone DEFAULT now() CONSTRAINT audit_log_changed_at_not_null NOT NULL,
    CONSTRAINT audit_log_action_check CHECK (((action)::text = ANY ((ARRAY['INSERT'::character varying, 'UPDATE'::character varying, 'DELETE'::character varying])::text[])))
);


ALTER TABLE public.audit_log_2025_q3 OWNER TO postgres;

--
-- Name: audit_log_2025_q4; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_log_2025_q4 (
    audit_id uuid DEFAULT gen_random_uuid() CONSTRAINT audit_log_audit_id_not_null NOT NULL,
    table_name character varying(50) CONSTRAINT audit_log_table_name_not_null NOT NULL,
    record_id uuid,
    action character varying(20) CONSTRAINT audit_log_action_not_null NOT NULL,
    changed_data jsonb,
    changed_by uuid,
    ip_address inet,
    user_agent text,
    changed_at timestamp with time zone DEFAULT now() CONSTRAINT audit_log_changed_at_not_null NOT NULL,
    CONSTRAINT audit_log_action_check CHECK (((action)::text = ANY ((ARRAY['INSERT'::character varying, 'UPDATE'::character varying, 'DELETE'::character varying])::text[])))
);


ALTER TABLE public.audit_log_2025_q4 OWNER TO postgres;

--
-- Name: rate_limits; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.rate_limits (
    user_id uuid NOT NULL,
    action_type character varying(50) NOT NULL,
    count integer DEFAULT 0,
    reset_at timestamp with time zone NOT NULL
);


ALTER TABLE public.rate_limits OWNER TO postgres;

--
-- Name: search_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.search_history (
    search_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    query text NOT NULL,
    results_count integer,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.search_history OWNER TO postgres;

--
-- Name: learning_session_activity_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.learning_session_activity_logs (
    activity_id uuid DEFAULT gen_random_uuid() NOT NULL,
    learning_session_id uuid NOT NULL,
    user_id uuid NOT NULL,
    activity_type character varying(50) NOT NULL,
    "timestamp" timestamp with time zone DEFAULT now() NOT NULL,
    metadata jsonb
)
PARTITION BY RANGE ("timestamp");


ALTER TABLE public.learning_session_activity_logs OWNER TO postgres;

--
-- Name: learning_session_activity_logs_2025_q1; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.learning_session_activity_logs_2025_q1 (
    activity_id uuid DEFAULT gen_random_uuid() CONSTRAINT learning_session_activity_logs_activity_id_not_null NOT NULL,
    learning_session_id uuid CONSTRAINT learning_session_activity_logs_learning_session_id_not_null NOT NULL,
    user_id uuid CONSTRAINT learning_session_activity_logs_user_id_not_null NOT NULL,
    activity_type character varying(50) CONSTRAINT learning_session_activity_logs_activity_type_not_null NOT NULL,
    "timestamp" timestamp with time zone DEFAULT now() CONSTRAINT learning_session_activity_logs_timestamp_not_null NOT NULL,
    metadata jsonb
);


ALTER TABLE public.learning_session_activity_logs_2025_q1 OWNER TO postgres;

--
-- Name: learning_session_activity_logs_2025_q2; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.learning_session_activity_logs_2025_q2 (
    activity_id uuid DEFAULT gen_random_uuid() CONSTRAINT learning_session_activity_logs_activity_id_not_null NOT NULL,
    learning_session_id uuid CONSTRAINT learning_session_activity_logs_learning_session_id_not_null NOT NULL,
    user_id uuid CONSTRAINT learning_session_activity_logs_user_id_not_null NOT NULL,
    activity_type character varying(50) CONSTRAINT learning_session_activity_logs_activity_type_not_null NOT NULL,
    "timestamp" timestamp with time zone DEFAULT now() CONSTRAINT learning_session_activity_logs_timestamp_not_null NOT NULL,
    metadata jsonb
);


ALTER TABLE public.learning_session_activity_logs_2025_q2 OWNER TO postgres;

--
-- Name: learning_session_activity_logs_2025_q3; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.learning_session_activity_logs_2025_q3 (
    activity_id uuid DEFAULT gen_random_uuid() CONSTRAINT learning_session_activity_logs_activity_id_not_null NOT NULL,
    learning_session_id uuid CONSTRAINT learning_session_activity_logs_learning_session_id_not_null NOT NULL,
    user_id uuid CONSTRAINT learning_session_activity_logs_user_id_not_null NOT NULL,
    activity_type character varying(50) CONSTRAINT learning_session_activity_logs_activity_type_not_null NOT NULL,
    "timestamp" timestamp with time zone DEFAULT now() CONSTRAINT learning_session_activity_logs_timestamp_not_null NOT NULL,
    metadata jsonb
);


ALTER TABLE public.learning_session_activity_logs_2025_q3 OWNER TO postgres;

--
-- Name: learning_session_activity_logs_2025_q4; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.learning_session_activity_logs_2025_q4 (
    activity_id uuid DEFAULT gen_random_uuid() CONSTRAINT learning_session_activity_logs_activity_id_not_null NOT NULL,
    learning_session_id uuid CONSTRAINT learning_session_activity_logs_learning_session_id_not_null NOT NULL,
    user_id uuid CONSTRAINT learning_session_activity_logs_user_id_not_null NOT NULL,
    activity_type character varying(50) CONSTRAINT learning_session_activity_logs_activity_type_not_null NOT NULL,
    "timestamp" timestamp with time zone DEFAULT now() CONSTRAINT learning_session_activity_logs_timestamp_not_null NOT NULL,
    metadata jsonb
);


ALTER TABLE public.learning_session_activity_logs_2025_q4 OWNER TO postgres;

--
-- Name: system_metrics; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.system_metrics (
    metric_id uuid DEFAULT gen_random_uuid() NOT NULL,
    metric_name character varying(100) NOT NULL,
    metric_value numeric(15,4),
    metadata jsonb,
    recorded_at timestamp with time zone DEFAULT now() NOT NULL
)
PARTITION BY RANGE (recorded_at);


ALTER TABLE public.system_metrics OWNER TO postgres;

--
-- Name: system_metrics_2025_q1; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.system_metrics_2025_q1 (
    metric_id uuid DEFAULT gen_random_uuid() CONSTRAINT system_metrics_metric_id_not_null NOT NULL,
    metric_name character varying(100) CONSTRAINT system_metrics_metric_name_not_null NOT NULL,
    metric_value numeric(15,4),
    metadata jsonb,
    recorded_at timestamp with time zone DEFAULT now() CONSTRAINT system_metrics_recorded_at_not_null NOT NULL
);


ALTER TABLE public.system_metrics_2025_q1 OWNER TO postgres;

--
-- Name: system_metrics_2025_q2; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.system_metrics_2025_q2 (
    metric_id uuid DEFAULT gen_random_uuid() CONSTRAINT system_metrics_metric_id_not_null NOT NULL,
    metric_name character varying(100) CONSTRAINT system_metrics_metric_name_not_null NOT NULL,
    metric_value numeric(15,4),
    metadata jsonb,
    recorded_at timestamp with time zone DEFAULT now() CONSTRAINT system_metrics_recorded_at_not_null NOT NULL
);


ALTER TABLE public.system_metrics_2025_q2 OWNER TO postgres;

--
-- Name: system_metrics_2025_q3; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.system_metrics_2025_q3 (
    metric_id uuid DEFAULT gen_random_uuid() CONSTRAINT system_metrics_metric_id_not_null NOT NULL,
    metric_name character varying(100) CONSTRAINT system_metrics_metric_name_not_null NOT NULL,
    metric_value numeric(15,4),
    metadata jsonb,
    recorded_at timestamp with time zone DEFAULT now() CONSTRAINT system_metrics_recorded_at_not_null NOT NULL
);


ALTER TABLE public.system_metrics_2025_q3 OWNER TO postgres;

--
-- Name: system_metrics_2025_q4; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.system_metrics_2025_q4 (
    metric_id uuid DEFAULT gen_random_uuid() CONSTRAINT system_metrics_metric_id_not_null NOT NULL,
    metric_name character varying(100) CONSTRAINT system_metrics_metric_name_not_null NOT NULL,
    metric_value numeric(15,4),
    metadata jsonb,
    recorded_at timestamp with time zone DEFAULT now() CONSTRAINT system_metrics_recorded_at_not_null NOT NULL
);


ALTER TABLE public.system_metrics_2025_q4 OWNER TO postgres;

--
-- Name: api_usage_logs_2025_q1; Type: TABLE ATTACH; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.api_usage_logs ATTACH PARTITION public.api_usage_logs_2025_q1 FOR VALUES FROM ('2025-01-01 00:00:00+05:30') TO ('2025-04-01 00:00:00+05:30');


--
-- Name: api_usage_logs_2025_q2; Type: TABLE ATTACH; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.api_usage_logs ATTACH PARTITION public.api_usage_logs_2025_q2 FOR VALUES FROM ('2025-04-01 00:00:00+05:30') TO ('2025-07-01 00:00:00+05:30');


--
-- Name: api_usage_logs_2025_q3; Type: TABLE ATTACH; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.api_usage_logs ATTACH PARTITION public.api_usage_logs_2025_q3 FOR VALUES FROM ('2025-07-01 00:00:00+05:30') TO ('2025-10-01 00:00:00+05:30');


--
-- Name: api_usage_logs_2025_q4; Type: TABLE ATTACH; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.api_usage_logs ATTACH PARTITION public.api_usage_logs_2025_q4 FOR VALUES FROM ('2025-10-01 00:00:00+05:30') TO ('2026-01-01 00:00:00+05:30');


--
-- Name: audit_log_2025_q1; Type: TABLE ATTACH; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_log ATTACH PARTITION public.audit_log_2025_q1 FOR VALUES FROM ('2025-01-01 00:00:00+05:30') TO ('2025-04-01 00:00:00+05:30');


--
-- Name: audit_log_2025_q2; Type: TABLE ATTACH; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_log ATTACH PARTITION public.audit_log_2025_q2 FOR VALUES FROM ('2025-04-01 00:00:00+05:30') TO ('2025-07-01 00:00:00+05:30');


--
-- Name: audit_log_2025_q3; Type: TABLE ATTACH; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_log ATTACH PARTITION public.audit_log_2025_q3 FOR VALUES FROM ('2025-07-01 00:00:00+05:30') TO ('2025-10-01 00:00:00+05:30');


--
-- Name: audit_log_2025_q4; Type: TABLE ATTACH; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_log ATTACH PARTITION public.audit_log_2025_q4 FOR VALUES FROM ('2025-10-01 00:00:00+05:30') TO ('2026-01-01 00:00:00+05:30');


--
-- Name: learning_session_activity_logs_2025_q1; Type: TABLE ATTACH; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_session_activity_logs ATTACH PARTITION public.learning_session_activity_logs_2025_q1 FOR VALUES FROM ('2025-01-01 00:00:00+05:30') TO ('2025-04-01 00:00:00+05:30');


--
-- Name: learning_session_activity_logs_2025_q2; Type: TABLE ATTACH; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_session_activity_logs ATTACH PARTITION public.learning_session_activity_logs_2025_q2 FOR VALUES FROM ('2025-04-01 00:00:00+05:30') TO ('2025-07-01 00:00:00+05:30');


--
-- Name: learning_session_activity_logs_2025_q3; Type: TABLE ATTACH; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_session_activity_logs ATTACH PARTITION public.learning_session_activity_logs_2025_q3 FOR VALUES FROM ('2025-07-01 00:00:00+05:30') TO ('2025-10-01 00:00:00+05:30');


--
-- Name: learning_session_activity_logs_2025_q4; Type: TABLE ATTACH; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_session_activity_logs ATTACH PARTITION public.learning_session_activity_logs_2025_q4 FOR VALUES FROM ('2025-10-01 00:00:00+05:30') TO ('2026-01-01 00:00:00+05:30');


--
-- Name: system_metrics_2025_q1; Type: TABLE ATTACH; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_metrics ATTACH PARTITION public.system_metrics_2025_q1 FOR VALUES FROM ('2025-01-01 00:00:00+05:30') TO ('2025-04-01 00:00:00+05:30');


--
-- Name: system_metrics_2025_q2; Type: TABLE ATTACH; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_metrics ATTACH PARTITION public.system_metrics_2025_q2 FOR VALUES FROM ('2025-04-01 00:00:00+05:30') TO ('2025-07-01 00:00:00+05:30');


--
-- Name: system_metrics_2025_q3; Type: TABLE ATTACH; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_metrics ATTACH PARTITION public.system_metrics_2025_q3 FOR VALUES FROM ('2025-07-01 00:00:00+05:30') TO ('2025-10-01 00:00:00+05:30');


--
-- Name: system_metrics_2025_q4; Type: TABLE ATTACH; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_metrics ATTACH PARTITION public.system_metrics_2025_q4 FOR VALUES FROM ('2025-10-01 00:00:00+05:30') TO ('2026-01-01 00:00:00+05:30');


--
-- Name: api_usage_logs api_usage_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.api_usage_logs
    ADD CONSTRAINT api_usage_logs_pkey PRIMARY KEY (log_id, "timestamp");


--
-- Name: api_usage_logs_2025_q1 api_usage_logs_2025_q1_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.api_usage_logs_2025_q1
    ADD CONSTRAINT api_usage_logs_2025_q1_pkey PRIMARY KEY (log_id, "timestamp");


--
-- Name: api_usage_logs_2025_q2 api_usage_logs_2025_q2_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.api_usage_logs_2025_q2
    ADD CONSTRAINT api_usage_logs_2025_q2_pkey PRIMARY KEY (log_id, "timestamp");


--
-- Name: api_usage_logs_2025_q3 api_usage_logs_2025_q3_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.api_usage_logs_2025_q3
    ADD CONSTRAINT api_usage_logs_2025_q3_pkey PRIMARY KEY (log_id, "timestamp");


--
-- Name: api_usage_logs_2025_q4 api_usage_logs_2025_q4_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.api_usage_logs_2025_q4
    ADD CONSTRAINT api_usage_logs_2025_q4_pkey PRIMARY KEY (log_id, "timestamp");


--
-- Name: audit_log audit_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_log
    ADD CONSTRAINT audit_log_pkey PRIMARY KEY (audit_id, changed_at);


--
-- Name: audit_log_2025_q1 audit_log_2025_q1_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_log_2025_q1
    ADD CONSTRAINT audit_log_2025_q1_pkey PRIMARY KEY (audit_id, changed_at);


--
-- Name: audit_log_2025_q2 audit_log_2025_q2_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_log_2025_q2
    ADD CONSTRAINT audit_log_2025_q2_pkey PRIMARY KEY (audit_id, changed_at);


--
-- Name: audit_log_2025_q3 audit_log_2025_q3_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_log_2025_q3
    ADD CONSTRAINT audit_log_2025_q3_pkey PRIMARY KEY (audit_id, changed_at);


--
-- Name: audit_log_2025_q4 audit_log_2025_q4_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_log_2025_q4
    ADD CONSTRAINT audit_log_2025_q4_pkey PRIMARY KEY (audit_id, changed_at);


--
-- Name: rate_limits rate_limits_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.rate_limits
    ADD CONSTRAINT rate_limits_pkey PRIMARY KEY (user_id, action_type);


--
-- Name: search_history search_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.search_history
    ADD CONSTRAINT search_history_pkey PRIMARY KEY (search_id);


--
-- Name: learning_session_activity_logs learning_session_activity_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_session_activity_logs
    ADD CONSTRAINT learning_session_activity_logs_pkey PRIMARY KEY (activity_id, "timestamp");


--
-- Name: learning_session_activity_logs_2025_q1 learning_session_activity_logs_2025_q1_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_session_activity_logs_2025_q1
    ADD CONSTRAINT learning_session_activity_logs_2025_q1_pkey PRIMARY KEY (activity_id, "timestamp");


--
-- Name: learning_session_activity_logs_2025_q2 learning_session_activity_logs_2025_q2_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_session_activity_logs_2025_q2
    ADD CONSTRAINT learning_session_activity_logs_2025_q2_pkey PRIMARY KEY (activity_id, "timestamp");


--
-- Name: learning_session_activity_logs_2025_q3 learning_session_activity_logs_2025_q3_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_session_activity_logs_2025_q3
    ADD CONSTRAINT learning_session_activity_logs_2025_q3_pkey PRIMARY KEY (activity_id, "timestamp");


--
-- Name: learning_session_activity_logs_2025_q4 learning_session_activity_logs_2025_q4_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.learning_session_activity_logs_2025_q4
    ADD CONSTRAINT learning_session_activity_logs_2025_q4_pkey PRIMARY KEY (activity_id, "timestamp");


--
-- Name: system_metrics system_metrics_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_metrics
    ADD CONSTRAINT system_metrics_pkey PRIMARY KEY (metric_id, recorded_at);


--
-- Name: system_metrics_2025_q1 system_metrics_2025_q1_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_metrics_2025_q1
    ADD CONSTRAINT system_metrics_2025_q1_pkey PRIMARY KEY (metric_id, recorded_at);


--
-- Name: system_metrics_2025_q2 system_metrics_2025_q2_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_metrics_2025_q2
    ADD CONSTRAINT system_metrics_2025_q2_pkey PRIMARY KEY (metric_id, recorded_at);


--
-- Name: system_metrics_2025_q3 system_metrics_2025_q3_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_metrics_2025_q3
    ADD CONSTRAINT system_metrics_2025_q3_pkey PRIMARY KEY (metric_id, recorded_at);


--
-- Name: system_metrics_2025_q4 system_metrics_2025_q4_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_metrics_2025_q4
    ADD CONSTRAINT system_metrics_2025_q4_pkey PRIMARY KEY (metric_id, recorded_at);


--
-- Name: idx_activity_session; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_activity_session ON ONLY public.learning_session_activity_logs USING btree (learning_session_id, "timestamp" DESC);


--
-- Name: idx_search_history_user; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_search_history_user ON public.search_history USING btree (user_id, created_at DESC);


--
-- Name: api_usage_logs_2025_q1_pkey; Type: INDEX ATTACH; Schema: public; Owner: postgres
--

ALTER INDEX public.api_usage_logs_pkey ATTACH PARTITION public.api_usage_logs_2025_q1_pkey;


--
-- Name: api_usage_logs_2025_q2_pkey; Type: INDEX ATTACH; Schema: public; Owner: postgres
--

ALTER INDEX public.api_usage_logs_pkey ATTACH PARTITION public.api_usage_logs_2025_q2_pkey;


--
-- Name: api_usage_logs_2025_q3_pkey; Type: INDEX ATTACH; Schema: public; Owner: postgres
--

ALTER INDEX public.api_usage_logs_pkey ATTACH PARTITION public.api_usage_logs_2025_q3_pkey;


--
-- Name: api_usage_logs_2025_q4_pkey; Type: INDEX ATTACH; Schema: public; Owner: postgres
--

ALTER INDEX public.api_usage_logs_pkey ATTACH PARTITION public.api_usage_logs_2025_q4_pkey;


--
-- Name: audit_log_2025_q1_pkey; Type: INDEX ATTACH; Schema: public; Owner: postgres
--

ALTER INDEX public.audit_log_pkey ATTACH PARTITION public.audit_log_2025_q1_pkey;


--
-- Name: audit_log_2025_q2_pkey; Type: INDEX ATTACH; Schema: public; Owner: postgres
--

ALTER INDEX public.audit_log_pkey ATTACH PARTITION public.audit_log_2025_q2_pkey;


--
-- Name: audit_log_2025_q3_pkey; Type: INDEX ATTACH; Schema: public; Owner: postgres
--

ALTER INDEX public.audit_log_pkey ATTACH PARTITION public.audit_log_2025_q3_pkey;


--
-- Name: audit_log_2025_q4_pkey; Type: INDEX ATTACH; Schema: public; Owner: postgres
--

ALTER INDEX public.audit_log_pkey ATTACH PARTITION public.audit_log_2025_q4_pkey;


--
-- Name: learning_session_activity_logs_2025_q1_pkey; Type: INDEX ATTACH; Schema: public; Owner: postgres
--

ALTER INDEX public.learning_session_activity_logs_pkey ATTACH PARTITION public.learning_session_activity_logs_2025_q1_pkey;


--
-- Name: learning_session_activity_logs_2025_q2_pkey; Type: INDEX ATTACH; Schema: public; Owner: postgres
--

ALTER INDEX public.learning_session_activity_logs_pkey ATTACH PARTITION public.learning_session_activity_logs_2025_q2_pkey;


--
-- Name: learning_session_activity_logs_2025_q3_pkey; Type: INDEX ATTACH; Schema: public; Owner: postgres
--

ALTER INDEX public.learning_session_activity_logs_pkey ATTACH PARTITION public.learning_session_activity_logs_2025_q3_pkey;


--
-- Name: learning_session_activity_logs_2025_q4_pkey; Type: INDEX ATTACH; Schema: public; Owner: postgres
--

ALTER INDEX public.learning_session_activity_logs_pkey ATTACH PARTITION public.learning_session_activity_logs_2025_q4_pkey;


--
-- Name: system_metrics_2025_q1_pkey; Type: INDEX ATTACH; Schema: public; Owner: postgres
--

ALTER INDEX public.system_metrics_pkey ATTACH PARTITION public.system_metrics_2025_q1_pkey;


--
-- Name: system_metrics_2025_q2_pkey; Type: INDEX ATTACH; Schema: public; Owner: postgres
--

ALTER INDEX public.system_metrics_pkey ATTACH PARTITION public.system_metrics_2025_q2_pkey;


--
-- Name: system_metrics_2025_q3_pkey; Type: INDEX ATTACH; Schema: public; Owner: postgres
--

ALTER INDEX public.system_metrics_pkey ATTACH PARTITION public.system_metrics_2025_q3_pkey;


--
-- Name: system_metrics_2025_q4_pkey; Type: INDEX ATTACH; Schema: public; Owner: postgres
--

ALTER INDEX public.system_metrics_pkey ATTACH PARTITION public.system_metrics_2025_q4_pkey;


--
-- PostgreSQL database dump complete
--


