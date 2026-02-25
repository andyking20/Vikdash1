import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import zlib from 'zlib';
import { promisify } from 'util';

// Use GZIP — the safest lossless compression for any file type (images, PDFs, CSV, PPT, etc.)
const gzip = promisify(zlib.gzip);

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const file = formData.get('file') as File | null;
        const uploader = (formData.get('uploader') as string) || 'system';

        if (!file) {
            return NextResponse.json({ error: 'No file provided' }, { status: 400 });
        }

        // Read raw bytes exactly as the user uploaded
        const rawBuffer = Buffer.from(await file.arrayBuffer());

        // Compress using GZIP — guaranteed lossless for all binary types
        const compressedBuffer = await gzip(rawBuffer);

        // Generate unique report ID and snapshot metadata
        const id = `report_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;

        // Resolve mime type — fall back gracefully for unknown types
        let mimeType = file.type;
        if (!mimeType || mimeType === 'application/octet-stream') {
            const ext = (file.name.split('.').pop() || '').toLowerCase();
            const MIME_MAP: Record<string, string> = {
                pdf: 'application/pdf',
                csv: 'text/csv',
                xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                xls: 'application/vnd.ms-excel',
                pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                ppt: 'application/vnd.ms-powerpoint',
                png: 'image/png',
                jpg: 'image/jpeg',
                jpeg: 'image/jpeg',
                gif: 'image/gif',
                webp: 'image/webp',
                svg: 'image/svg+xml',
                txt: 'text/plain',
                json: 'application/json',
            };
            mimeType = MIME_MAP[ext] || 'application/octet-stream';
        }

        const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
        const baseDir = isProd ? require('os').tmpdir() : process.cwd();
        const reportsDir = path.join(baseDir, isProd ? 'reports' : 'data/reports');

        await fs.mkdir(reportsDir, { recursive: true });

        // Store compressed file as .gz
        await fs.writeFile(path.join(reportsDir, `${id}.gz`), compressedBuffer);

        // Store full metadata needed to recreate the original download
        const metadata = {
            id,
            originalName: file.name,
            mimeType,
            originalSize: rawBuffer.length,
            compressedSize: compressedBuffer.length,
            compressionRatio: ((1 - compressedBuffer.length / rawBuffer.length) * 100).toFixed(1),
            uploader,
            uploadedAt: new Date().toISOString(),
        };
        await fs.writeFile(
            path.join(reportsDir, `${id}.meta.json`),
            JSON.stringify(metadata, null, 2)
        );

        console.log(`[UPLOAD] ${file.name} | ${rawBuffer.length} bytes → ${compressedBuffer.length} bytes (${metadata.compressionRatio}% saved)`);

        return NextResponse.json({ success: true, id, metadata });
    } catch (e: any) {
        console.error('[UPLOAD ERROR]', e);
        return NextResponse.json({ error: e.message || 'Internal Server Error' }, { status: 500 });
    }
}
