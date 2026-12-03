--
-- PostgreSQL database dump
--

\restrict GfOB0xsYMUcLvtY1xr7yXFPkjqdTqYjfXTugtbCaev5ZnkUUxplYibqatcvKkg0

-- Dumped from database version 18.6 (Postgres.app)
-- Dumped by pg_dump version 18.6 (Homebrew)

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

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: agente; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.agente (
    id_agente integer NOT NULL,
    codigo_agente character varying(20) NOT NULL,
    nombre_completo character varying(100) NOT NULL,
    entidad character varying(20) NOT NULL,
    CONSTRAINT agente_entidad_check CHECK (((entidad)::text = ANY (ARRAY[('TRANSITO MUNICIPAL'::character varying)::text, ('POLICIA DE TRANSITO'::character varying)::text])))
);


--
-- Name: agente_id_agente_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.agente_id_agente_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: agente_id_agente_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.agente_id_agente_seq OWNED BY public.agente.id_agente;


--
-- Name: barrio; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.barrio (
    id_barrio integer NOT NULL,
    nombre character varying(60) NOT NULL,
    CONSTRAINT barrio_nombre_check CHECK (((nombre)::text <> ALL (ARRAY[('DESCONOCIDO'::character varying)::text, ('ZONA DESCONOCIDA'::character varying)::text, ('SIN INFORMACION'::character varying)::text, ('NO REPORTADO'::character varying)::text])))
);


--
-- Name: barrio_id_barrio_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.barrio_id_barrio_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: barrio_id_barrio_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.barrio_id_barrio_seq OWNED BY public.barrio.id_barrio;


--
-- Name: factor; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.factor (
    id_factor integer NOT NULL,
    codigo_ipat character(3) NOT NULL,
    nombre character varying(80) NOT NULL,
    categoria character varying(25) NOT NULL,
    CONSTRAINT factor_categoria_check CHECK (((categoria)::text = ANY (ARRAY[('CICLISTA O MOTOCICLISTA'::character varying)::text, ('CONDUCTOR'::character varying)::text, ('VEHICULO'::character varying)::text, ('VIA'::character varying)::text, ('PEATON'::character varying)::text, ('PASAJERO O ACOMPANANTE'::character varying)::text])))
);


--
-- Name: factor_id_factor_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.factor_id_factor_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: factor_id_factor_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.factor_id_factor_seq OWNED BY public.factor.id_factor;


--
-- Name: hipotesis; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.hipotesis (
    radicado character varying(20) NOT NULL,
    id_factor integer NOT NULL
);


--
-- Name: historial_intervencion; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.historial_intervencion (
    id_intervencion integer NOT NULL,
    id_via integer,
    id_barrio integer,
    tipo character varying(25) NOT NULL,
    descripcion character varying(200) NOT NULL,
    fecha_inicio date NOT NULL,
    fecha_fin date,
    costo numeric(14,2),
    CONSTRAINT ck_historial_un_lugar CHECK (((id_via IS NULL) <> (id_barrio IS NULL))),
    CONSTRAINT historial_intervencion_check CHECK ((fecha_fin >= fecha_inicio)),
    CONSTRAINT historial_intervencion_costo_check CHECK ((costo >= (0)::numeric)),
    CONSTRAINT historial_intervencion_tipo_check CHECK (((tipo)::text = ANY (ARRAY[('SEÑALIZACION'::character varying)::text, ('PASO PEATONAL'::character varying)::text, ('CONTROL DE VELOCIDAD'::character varying)::text, ('CAMPAÑA DE EDUCACION VIAL'::character varying)::text, ('CONTROL DE ALCOHOLEMIA'::character varying)::text, ('FOTODETECCION'::character varying)::text])))
);


--
-- Name: historial_intervencion_id_intervencion_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.historial_intervencion_id_intervencion_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: historial_intervencion_id_intervencion_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.historial_intervencion_id_intervencion_seq OWNED BY public.historial_intervencion.id_intervencion;


