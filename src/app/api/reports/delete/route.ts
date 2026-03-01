import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        const { id } = body;

        if (!id) {
            return NextResponse.json({ error: 'No report ID provided' }, { status: 400 });
        }

        const isProd = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
        const rootDir = isProd ? require('os').tmpdir() : process.cwd();
        const reportsDir = path.join(rootDir, isProd ? 'reports' : 'data/reports');

        await fs.unlink(path.join(reportsDir, `${id}.gz`)).catch(() => null);
        await fs.unlink(path.join(reportsDir, `${id}.zlib`)).catch(() => null);
        await fs.unlink(path.join(reportsDir, `${id}.meta.json`)).catch(() => null);

        return NextResponse.json({ success: true });
    } catch (e: any) {
        console.error('[DELETE ERROR]', e);
        return NextResponse.json({ error: e.message || 'Internal Server Error' }, { status: 500 });
    }
}
