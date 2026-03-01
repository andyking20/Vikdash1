import { NextRequest, NextResponse } from 'next/server';
import zlib from 'zlib';
import { promisify } from 'util';
import { supabase } from '@/lib/supabase';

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

        const maxSize = 10 * 1024 * 1024; // 10MB limit
        if (rawBuffer.length > maxSize) {
            return NextResponse.json({ error: 'File exceeds 10MB limit for workplace uploads' }, { status: 400 });
        }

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

        const base64Data = compressedBuffer.toString('base64');

        // Store compressed file natively in Supabase to survive Vercel ephemeral limits
        // If table doesn't exist yet, it might error, but the user is instructed to run SQL
        const { error } = await supabase.from('vikdash_files').insert({
            id,
            name: file.name,
            mime_type: mimeType,
            data: base64Data,
            size: compressedBuffer.length,
            created_at: new Date().toISOString(),
            metadata: metadata
        });

        if (error) {
            console.error('[SUPABASE UPLOAD ER]', error);
            return NextResponse.json({ error: 'Failed to deploy file to permanent storage' }, { status: 500 });
        }

        console.log(`[UPLOAD] ${file.name} | ${rawBuffer.length} bytes → ${compressedBuffer.length} bytes (${metadata.compressionRatio}% saved)`);

        return NextResponse.json({ success: true, id, metadata });
    } catch (e: any) {
        console.error('[UPLOAD ERROR]', e);
        return NextResponse.json({ error: e.message || 'Internal Server Error' }, { status: 500 });
    }
}