--
-- Name: persona; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.persona (
    id_persona integer NOT NULL,
    radicado character varying(20) NOT NULL,
    id_vehiculo integer,
    rol character varying(11) NOT NULL,
    edad smallint,
    sexo character varying(15),
    usaba_proteccion boolean,
    estado character varying(9) NOT NULL,
    dias_hasta_fallecimiento smallint,
    CONSTRAINT ck_fallecido_30_dias CHECK (((((estado)::text = 'FALLECIDO'::text) AND (dias_hasta_fallecimiento IS NOT NULL) AND ((dias_hasta_fallecimiento >= 0) AND (dias_hasta_fallecimiento <= 30))) OR (((estado)::text <> 'FALLECIDO'::text) AND (dias_hasta_fallecimiento IS NULL)))),
    CONSTRAINT ck_peaton_sin_vehiculo CHECK ((((rol)::text = 'PEATON'::text) = (id_vehiculo IS NULL))),
    CONSTRAINT persona_edad_check CHECK (((edad >= 0) AND (edad <= 120))),
    CONSTRAINT persona_estado_check CHECK (((estado)::text = ANY (ARRAY[('ILESO'::character varying)::text, ('HERIDO'::character varying)::text, ('FALLECIDO'::character varying)::text]))),
    CONSTRAINT persona_rol_check CHECK (((rol)::text = ANY (ARRAY[('CONDUCTOR'::character varying)::text, ('ACOMPANANTE'::character varying)::text, ('PASAJERO'::character varying)::text, ('PEATON'::character varying)::text]))),
    CONSTRAINT persona_sexo_check CHECK (((sexo)::text = ANY (ARRAY[('HOMBRE'::character varying)::text, ('MUJER'::character varying)::text, ('INDETERMINADO'::character varying)::text])))
);


--
-- Name: persona_id_persona_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.persona_id_persona_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: persona_id_persona_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.persona_id_persona_seq OWNED BY public.persona.id_persona;


--
-- Name: siniestro; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.siniestro (
    radicado character varying(20) NOT NULL,
    fecha date NOT NULL,
    hora time without time zone,
    direccion character varying(150),
    latitud numeric(9,6),
    longitud numeric(9,6),
    clase character varying(20),
    gravedad character varying(12) NOT NULL,
    diseno character varying(15),
    origen_registro character varying(9) DEFAULT 'IPAT'::character varying NOT NULL,
    id_barrio integer,
    id_via integer,
    id_agente integer,
    CONSTRAINT ck_coordenadas_completas CHECK (((latitud IS NULL) = (longitud IS NULL))),
    CONSTRAINT ck_registro_ipat_completo CHECK ((((origen_registro)::text = 'HISTORICO'::text) OR ((id_agente IS NOT NULL) AND (id_barrio IS NOT NULL) AND (id_via IS NOT NULL)))),
    CONSTRAINT siniestro_clase_check CHECK (((clase)::text = ANY (ARRAY[('CHOQUE'::character varying)::text, ('ATROPELLO'::character varying)::text, ('VOLCAMIENTO'::character varying)::text, ('CAIDA DE OCUPANTE'::character varying)::text, ('INCENDIO'::character varying)::text, ('OTRO'::character varying)::text]))),
    CONSTRAINT siniestro_direccion_check CHECK (((direccion)::text <> ALL (ARRAY[('DESCONOCIDO'::character varying)::text, ('SIN INFORMACION'::character varying)::text]))),
    CONSTRAINT siniestro_diseno_check CHECK (((diseno)::text = ANY (ARRAY[('GLORIETA'::character varying)::text, ('INTERSECCION'::character varying)::text, ('LOTE O PREDIO'::character varying)::text, ('PASO A NIVEL'::character varying)::text, ('PASO ELEVADO'::character varying)::text, ('PASO INFERIOR'::character varying)::text, ('PUENTE'::character varying)::text, ('PONTON'::character varying)::text, ('VIA PEATONAL'::character varying)::text, ('TRAMO DE VIA'::character varying)::text, ('TUNEL'::character varying)::text, ('CICLO RUTA'::character varying)::text, ('VIA TRONCAL'::character varying)::text]))),
    CONSTRAINT siniestro_fecha_check CHECK ((fecha <= CURRENT_DATE)),
    CONSTRAINT siniestro_gravedad_check CHECK (((gravedad)::text = ANY (ARRAY[('SOLO DAÑOS'::character varying)::text, ('CON HERIDOS'::character varying)::text, ('CON MUERTOS'::character varying)::text]))),
    CONSTRAINT siniestro_latitud_check CHECK (((latitud >= ('-90'::integer)::numeric) AND (latitud <= (90)::numeric))),
    CONSTRAINT siniestro_longitud_check CHECK (((longitud >= ('-180'::integer)::numeric) AND (longitud <= (180)::numeric))),
    CONSTRAINT siniestro_origen_registro_check CHECK (((origen_registro)::text = ANY (ARRAY[('HISTORICO'::character varying)::text, ('IPAT'::character varying)::text])))
);


