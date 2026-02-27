import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

// ═══════════════════════════════════════════════════════════════
// MARKO AI — Chat History Storage
// Saves conversation logs for future model training
// Each user gets their own history file (JSON lines format)
// ═══════════════════════════════════════════════════════════════

const HISTORY_DIR = path.join(process.cwd(), '.marko-history');

function ensureDir() {
    if (!fs.existsSync(HISTORY_DIR)) {
        fs.mkdirSync(HISTORY_DIR, { recursive: true });
    }
}

// POST — Save a conversation
export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { userId, messages, sessionId } = body;

        if (!userId || !messages || !Array.isArray(messages)) {
            return NextResponse.json({ error: 'userId and messages are required' }, { status: 400 });
        }

        ensureDir();

        const entry = {
            sessionId: sessionId || `session_${Date.now()}`,
            userId,
            timestamp: new Date().toISOString(),
            messageCount: messages.length,
            messages: messages.map((m: any) => ({
                role: m.role,
                content: m.content?.slice(0, 2000), // Limit content size
                timestamp: m.timestamp || new Date().toISOString(),
            })),
        };

        // Append to user-specific history file (JSONL format)
        const filePath = path.join(HISTORY_DIR, `${userId.replace(/[^a-z0-9]/gi, '_')}.jsonl`);
        fs.appendFileSync(filePath, JSON.stringify(entry) + '\n', 'utf-8');

        return NextResponse.json({
            success: true,
            sessionId: entry.sessionId,
            saved: messages.length,
        });

    } catch (err: any) {
        console.error('[Marko History Save Error]', err);
        return NextResponse.json({ error: 'Failed to save history' }, { status: 500 });
    }
}

// GET — Retrieve conversation history for a user
export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const userId = searchParams.get('userId');

        if (!userId) {
            return NextResponse.json({ error: 'userId is required' }, { status: 400 });
        }

        ensureDir();

        const filePath = path.join(HISTORY_DIR, `${userId.replace(/[^a-z0-9]/gi, '_')}.jsonl`);

        if (!fs.existsSync(filePath)) {
            return NextResponse.json({ sessions: [], total: 0 });
        }

        const raw = fs.readFileSync(filePath, 'utf-8');
        const sessions = raw
            .split('\n')
            .filter(line => line.trim())
            .map(line => {
                try { return JSON.parse(line); } catch { return null; }
            })
            .filter(Boolean)
            .slice(-20); // Last 20 sessions

        return NextResponse.json({
            sessions,
            total: sessions.length,
        });

    } catch (err: any) {
        console.error('[Marko History Read Error]', err);
        return NextResponse.json({ error: 'Failed to read history' }, { status: 500 });
    }
}
