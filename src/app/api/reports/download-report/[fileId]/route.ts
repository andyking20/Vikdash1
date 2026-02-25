import { NextRequest } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

// ═══════════════════════════════════════════════════════════════
// REPORT DOWNLOAD — Serves the generated file then deletes it
// This ensures:
// 1. File has correct Content-Disposition with real filename + extension
// 2. Browser downloads with proper name (no random UUID)
// 3. File is cleaned from server after download
// ═══════════════════════════════════════════════════════════════

export async function GET(req: NextRequest, { params }: { params: Promise<{ fileId: string }> }) {
    try {
        const { fileId } = await params;
        const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
        const baseDir = isProd ? require('os').tmpdir() : process.cwd();
        const reportsDir = path.join(baseDir, isProd ? 'generated-reports' : 'data/generated-reports');

        // ── 1. Load metadata ──
        const metaPath = path.join(reportsDir, `${fileId}.meta.json`);
        let meta: any;
        try {
            const raw = await fs.readFile(metaPath, 'utf-8');
            meta = JSON.parse(raw);
        } catch {
            return new Response(JSON.stringify({ error: 'Report not found or expired' }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        // ── 2. Read the actual file ──
        const filePath = path.join(reportsDir, `${fileId}${meta.ext}`);
        let fileBuffer: Buffer;
        try {
            fileBuffer = await fs.readFile(filePath);
        } catch {
            return new Response(JSON.stringify({ error: 'Report file not found' }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        console.log(`[DOWNLOAD-REPORT] Serving ${meta.filename} (${fileBuffer.length} bytes) → user: ${meta.userId}`);

        // ── 3. Serve with proper headers ──
        const asciiName = meta.filename.replace(/[^\x20-\x7E]/g, '_');
        const encodedName = encodeURIComponent(meta.filename);

        const headers = new Headers({
            'Content-Type': meta.mimeType,
            'Content-Disposition': `attachment; filename="${asciiName}"; filename*=UTF-8''${encodedName}`,
            'Content-Length': fileBuffer.length.toString(),
            'Cache-Control': 'no-store, no-cache, must-revalidate',
            'X-Original-Filename': meta.filename,
            'Access-Control-Expose-Headers': 'Content-Disposition, X-Original-Filename'
        });

        // ── 4. Schedule cleanup — delete file after serving ──
        // Use setImmediate/setTimeout to delete AFTER response is sent
        setTimeout(async () => {
            try {
                await fs.unlink(filePath);
                await fs.unlink(metaPath);
                console.log(`[CLEANUP] Deleted temp report: ${meta.filename}`);
            } catch (e) {
                console.error('[CLEANUP ERROR]', e);
            }
        }, 5000); // 5 second delay to ensure download completes

        // Return as native Response for binary fidelity
        return new Response(fileBuffer.buffer.slice(
            fileBuffer.byteOffset,
            fileBuffer.byteOffset + fileBuffer.byteLength
        ) as ArrayBuffer, { headers });

    } catch (e: any) {
        console.error('[DOWNLOAD-REPORT ERROR]', e);
        return new Response(JSON.stringify({ error: e.message || 'Download failed' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}