--
-- Name: via; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.via (
    id_via integer NOT NULL,
    nombre character varying(80) NOT NULL,
    tipo_via character varying(10),
    limite_velocidad_kmh smallint,
    CONSTRAINT via_limite_velocidad_kmh_check CHECK (((limite_velocidad_kmh >= 10) AND (limite_velocidad_kmh <= 120))),
    CONSTRAINT via_nombre_check CHECK (((nombre)::text <> ALL (ARRAY[('DESCONOCIDO'::character varying)::text, ('ZONA DESCONOCIDA'::character varying)::text, ('SIN INFORMACION'::character varying)::text, ('NO REPORTADO'::character varying)::text]))),
    CONSTRAINT via_tipo_via_check CHECK (((tipo_via)::text = ANY (ARRAY[('URBANA'::character varying)::text, ('RURAL'::character varying)::text, ('CARRETERA'::character varying)::text])))
);


--
-- Name: v_efecto_intervencion; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_efecto_intervencion AS
 WITH lim AS (
         SELECT min(siniestro.fecha) AS desde,
            max(siniestro.fecha) AS hasta
           FROM public.siniestro
          WHERE ((siniestro.origen_registro)::text = 'IPAT'::text)
        ), h AS (
         SELECT hi.id_intervencion,
            hi.tipo,
            hi.costo,
            hi.fecha_inicio,
            hi.id_via,
            hi.id_barrio,
                CASE
                    WHEN (hi.id_via IS NOT NULL) THEN 'VIA'::text
                    ELSE 'BARRIO'::text
                END AS tipo_lugar,
            COALESCE(v.nombre, b.nombre) AS lugar
           FROM (((public.historial_intervencion hi
             LEFT JOIN public.via v ON ((v.id_via = hi.id_via)))
             LEFT JOIN public.barrio b ON ((b.id_barrio = hi.id_barrio)))
             CROSS JOIN lim)
          WHERE (((hi.fecha_inicio - '1 year'::interval) >= lim.desde) AND ((hi.fecha_inicio + '1 year'::interval) <= (lim.hasta + 1)))
        ), diario AS (
         SELECT siniestro.fecha,
            count(*) AS n
           FROM public.siniestro
          WHERE ((siniestro.origen_registro)::text = 'IPAT'::text)
          GROUP BY siniestro.fecha
        ), total AS (
         SELECT h_1.id_intervencion,
            COALESCE(sum(d.n) FILTER (WHERE (d.fecha < h_1.fecha_inicio)), (0)::numeric) AS tot_antes,
            COALESCE(sum(d.n) FILTER (WHERE (d.fecha >= h_1.fecha_inicio)), (0)::numeric) AS tot_despues
           FROM (h h_1
             JOIN diario d ON (((d.fecha >= (h_1.fecha_inicio - '1 year'::interval)) AND (d.fecha < (h_1.fecha_inicio + '1 year'::interval)))))
          GROUP BY h_1.id_intervencion
        ), lugar_via AS (
         SELECT h_1.id_intervencion,
            count(*) FILTER (WHERE (s.fecha < h_1.fecha_inicio)) AS antes,
            count(*) FILTER (WHERE (s.fecha >= h_1.fecha_inicio)) AS despues
           FROM (h h_1
             JOIN public.siniestro s ON ((((s.origen_registro)::text = 'IPAT'::text) AND (s.id_via = h_1.id_via) AND (s.fecha >= (h_1.fecha_inicio - '1 year'::interval)) AND (s.fecha < (h_1.fecha_inicio + '1 year'::interval)))))
          WHERE (h_1.tipo_lugar = 'VIA'::text)
          GROUP BY h_1.id_intervencion
        ), lugar_barrio AS (
         SELECT h_1.id_intervencion,
            count(*) FILTER (WHERE (s.fecha < h_1.fecha_inicio)) AS antes,
            count(*) FILTER (WHERE (s.fecha >= h_1.fecha_inicio)) AS despues
           FROM (h h_1
             JOIN public.siniestro s ON ((((s.origen_registro)::text = 'IPAT'::text) AND (s.id_barrio = h_1.id_barrio) AND (s.fecha >= (h_1.fecha_inicio - '1 year'::interval)) AND (s.fecha < (h_1.fecha_inicio + '1 year'::interval)))))
          WHERE (h_1.tipo_lugar = 'BARRIO'::text)
          GROUP BY h_1.id_intervencion
        ), c AS (
         SELECT h_1.id_intervencion,
            COALESCE(lv.antes, lb.antes, (0)::bigint) AS antes,
            COALESCE(lv.despues, lb.despues, (0)::bigint) AS despues,
            (t.tot_antes - (COALESCE(lv.antes, lb.antes, (0)::bigint))::numeric) AS resto_antes,
            (t.tot_despues - (COALESCE(lv.despues, lb.despues, (0)::bigint))::numeric) AS resto_despues
           FROM (((h h_1
             JOIN total t ON ((t.id_intervencion = h_1.id_intervencion)))
             LEFT JOIN lugar_via lv ON ((lv.id_intervencion = h_1.id_intervencion)))
             LEFT JOIN lugar_barrio lb ON ((lb.id_intervencion = h_1.id_intervencion)))
        )
 SELECT h.id_intervencion,
    h.tipo,
    h.costo,
    h.fecha_inicio,
    h.tipo_lugar,
    h.lugar,
    c.antes,
    c.despues,
    c.resto_antes,
    c.resto_despues,
    (c.antes - c.despues) AS evitados_brutos,
    round(((((c.antes)::numeric * c.resto_despues) / NULLIF(c.resto_antes, (0)::numeric)) - (c.despues)::numeric), 1) AS evitados_netos
   FROM (h
     JOIN c USING (id_intervencion));


