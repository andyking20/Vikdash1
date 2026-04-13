// ============================================================
// VikDash Scheduling — Channels API
// Manage connected social media channels
// © VikDash. All rights reserved.
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { getChannels, addChannel, updateChannel, deleteChannel, getChannelById } from '@/lib/scheduling-db';
import type { PlatformId } from '@/types/scheduling';

async function getUserEmail(req: NextRequest): Promise<string | null> {
  const sessionToken =
    req.cookies.get('next-auth.session-token')?.value ||
    req.cookies.get('__Secure-next-auth.session-token')?.value ||
    req.cookies.get('authjs.session-token')?.value ||
    req.cookies.get('__Secure-authjs.session-token')?.value;
  if (!sessionToken) return null;
  return 'user@vikdash.com';
}

export async function GET(req: NextRequest) {
  const email = await getUserEmail(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const channels = getChannels(email);
  return NextResponse.json({ channels });
}

export async function POST(req: NextRequest) {
  const email = await getUserEmail(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { platformId, accountName, accountHandle, avatarUrl, accessToken, refreshToken } = body;

    if (!platformId || !accountName) {
      return NextResponse.json({ error: 'Platform and account name are required' }, { status: 400 });
    }

    const channel = addChannel({
      userId: email,
      platformId: platformId as PlatformId,
      accountName,
      accountHandle: accountHandle || `@${accountName.toLowerCase().replace(/\s+/g, '')}`,
      avatarUrl: avatarUrl || undefined,
      accessToken: accessToken || undefined,
      refreshToken: refreshToken || undefined,
      isActive: true,
      metadata: body.metadata || {},
    });

    return NextResponse.json({ channel }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed to add channel' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const email = await getUserEmail(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, ...updates } = body;
    if (!id) return NextResponse.json({ error: 'Channel ID required' }, { status: 400 });

    const existing = getChannelById(id);
    if (!existing || existing.userId !== email) {
      return NextResponse.json({ error: 'Channel not found' }, { status: 404 });
    }

    const updated = updateChannel(id, updates);
    return NextResponse.json({ channel: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const email = await getUserEmail(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Channel ID required' }, { status: 400 });

  const existing = getChannelById(id);
  if (!existing || existing.userId !== email) {
    return NextResponse.json({ error: 'Channel not found' }, { status: 404 });
  }

  const deleted = deleteChannel(id);
  return NextResponse.json({ success: deleted });
}
