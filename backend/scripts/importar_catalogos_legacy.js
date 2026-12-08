#!/usr/bin/env node

/**
 * ============================================================================
 *  importar_catalogos_legacy.js
 * ============================================================================
 *  Transfiere la oferta académica y eventos desde la BD "Pasaporte2" (MySQL)
 *  hacia la BD local de Finanzas-App.
 *
 *  Tablas importadas (en orden de dependencias):
 *    1. carrera   ➔  carreras
 *    2. aula      ➔  aulas
 *    3. materia   ➔  materias  (vinculando con carrera_id)
 *    4. evento    ➔  eventos
 *
 *  Tablas OMITIDAS deliberadamente:
 *    ✗ usuario, usuario_tiene_perfil, asistencia, asistencia_clase, registro
 *
 *  Uso:
 *    node scripts/importar_catalogos_legacy.js                   # ejecuta la importación
 *    node scripts/importar_catalogos_legacy.js --dry-run          # solo previsualiza
 *    node scripts/importar_catalogos_legacy.js --dry-run --verbose # previsualiza con detalle
 *
 *  Variables de entorno requeridas (o parámetros en .env):
 *    LEGACY_DB_HOST, LEGACY_DB_USER, LEGACY_DB_PASSWORD, LEGACY_DB_NAME
 *    DB_HOST, DB_USER, DB_PASSWORD, DB_NAME  (destino — ya existentes)
 * ============================================================================
 */

const mysql = require('mysql2/promise');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

// ─── Configuración ─────────────────────────────────────────────────────────

const LEGACY_CONFIG = {
    host:     process.env.LEGACY_DB_HOST     || 'localhost',
    user:     process.env.LEGACY_DB_USER     || 'root',
    password: process.env.LEGACY_DB_PASSWORD || '',
    database: process.env.LEGACY_DB_NAME     || 'Pasaporte2',
    // Solo lectura: nunca escribimos en la BD legacy
    connectionLimit: 1,
    connectTimeout: 10000,
};

const DEST_CONFIG = {
    host:     process.env.DB_HOST     || 'localhost',
    user:     process.env.DB_USER     || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME     || 'finanzas_db',
    connectionLimit: 5,
};

// Tablas que se OMITEN deliberadamente — documentadas para auditoría
const TABLAS_OMITIDAS = [
    'usuario',
    'usuario_tiene_perfil',
    'asistencia',
    'asistencia_clase',
    'registro',
];

// ─── Flags CLI ──────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const VERBOSE = args.includes('--verbose');

// ─── Helpers ────────────────────────────────────────────────────────────────

function log(msg) {
    console.log(`[importar_catalogos] ${msg}`);
}

function logVerbose(msg) {
    if (VERBOSE) console.log(`  ↳ ${msg}`);
}

function logTable(label, rows) {
    log(`${label}: ${rows.length} registros encontrados`);
}

function banner() {
    console.log('');
    console.log('═══════════════════════════════════════════════════════════');
    console.log('  IMPORTAR CATÁLOGOS LEGACY  (Pasaporte2 → Finanzas-App)');
    console.log('═══════════════════════════════════════════════════════════');
    if (DRY_RUN) {
        console.log('  ⚠️  MODO DRY-RUN — No se realizarán cambios en la BD');
    }
    console.log('');
}

// ─── Importadores por tabla ─────────────────────────────────────────────────

/**
 * 1. carrera ➔ carreras
 */
async function importarCarreras(legacy, dest) {
    log('📚 [1/4] Importando carreras...');

    const [rows] = await legacy.query(
        'SELECT id, nombre, clave, descripcion FROM carrera ORDER BY id'
    );
    logTable('  carrera (legacy)', rows);

    if (rows.length === 0) return { imported: 0, skipped: 0 };

    let imported = 0;
    let skipped = 0;

    for (const row of rows) {
        // Verificar si ya existe por legacy_id (idempotencia)
        const [existing] = await dest.query(
            'SELECT id FROM carreras WHERE legacy_id = ?', [row.id]
        );

        if (existing.length > 0) {
            logVerbose(`Carrera legacy_id=${row.id} "${row.nombre}" ya existe → omitir`);
            skipped++;
            continue;
        }

        logVerbose(`Carrera legacy_id=${row.id} "${row.nombre}"`);

        if (!DRY_RUN) {
            await dest.query(
                `INSERT INTO carreras (legacy_id, nombre, clave, descripcion)
                 VALUES (?, ?, ?, ?)`,
                [row.id, row.nombre, row.clave || null, row.descripcion || null]
            );
        }
        imported++;
    }

    log(`  ✅ carreras: ${imported} importadas, ${skipped} omitidas (ya existían)`);
    return { imported, skipped };
}

