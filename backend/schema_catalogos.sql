-- ====================================================================
-- FINANZAS-APP — TABLAS DE CATÁLOGOS ACADÉMICOS (Importados de Pasaporte2)
-- Oferta académica y eventos — SIN datos de usuarios ni inscripciones
-- ====================================================================

USE finanzas_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS materias;
DROP TABLE IF EXISTS eventos;
DROP TABLE IF EXISTS aulas;
DROP TABLE IF EXISTS carreras;
SET FOREIGN_KEY_CHECKS = 1;

-- ────────────────────────────────────────────────────────────────────
-- 1. TABLA: carreras (Catálogo de carreras académicas)
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE carreras (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    legacy_id       BIGINT UNSIGNED NULL COMMENT 'ID original en Pasaporte2',
    nombre          VARCHAR(200)    NOT NULL,
    clave           VARCHAR(50)     NULL,
    descripcion     TEXT            NULL,
    activa          BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE INDEX uq_carreras_legacy (legacy_id),
    INDEX idx_carreras_clave (clave)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ────────────────────────────────────────────────────────────────────
-- 2. TABLA: aulas (Catálogo de aulas / espacios físicos)
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE aulas (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    legacy_id       BIGINT UNSIGNED NULL COMMENT 'ID original en Pasaporte2',
    nombre          VARCHAR(150)    NOT NULL,
    edificio        VARCHAR(100)    NULL,
    capacidad       INT UNSIGNED    NULL,
    activa          BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE INDEX uq_aulas_legacy (legacy_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ────────────────────────────────────────────────────────────────────
-- 3. TABLA: materias (Catálogo de materias vinculadas a carrera)
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE materias (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    legacy_id       BIGINT UNSIGNED NULL COMMENT 'ID original en Pasaporte2',
    carrera_id      BIGINT UNSIGNED NULL,
    nombre          VARCHAR(200)    NOT NULL,
    clave           VARCHAR(50)     NULL,
    creditos        INT UNSIGNED    NULL,
    semestre        INT UNSIGNED    NULL,
    activa          BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (carrera_id) REFERENCES carreras(id) ON DELETE SET NULL,
    UNIQUE INDEX uq_materias_legacy (legacy_id),
    INDEX idx_materias_carrera (carrera_id),
    INDEX idx_materias_clave (clave)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ────────────────────────────────────────────────────────────────────
-- 4. TABLA: eventos (Catálogo de eventos generales)
-- ────────────────────────────────────────────────────────────────────
CREATE TABLE eventos (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    legacy_id       BIGINT UNSIGNED NULL COMMENT 'ID original en Pasaporte2',
    nombre          VARCHAR(250)    NOT NULL,
    descripcion     TEXT            NULL,
    fecha_inicio    DATETIME        NULL,
    fecha_fin       DATETIME        NULL,
    lugar           VARCHAR(200)    NULL,
    activo          BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE INDEX uq_eventos_legacy (legacy_id),
    INDEX idx_eventos_fecha (fecha_inicio)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
