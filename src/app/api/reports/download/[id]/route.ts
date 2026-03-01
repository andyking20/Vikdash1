import { NextRequest } from 'next/server';
import zlib from 'zlib';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import { supabase } from '@/lib/supabase';

// Match exactly the compressor used in upload (gzip → gunzip)
const gunzip = promisify(zlib.gunzip);

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        let metadata: any;
        let compressedBuffer: Buffer | null = null;

        // 1. Fetch from Supabase (NEW Permanent Method)
        const { data: dbFile, error: dbError } = await supabase.from('vikdash_files').select('*').eq('id', id).single();

        if (dbFile && dbFile.data) {
            metadata = dbFile.metadata || { originalName: dbFile.name, mimeType: dbFile.mime_type, uploader: 'system' };
            compressedBuffer = Buffer.from(dbFile.data, 'base64');
        } else {
            // 2. Fallback to Local Filesystem (Old Ephemeral Method)
            const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
            const baseDir = isProd ? require('os').tmpdir() : process.cwd();
            const reportsDir = path.join(baseDir, isProd ? 'reports' : 'data/reports');

            try {
                const raw = await fs.readFile(path.join(reportsDir, `${id}.meta.json`), 'utf-8');
                metadata = JSON.parse(raw);

                try {
                    compressedBuffer = await fs.readFile(path.join(reportsDir, `${id}.gz`));
                } catch {
                    try {
                        compressedBuffer = await fs.readFile(path.join(reportsDir, `${id}.zlib`));
                    } catch {
                        // Missing completely
                    }
                }
            } catch {
                // Metadata JSON missing
            }
        }

        if (!compressedBuffer || !metadata) {
            return new Response(JSON.stringify({ error: 'Report not found or has been deleted from temporary storage' }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        // ── 3. Decompress to original bytes ───────────────────────────
        // Try gunzip first, fallback to inflate (for old .zlib files)
        let decompressedBuffer: Buffer;
        try {
            decompressedBuffer = await gunzip(compressedBuffer);
        } catch {
            // Older reports used zlib.deflate → use zlib.inflate
            const inflate = promisify(zlib.inflate);
            decompressedBuffer = await inflate(compressedBuffer);
        }

        console.log(
            `[DOWNLOAD] ${metadata.originalName} | ${decompressedBuffer.length} bytes decompressed | user: ${metadata.uploader}`
        );

        // ── 3.5. Delete file exactly as requested after reading it ────
        try {
            await supabase.from('vikdash_files').delete().eq('id', id);
        } catch (e) { console.error('Failed to rm db record'); }
        try {
            const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
            const reportsDir = path.join(isProd ? require('os').tmpdir() : process.cwd(), isProd ? 'reports' : 'data/reports');
            await fs.unlink(path.join(reportsDir, `${id}.gz`)).catch(() => null);
            await fs.unlink(path.join(reportsDir, `${id}.zlib`)).catch(() => null);
            await fs.unlink(path.join(reportsDir, `${id}.meta.json`)).catch(() => null);
        } catch (e) { }

        // ── 4. Serve the exact original file ──────────────────────────
        // Use RFC 5987 encoding for Unicode filenames (handles spaces, Hindi characters, etc.)
        const encodedName = encodeURIComponent(metadata.originalName).replace(/%20/g, '%20');
        const asciiName = metadata.originalName.replace(/[^\x20-\x7E]/g, '_');

        const headers = new Headers({
            // Exact MIME type so browser knows how to handle it
            'Content-Type': metadata.mimeType || 'application/octet-stream',
            // RFC 5987 + ASCII fallback for maximum browser compatibility
            'Content-Disposition': `attachment; filename="${asciiName}"; filename*=UTF-8''${encodedName}`,
            // Exact content length — no surprises
            'Content-Length': decompressedBuffer.length.toString(),
            // Prevent caching of private reports
            'Cache-Control': 'no-store, no-cache, must-revalidate',
            // Allow browser to read headers (CORS for same-origin is fine)
            'X-Original-Filename': metadata.originalName,
            'Access-Control-Expose-Headers': 'Content-Disposition, X-Original-Filename'
        });

        // Return raw ArrayBuffer — the native API Response handles binary data correctly
        // (NextResponse can sometimes re-encode binary, so we use native Response here)
        return new Response(decompressedBuffer.buffer.slice(
            decompressedBuffer.byteOffset,
            decompressedBuffer.byteOffset + decompressedBuffer.byteLength
        ) as ArrayBuffer, { headers });

    } catch (e: any) {
        console.error('[DOWNLOAD ERROR]', e);
        return new Response(JSON.stringify({ error: e.message || 'Download failed' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}