--
-- Name: v_efecto_intervencion_original; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.v_efecto_intervencion_original AS
 WITH lim AS (
         SELECT min(siniestro.fecha) AS desde,
            max(siniestro.fecha) AS hasta
           FROM public.siniestro
          WHERE ((siniestro.origen_registro)::text = 'IPAT'::text)
        ), h AS (
         SELECT hi.id_intervencion,
            hi.tipo,
            hi.costo,
            hi.fecha_inicio,
            hi.id_via,
            hi.id_barrio,
                CASE
                    WHEN (hi.id_via IS NOT NULL) THEN 'VIA'::text
                    ELSE 'BARRIO'::text
                END AS tipo_lugar,
            COALESCE(v.nombre, b.nombre) AS lugar
           FROM (((public.historial_intervencion hi
             LEFT JOIN public.via v ON ((v.id_via = hi.id_via)))
             LEFT JOIN public.barrio b ON ((b.id_barrio = hi.id_barrio)))
             CROSS JOIN lim)
          WHERE (((hi.fecha_inicio - '1 year'::interval) >= lim.desde) AND ((hi.fecha_inicio + '1 year'::interval) <= (lim.hasta + 1)))
        ), conteo AS (
         SELECT h_1.id_intervencion,
            count(*) FILTER (WHERE (x.en_lugar AND (s.fecha < h_1.fecha_inicio))) AS antes,
            count(*) FILTER (WHERE (x.en_lugar AND (s.fecha >= h_1.fecha_inicio))) AS despues,
            count(*) FILTER (WHERE ((NOT x.en_lugar) AND (s.fecha < h_1.fecha_inicio))) AS resto_antes,
            count(*) FILTER (WHERE ((NOT x.en_lugar) AND (s.fecha >= h_1.fecha_inicio))) AS resto_despues
           FROM ((h h_1
             JOIN public.siniestro s ON ((((s.origen_registro)::text = 'IPAT'::text) AND (s.fecha >= (h_1.fecha_inicio - '1 year'::interval)) AND (s.fecha < (h_1.fecha_inicio + '1 year'::interval)))))
             CROSS JOIN LATERAL ( SELECT
                        CASE h_1.tipo_lugar
                            WHEN 'VIA'::text THEN (s.id_via = h_1.id_via)
                            ELSE (s.id_barrio = h_1.id_barrio)
                        END AS en_lugar) x)
          GROUP BY h_1.id_intervencion
        )
 SELECT h.id_intervencion,
    h.tipo,
    h.costo,
    h.fecha_inicio,
    h.tipo_lugar,
    h.lugar,
    c.antes,
    c.despues,
    c.resto_antes,
    c.resto_despues,
    (c.antes - c.despues) AS evitados_brutos,
    round(((((c.antes)::numeric * (c.resto_despues)::numeric) / (NULLIF(c.resto_antes, 0))::numeric) - (c.despues)::numeric), 1) AS evitados_netos
   FROM (h
     JOIN conteo c USING (id_intervencion));