/**
 * 2. aula ➔ aulas
 */
async function importarAulas(legacy, dest) {
    log('🏫 [2/4] Importando aulas...');

    const [rows] = await legacy.query(
        'SELECT id, nombre, edificio, capacidad FROM aula ORDER BY id'
    );
    logTable('  aula (legacy)', rows);

    if (rows.length === 0) return { imported: 0, skipped: 0 };

    let imported = 0;
    let skipped = 0;

    for (const row of rows) {
        const [existing] = await dest.query(
            'SELECT id FROM aulas WHERE legacy_id = ?', [row.id]
        );

        if (existing.length > 0) {
            logVerbose(`Aula legacy_id=${row.id} "${row.nombre}" ya existe → omitir`);
            skipped++;
            continue;
        }

        logVerbose(`Aula legacy_id=${row.id} "${row.nombre}"`);

        if (!DRY_RUN) {
            await dest.query(
                `INSERT INTO aulas (legacy_id, nombre, edificio, capacidad)
                 VALUES (?, ?, ?, ?)`,
                [row.id, row.nombre, row.edificio || null, row.capacidad || null]
            );
        }
        imported++;
    }

    log(`  ✅ aulas: ${imported} importadas, ${skipped} omitidas (ya existían)`);
    return { imported, skipped };
}

/**
 * 3. materia ➔ materias (vinculando con carrera_id)
 */
async function importarMaterias(legacy, dest) {
    log('📖 [3/4] Importando materias (vinculando con carreras)...');

    const [rows] = await legacy.query(
        'SELECT id, carrera_id, nombre, clave, creditos, semestre FROM materia ORDER BY id'
    );
    logTable('  materia (legacy)', rows);

    if (rows.length === 0) return { imported: 0, skipped: 0, sinCarrera: 0 };

    // Construir mapa de legacy_id → new_id para carreras
    const [carreraMap] = await dest.query('SELECT id, legacy_id FROM carreras WHERE legacy_id IS NOT NULL');
    const carreraLookup = {};
    for (const c of carreraMap) {
        carreraLookup[c.legacy_id] = c.id;
    }

    let imported = 0;
    let skipped = 0;
    let sinCarrera = 0;

    for (const row of rows) {
        const [existing] = await dest.query(
            'SELECT id FROM materias WHERE legacy_id = ?', [row.id]
        );

        if (existing.length > 0) {
            logVerbose(`Materia legacy_id=${row.id} "${row.nombre}" ya existe → omitir`);
            skipped++;
            continue;
        }

        // Resolver carrera_id legacy → nuevo id
        let newCarreraId = null;
        if (row.carrera_id) {
            newCarreraId = carreraLookup[row.carrera_id] || null;
            if (!newCarreraId) {
                logVerbose(`⚠ Materia "${row.nombre}": carrera legacy_id=${row.carrera_id} no encontrada`);
                sinCarrera++;
            }
        }

        logVerbose(`Materia legacy_id=${row.id} "${row.nombre}" → carrera_id=${newCarreraId}`);

        if (!DRY_RUN) {
            await dest.query(
                `INSERT INTO materias (legacy_id, carrera_id, nombre, clave, creditos, semestre)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [row.id, newCarreraId, row.nombre, row.clave || null, row.creditos || null, row.semestre || null]
            );
        }
        imported++;
    }

    log(`  ✅ materias: ${imported} importadas, ${skipped} omitidas, ${sinCarrera} sin carrera asociada`);
    return { imported, skipped, sinCarrera };
}

/**
 * 4. evento ➔ eventos
 */
async function importarEventos(legacy, dest) {
    log('📅 [4/4] Importando eventos...');

    const [rows] = await legacy.query(
        'SELECT id, nombre, descripcion, fecha_inicio, fecha_fin, lugar FROM evento ORDER BY id'
    );
    logTable('  evento (legacy)', rows);

    if (rows.length === 0) return { imported: 0, skipped: 0 };

    let imported = 0;
    let skipped = 0;

    for (const row of rows) {
        const [existing] = await dest.query(
            'SELECT id FROM eventos WHERE legacy_id = ?', [row.id]
        );

        if (existing.length > 0) {
            logVerbose(`Evento legacy_id=${row.id} "${row.nombre}" ya existe → omitir`);
            skipped++;
            continue;
        }

        logVerbose(`Evento legacy_id=${row.id} "${row.nombre}"`);

        if (!DRY_RUN) {
            await dest.query(
                `INSERT INTO eventos (legacy_id, nombre, descripcion, fecha_inicio, fecha_fin, lugar)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [row.id, row.nombre, row.descripcion || null, row.fecha_inicio || null, row.fecha_fin || null, row.lugar || null]
            );
        }
        imported++;
    }

    log(`  ✅ eventos: ${imported} importadas, ${skipped} omitidas (ya existían)`);
    return { imported, skipped };
}

