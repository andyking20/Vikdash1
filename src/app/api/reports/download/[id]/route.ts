import { NextRequest } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import zlib from 'zlib';
import { promisify } from 'util';

// Match exactly the compressor used in upload (gzip → gunzip)
const gunzip = promisify(zlib.gunzip);

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
        const baseDir = isProd ? require('os').tmpdir() : process.cwd();
        const reportsDir = path.join(baseDir, isProd ? 'reports' : 'data/reports');

        // ── 1. Load metadata ──────────────────────────────────────────
        let metadata: {
            id: string;
            originalName: string;
            mimeType: string;
            originalSize: number;
            compressedSize: number;
            uploader: string;
            uploadedAt: string;
        };

        try {
            const raw = await fs.readFile(path.join(reportsDir, `${id}.meta.json`), 'utf-8');
            metadata = JSON.parse(raw);
        } catch {
            return new Response(JSON.stringify({ error: 'Report not found' }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        // ── 2. Load compressed file (.gz) ─────────────────────────────
        let compressedBuffer: Buffer;
        try {
            compressedBuffer = await fs.readFile(path.join(reportsDir, `${id}.gz`));
        } catch {
            // Fallback: check old .zlib extension (for previously uploaded reports)
            try {
                compressedBuffer = await fs.readFile(path.join(reportsDir, `${id}.zlib`));
            } catch {
                return new Response(JSON.stringify({ error: 'Report file missing' }), {
                    status: 404,
                    headers: { 'Content-Type': 'application/json' },
                });
            }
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
