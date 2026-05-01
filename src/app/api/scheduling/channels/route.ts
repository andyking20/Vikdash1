// ============================================================
// VikDash Scheduling — Channels API
// Manage connected social media channels
// © VikDash. All rights reserved.
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { getChannels, addChannel, updateChannel, deleteChannel, getChannelById } from '@/lib/scheduling-db';
import type { PlatformId } from '@/types/scheduling';
import { getUserEmailFromRequest } from '@/lib/session-utils';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import { getUserPlan, canUseScheduler } from '@/lib/planUtils';

export async function GET(req: NextRequest) {
  const email = await getUserEmailFromRequest(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const channels = await getChannels(email);
  return NextResponse.json({ channels });
}

export async function POST(req: NextRequest) {
  const email = await getUserEmailFromRequest(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const session = await auth();
    const userPlan = getUserPlan(email, (session?.user as any)?.plan, (session?.user as any)?.planEndsAt);
    if (!canUseScheduler(userPlan)) {
      return NextResponse.json({ error: 'Subscription required' }, { status: 403 });
    }

    const body = await req.json();
    const { platformId, accountName, accountHandle, avatarUrl, accessToken, refreshToken } = body;

    if (!platformId || !accountName) {
      return NextResponse.json({ error: 'Platform and account name are required' }, { status: 400 });
    }

    const channel = await addChannel({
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
  const email = await getUserEmailFromRequest(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: 'Channel ID is required' }, { status: 400 });
    }

    const existingChannel = await getChannelById(id);
    if (!existingChannel || existingChannel.userId !== email) {
      return NextResponse.json({ error: 'Channel not found' }, { status: 404 });
    }

    const updated = await updateChannel(id, updates);
    return NextResponse.json({ channel: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed to update channel' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const email = await getUserEmailFromRequest(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json({ error: 'Channel ID is required' }, { status: 400 });
  }

  const existingChannel = await getChannelById(id);
  if (!existingChannel || existingChannel.userId !== email) {
    return NextResponse.json({ error: 'Channel not found' }, { status: 404 });
  }

  const deleted = await deleteChannel(id);
  return NextResponse.json({ success: deleted });
}