--
-- Name: vehiculo; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.vehiculo (
    id_vehiculo integer NOT NULL,
    radicado character varying(20) NOT NULL,
    clase_vehiculo character varying(15) NOT NULL,
    placa character varying(10),
    servicio character varying(12),
    se_dio_a_la_fuga boolean DEFAULT false NOT NULL,
    CONSTRAINT vehiculo_clase_vehiculo_check CHECK (((clase_vehiculo)::text = ANY (ARRAY[('AUTOMOVIL'::character varying)::text, ('BUS'::character varying)::text, ('BUSETA'::character varying)::text, ('CAMION'::character varying)::text, ('CAMIONETA'::character varying)::text, ('CAMPERO'::character varying)::text, ('MICROBUS'::character varying)::text, ('TRACTOCAMION'::character varying)::text, ('MOTOCICLETA'::character varying)::text, ('MOTOCARRO'::character varying)::text, ('MOTOTRICICLO'::character varying)::text, ('CUATRIMOTO'::character varying)::text, ('VOLQUETA'::character varying)::text, ('BICICLETA'::character varying)::text, ('OTRO'::character varying)::text]))),
    CONSTRAINT vehiculo_servicio_check CHECK (((servicio)::text = ANY (ARRAY[('PARTICULAR'::character varying)::text, ('PUBLICO'::character varying)::text, ('DIPLOMATICO'::character varying)::text, ('OFICIAL'::character varying)::text, ('ESPECIAL'::character varying)::text, ('OTRO'::character varying)::text])))
);


--
-- Name: vehiculo_id_vehiculo_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.vehiculo_id_vehiculo_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: vehiculo_id_vehiculo_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.vehiculo_id_vehiculo_seq OWNED BY public.vehiculo.id_vehiculo;


--
-- Name: via_id_via_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.via_id_via_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: via_id_via_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.via_id_via_seq OWNED BY public.via.id_via;


--
-- Name: agente id_agente; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agente ALTER COLUMN id_agente SET DEFAULT nextval('public.agente_id_agente_seq'::regclass);


--
-- Name: barrio id_barrio; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.barrio ALTER COLUMN id_barrio SET DEFAULT nextval('public.barrio_id_barrio_seq'::regclass);


--
-- Name: factor id_factor; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.factor ALTER COLUMN id_factor SET DEFAULT nextval('public.factor_id_factor_seq'::regclass);


--
-- Name: historial_intervencion id_intervencion; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.historial_intervencion ALTER COLUMN id_intervencion SET DEFAULT nextval('public.historial_intervencion_id_intervencion_seq'::regclass);


--
-- Name: persona id_persona; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.persona ALTER COLUMN id_persona SET DEFAULT nextval('public.persona_id_persona_seq'::regclass);


--
-- Name: vehiculo id_vehiculo; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vehiculo ALTER COLUMN id_vehiculo SET DEFAULT nextval('public.vehiculo_id_vehiculo_seq'::regclass);


--
-- Name: via id_via; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.via ALTER COLUMN id_via SET DEFAULT nextval('public.via_id_via_seq'::regclass);


--
-- Name: agente agente_codigo_agente_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agente
    ADD CONSTRAINT agente_codigo_agente_key UNIQUE (codigo_agente);


--
-- Name: agente agente_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.agente
    ADD CONSTRAINT agente_pkey PRIMARY KEY (id_agente);


--
-- Name: barrio barrio_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.barrio
    ADD CONSTRAINT barrio_nombre_key UNIQUE (nombre);


--
-- Name: barrio barrio_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.barrio
    ADD CONSTRAINT barrio_pkey PRIMARY KEY (id_barrio);


--
-- Name: factor factor_codigo_ipat_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.factor
    ADD CONSTRAINT factor_codigo_ipat_key UNIQUE (codigo_ipat);


--
-- Name: factor factor_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.factor
    ADD CONSTRAINT factor_pkey PRIMARY KEY (id_factor);


