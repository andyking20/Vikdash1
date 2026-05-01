// ============================================================
// VikDash Scheduling — Server-Side Media Upload API
// Uses Supabase service role key to bypass storage RLS policies
// Supports large video files (up to 200MB) for TikTok, IG Reels, etc.
// © VikDash. All rights reserved.
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getUserEmailFromRequest } from '@/lib/session-utils';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import { getUserPlan, canUseScheduler } from '@/lib/planUtils';

const SUPA_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPA_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

// Use the service role key — this bypasses all RLS and storage policies
const supabaseAdmin = SUPA_URL && SUPA_SERVICE_KEY
  ? createClient(SUPA_URL, SUPA_SERVICE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

const BUCKET_NAME = 'vikdash-media';
const MAX_FILE_SIZE = 200 * 1024 * 1024; // 200MB

export const config = {
  api: {
    bodyParser: false, // We handle the raw body ourselves
  },
};

// Ensure the storage bucket exists with correct settings
async function ensureBucket() {
  if (!supabaseAdmin) return false;
  
  try {
    const { data: buckets } = await supabaseAdmin.storage.listBuckets();
    const exists = buckets?.some(b => b.name === BUCKET_NAME);
    
    if (!exists) {
      const { error } = await supabaseAdmin.storage.createBucket(BUCKET_NAME, {
        public: true,
        fileSizeLimit: MAX_FILE_SIZE,
        allowedMimeTypes: [
          'image/jpeg', 'image/png', 'image/gif', 'image/webp',
          'video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm', 'video/mpeg',
        ],
      });
      if (error) {
        console.error('[Upload] Failed to create bucket:', error);
        return false;
      }
      console.log('[Upload] ✅ Created storage bucket:', BUCKET_NAME);
    } else {
      // Update existing bucket to ensure correct settings
      const { error } = await supabaseAdmin.storage.updateBucket(BUCKET_NAME, {
        public: true,
        fileSizeLimit: MAX_FILE_SIZE,
        allowedMimeTypes: [
          'image/jpeg', 'image/png', 'image/gif', 'image/webp',
          'video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm', 'video/mpeg',
        ],
      });
      if (error) {
        console.warn('[Upload] Could not update bucket settings:', error.message);
      }
    }
    return true;
  } catch (e) {
    console.error('[Upload] Bucket check error:', e);
    return false;
  }
}

export async function POST(req: NextRequest) {
  const email = await getUserEmailFromRequest(req);
  if (!email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: 'Storage not configured. Please set SUPABASE_SERVICE_ROLE_KEY.' },
      { status: 500 }
    );
  }

  try {
    const session = await auth();
    const userPlan = getUserPlan(email, (session?.user as any)?.plan, (session?.user as any)?.planEndsAt);
    if (!canUseScheduler(userPlan)) {
      return NextResponse.json({ error: 'Subscription required' }, { status: 403 });
    }

    // Ensure bucket exists with correct settings
    await ensureBucket();

    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File too large. Maximum size is ${MAX_FILE_SIZE / (1024 * 1024)}MB.` },
        { status: 400 }
      );
    }

    // Validate MIME type
    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm', 'video/mpeg',
    ];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: `Unsupported file type: ${file.type}. Allowed: images (jpg, png, gif, webp) and videos (mp4, mov, avi, webm).` },
        { status: 400 }
      );
    }

    const fileExt = file.name.split('.').pop() || 'mp4';
    const sanitizedEmail = email.replace(/[^a-zA-Z0-9]/g, '_');
    const fileName = `${sanitizedEmail}/${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
    const filePath = `uploads/${fileName}`;

    console.log(`[Upload] Uploading ${file.name} (${(file.size / 1024 / 1024).toFixed(1)}MB, ${file.type}) to ${filePath}`);

    // Read the file into a buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Upload with service role key (bypasses RLS)
    const { data, error } = await supabaseAdmin.storage
      .from(BUCKET_NAME)
      .upload(filePath, buffer, {
        contentType: file.type,
        upsert: true,
        cacheControl: '3600',
      });

    if (error) {
      console.error('[Upload] Storage upload error:', error);
      return NextResponse.json(
        { error: `Upload failed: ${error.message}` },
        { status: 500 }
      );
    }

    // Get the public URL
    const { data: urlData } = supabaseAdmin.storage
      .from(BUCKET_NAME)
      .getPublicUrl(filePath);

    const publicUrl = urlData.publicUrl;
    console.log(`[Upload] ✅ Upload successful: ${publicUrl}`);

    return NextResponse.json({
      success: true,
      url: publicUrl,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      mediaType: file.type.startsWith('video/') ? 'video' : (file.type === 'image/gif' ? 'gif' : 'image'),
      storagePath: filePath,
    });
  } catch (e: any) {
    console.error('[Upload] Unexpected error:', e);
    return NextResponse.json(
      { error: `Upload failed: ${e.message || 'Unknown error'}` },
      { status: 500 }
    );
  }
}