// ─── Orquestador principal ──────────────────────────────────────────────────

async function main() {
    banner();

    // Info de seguridad: tablas omitidas
    log('🔒 Tablas OMITIDAS deliberadamente (datos sensibles):');
    TABLAS_OMITIDAS.forEach(t => log(`   ✗ ${t}`));
    console.log('');

    let legacy, dest;

    try {
        // ── Conectar a BD legacy (solo lectura) ──
        log(`🔗 Conectando a Pasaporte2 (${LEGACY_CONFIG.host}/${LEGACY_CONFIG.database})...`);
        legacy = await mysql.createPool(LEGACY_CONFIG);
        await legacy.query('SELECT 1'); // verificar conexión
        log('  ✅ Conexión a Pasaporte2 establecida (solo lectura)');

        // ── Conectar a BD destino ──
        log(`🔗 Conectando a destino (${DEST_CONFIG.host}/${DEST_CONFIG.database})...`);
        dest = await mysql.createPool(DEST_CONFIG);
        await dest.query('SELECT 1');
        log('  ✅ Conexión a BD destino establecida');
        console.log('');

        // ── Verificar que las tablas destino existen ──
        const tablasRequeridas = ['carreras', 'aulas', 'materias', 'eventos'];
        for (const tabla of tablasRequeridas) {
            const [check] = await dest.query(
                `SELECT COUNT(*) as cnt FROM information_schema.tables 
                 WHERE table_schema = ? AND table_name = ?`,
                [DEST_CONFIG.database, tabla]
            );
            if (check[0].cnt === 0) {
                console.error(`❌ ERROR: La tabla "${tabla}" no existe en ${DEST_CONFIG.database}.`);
                console.error('   Ejecuta primero: mysql -u root < backend/schema_catalogos.sql');
                process.exit(1);
            }
        }
        log('✅ Tablas destino verificadas');
        console.log('');

        // ── Importar en orden de dependencias ──
        const results = {};

        results.carreras = await importarCarreras(legacy, dest);
        console.log('');

        results.aulas = await importarAulas(legacy, dest);
        console.log('');

        results.materias = await importarMaterias(legacy, dest);
        console.log('');

        results.eventos = await importarEventos(legacy, dest);
        console.log('');

        // ── Resumen final ──
        console.log('═══════════════════════════════════════════════════════════');
        console.log('  RESUMEN DE IMPORTACIÓN');
        console.log('═══════════════════════════════════════════════════════════');
        console.log('');

        let totalImported = 0;
        let totalSkipped = 0;

        for (const [tabla, r] of Object.entries(results)) {
            const status = DRY_RUN ? '(dry-run)' : '';
            console.log(`  ${tabla.padEnd(12)} → ${r.imported} importados, ${r.skipped} omitidos ${status}`);
            totalImported += r.imported;
            totalSkipped += r.skipped;
        }

        console.log('');
        console.log(`  TOTAL: ${totalImported} registros ${DRY_RUN ? 'por importar' : 'importados'}, ${totalSkipped} omitidos`);

        if (DRY_RUN) {
            console.log('');
            console.log('  💡 Para ejecutar la importación real, quita el flag --dry-run');
        }

        console.log('');
        console.log('═══════════════════════════════════════════════════════════');

    } catch (err) {
        console.error('');
        console.error(`❌ ERROR FATAL: ${err.message}`);

        if (err.code === 'ECONNREFUSED') {
            console.error('   → Verifica que MySQL esté corriendo y los datos de conexión sean correctos.');
        } else if (err.code === 'ER_BAD_DB_ERROR') {
            console.error('   → La base de datos no existe. Verifica LEGACY_DB_NAME o DB_NAME.');
        } else if (err.code === 'ER_ACCESS_DENIED_ERROR') {
            console.error('   → Credenciales incorrectas. Verifica LEGACY_DB_USER/LEGACY_DB_PASSWORD.');
        } else if (err.code === 'ER_NO_SUCH_TABLE') {
            console.error('   → Tabla no encontrada. Verifica la estructura de la BD Pasaporte2.');
        }

        console.error('');
        process.exit(1);
    } finally {
        if (legacy) await legacy.end();
        if (dest) await dest.end();
        log('🔌 Conexiones cerradas');
    }
}

// ─── Ejecutar ───────────────────────────────────────────────────────────────
main();