--
-- Name: hipotesis hipotesis_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hipotesis
    ADD CONSTRAINT hipotesis_pkey PRIMARY KEY (radicado, id_factor);


--
-- Name: historial_intervencion historial_intervencion_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.historial_intervencion
    ADD CONSTRAINT historial_intervencion_pkey PRIMARY KEY (id_intervencion);


--
-- Name: persona persona_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.persona
    ADD CONSTRAINT persona_pkey PRIMARY KEY (id_persona);


--
-- Name: siniestro siniestro_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.siniestro
    ADD CONSTRAINT siniestro_pkey PRIMARY KEY (radicado);


--
-- Name: vehiculo uq_vehiculo_id_radicado; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vehiculo
    ADD CONSTRAINT uq_vehiculo_id_radicado UNIQUE (id_vehiculo, radicado);


--
-- Name: vehiculo vehiculo_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vehiculo
    ADD CONSTRAINT vehiculo_pkey PRIMARY KEY (id_vehiculo);


--
-- Name: via via_nombre_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.via
    ADD CONSTRAINT via_nombre_key UNIQUE (nombre);


--
-- Name: via via_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.via
    ADD CONSTRAINT via_pkey PRIMARY KEY (id_via);


--
-- Name: ix_siniestro_origen_barrio_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_siniestro_origen_barrio_fecha ON public.siniestro USING btree (origen_registro, id_barrio, fecha);


--
-- Name: ix_siniestro_origen_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_siniestro_origen_fecha ON public.siniestro USING btree (origen_registro, fecha);


--
-- Name: ix_siniestro_origen_via_fecha; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_siniestro_origen_via_fecha ON public.siniestro USING btree (origen_registro, id_via, fecha);


--
-- Name: uq_un_conductor_por_vehiculo; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_un_conductor_por_vehiculo ON public.persona USING btree (id_vehiculo) WHERE ((rol)::text = 'CONDUCTOR'::text);


--
-- Name: persona fk_persona_vehiculo_mismo_siniestro; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.persona
    ADD CONSTRAINT fk_persona_vehiculo_mismo_siniestro FOREIGN KEY (id_vehiculo, radicado) REFERENCES public.vehiculo(id_vehiculo, radicado);


--
-- Name: hipotesis hipotesis_id_factor_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hipotesis
    ADD CONSTRAINT hipotesis_id_factor_fkey FOREIGN KEY (id_factor) REFERENCES public.factor(id_factor);


--
-- Name: hipotesis hipotesis_radicado_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hipotesis
    ADD CONSTRAINT hipotesis_radicado_fkey FOREIGN KEY (radicado) REFERENCES public.siniestro(radicado);


--
-- Name: historial_intervencion historial_intervencion_id_barrio_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.historial_intervencion
    ADD CONSTRAINT historial_intervencion_id_barrio_fkey FOREIGN KEY (id_barrio) REFERENCES public.barrio(id_barrio);


--
-- Name: historial_intervencion historial_intervencion_id_via_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.historial_intervencion
    ADD CONSTRAINT historial_intervencion_id_via_fkey FOREIGN KEY (id_via) REFERENCES public.via(id_via);


--
-- Name: persona persona_radicado_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.persona
    ADD CONSTRAINT persona_radicado_fkey FOREIGN KEY (radicado) REFERENCES public.siniestro(radicado);


--
-- Name: siniestro siniestro_id_agente_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.siniestro
    ADD CONSTRAINT siniestro_id_agente_fkey FOREIGN KEY (id_agente) REFERENCES public.agente(id_agente);


--
-- Name: siniestro siniestro_id_barrio_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.siniestro
    ADD CONSTRAINT siniestro_id_barrio_fkey FOREIGN KEY (id_barrio) REFERENCES public.barrio(id_barrio);


--
-- Name: siniestro siniestro_id_via_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.siniestro
    ADD CONSTRAINT siniestro_id_via_fkey FOREIGN KEY (id_via) REFERENCES public.via(id_via);


--
-- Name: vehiculo vehiculo_radicado_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.vehiculo
    ADD CONSTRAINT vehiculo_radicado_fkey FOREIGN KEY (radicado) REFERENCES public.siniestro(radicado);


--
-- PostgreSQL database dump complete
--

\unrestrict GfOB0xsYMUcLvtY1xr7yXFPkjqdTqYjfXTugtbCaev5ZnkUUxplYibqatcvKkg0

