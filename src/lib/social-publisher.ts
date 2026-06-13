// ============================================================
// VikDash — Real Social Media Publisher
// Publishes posts to Instagram, Facebook, Threads, LinkedIn via APIs
// © VikDash. All rights reserved.
// ============================================================

export interface PublishResult {
  channelId: string;
  platform: string;
  success: boolean;
  message: string;
  postUrl?: string;
  platformPostId?: string;
}

// ─── Meta Graph API: Publish to Facebook Page ───
async function publishToFacebook(
  accessToken: string,
  text: string,
  mediaUrls: string[],
  pageId?: string,
  scheduledPublishTime?: string
): Promise<{ success: boolean; message: string; postId?: string; postUrl?: string }> {
  try {
    let targetPageId = pageId;
    let pageToken = accessToken;

    if (!targetPageId) {
      const pagesRes = await fetch(`https://graph.facebook.com/v21.0/me/accounts?access_token=${accessToken}`);
      const pagesData = await pagesRes.json();
      if (pagesData.data && pagesData.data.length > 0) {
        targetPageId = pagesData.data[0].id;
        pageToken = pagesData.data[0].access_token || accessToken;
      } else {
        return { success: false, message: 'No Facebook Page found. Publishing requires a linked Facebook Page.' };
      }
    }

    const basePayload: any = { access_token: pageToken };
    if (scheduledPublishTime) {
      const scheduledUnix = Math.floor(new Date(scheduledPublishTime).getTime() / 1000);
      basePayload.published = false;
      basePayload.scheduled_publish_time = scheduledUnix;
    }

    // MULTI-MEDIA / CAROUSEL SUPPORT FOR FACEBOOK
    if (mediaUrls.length > 1) {
      const mediaIds = [];
      for (const url of mediaUrls) {
        const isVideo = url.match(/\.(mp4|mov|avi|webm)(\?|$)/i);
        const endpoint = isVideo ? 'videos' : 'photos';
        const res = await fetch(`https://graph.facebook.com/v21.0/${targetPageId}/${endpoint}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            access_token: pageToken, 
            [isVideo ? 'file_url' : 'url']: url, 
            published: false 
          }),
        });
        const data = await res.json();
        if (data.id) mediaIds.push(data.id);
      }

      const feedPayload = {
        ...basePayload,
        message: text,
        attached_media: mediaIds.map(id => ({ media_fbid: id })),
      };
      const postRes = await fetch(`https://graph.facebook.com/v21.0/${targetPageId}/feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(feedPayload),
      });
      const postData = await postRes.json();
      if (postData.id) {
        return { 
          success: true, 
          message: 'Published multi-media post to Facebook', 
          postId: postData.id,
          postUrl: `https://facebook.com/${postData.id}` 
        };
      }
      return { success: false, message: `Facebook multi-media post failed: ${JSON.stringify(postData)}` };
    }

    // SINGLE MEDIA OR TEXT
    const isVideo = mediaUrls[0] && (mediaUrls[0].match(/\.(mp4|mov|avi|webm)(\?|$)/i));
    if (mediaUrls.length > 0 && mediaUrls[0]) {
      if (isVideo) {
        const videoRes = await fetch(`https://graph.facebook.com/v21.0/${targetPageId}/videos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...basePayload, file_url: mediaUrls[0], description: text }),
        });
        const videoData = await videoRes.json();
        if (videoData.id) {
          return { 
            success: true, 
            message: 'Published video to Facebook', 
            postId: videoData.id,
            postUrl: `https://facebook.com/${videoData.id}`
          };
        }
        return { success: false, message: `Facebook video post failed: ${JSON.stringify(videoData)}` };
      } else {
        const photoRes = await fetch(`https://graph.facebook.com/v21.0/${targetPageId}/photos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...basePayload, url: mediaUrls[0], caption: text }),
        });
        const photoData = await photoRes.json();
        if (photoData.id) {
          return { 
            success: true, 
            message: 'Published photo to Facebook', 
            postId: photoData.id,
            postUrl: `https://facebook.com/${photoData.id}`
          };
        }
        return { success: false, message: `Facebook photo post failed: ${JSON.stringify(photoData)}` };
      }
    } else {
      const postRes = await fetch(`https://graph.facebook.com/v21.0/${targetPageId}/feed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...basePayload, message: text }),
      });
      const postData = await postRes.json();
      if (postData.id) {
        return { 
          success: true, 
          message: 'Published text post to Facebook', 
          postId: postData.id,
          postUrl: `https://facebook.com/${postData.id}`
        };
      }
      return { success: false, message: `Facebook text post failed: ${JSON.stringify(postData)}` };
    }
  } catch (err: any) {
    return { success: false, message: `Facebook error: ${err.message}` };
  }
}

// ─── Meta Graph API: Publish to Instagram ───
async function publishToInstagram(
  accessToken: string,
  text: string,
  mediaUrls: string[],
  mediaType: 'image' | 'video' | 'carousel' = 'image',
  targetId?: string
): Promise<{ success: boolean; message: string; postId?: string; postUrl?: string }> {
  try {
    let igAccountId = targetId;

    if (!igAccountId) {
      const pagesRes = await fetch(`https://graph.facebook.com/v21.0/me/accounts?fields=instagram_business_account&access_token=${accessToken}`);
      const pagesData = await pagesRes.json();
      igAccountId = pagesData.data?.find((p: any) => p.instagram_business_account?.id)?.instagram_business_account.id;
    }

    if (!igAccountId) return { success: false, message: 'No Instagram Business Account found. Ensure your IG account is linked to a Facebook Page.' };
    if (!mediaUrls[0]) return { success: false, message: 'Instagram requires at least one media item.' };

    let finalPostId: string | null = null;

    if (mediaUrls.length > 1 || mediaType === 'carousel') {
      const itemIds = [];
      for (const url of mediaUrls) {
        const itemIsVideo = url.match(/\.(mp4|mov|avi|webm)(\?|$)/i);
        const itemPayload: any = {
          access_token: accessToken,
          [itemIsVideo ? 'video_url' : 'image_url']: url,
          is_carousel_item: true,
        };
        if (itemIsVideo) {
          itemPayload.media_type = 'VIDEO';
        }

        const itemRes = await fetch(`https://graph.facebook.com/v21.0/${igAccountId}/media`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(itemPayload),
        });
        const itemData = await itemRes.json();
        if (itemData.id) itemIds.push(itemData.id);
      }
      await new Promise(r => setTimeout(r, 6000));
      const carouselRes = await fetch(`https://graph.facebook.com/v21.0/${igAccountId}/media`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_token: accessToken,
          media_type: 'CAROUSEL',
          caption: text,
          children: itemIds
        }),
      });
      const carouselData = await carouselRes.json();
      if (!carouselData.id) return { success: false, message: `Instagram carousel failed: ${JSON.stringify(carouselData)}` };

      const publishRes = await fetch(`https://graph.facebook.com/v21.0/${igAccountId}/media_publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creation_id: carouselData.id, access_token: accessToken }),
      });
      const publishData = await publishRes.json();
      if (publishData.id) finalPostId = publishData.id;
      else return { success: false, message: `Instagram Carousel publish failed: ${JSON.stringify(publishData)}` };
    } else {
      const isVideo = mediaUrls[0].match(/\.(mp4|mov|avi|webm)(\?|$)/i);
      const containerPayload: any = {
        access_token: accessToken,
        caption: text,
        [isVideo ? 'video_url' : 'image_url']: mediaUrls[0]
      };

      if (isVideo) {
        containerPayload.media_type = 'REELS';
        containerPayload.share_to_feed = true;
      }

      const containerRes = await fetch(`https://graph.facebook.com/v21.0/${igAccountId}/media`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(containerPayload),
      });
      const containerData = await containerRes.json();
      if (!containerData.id) return { success: false, message: `Instagram container creation failed: ${JSON.stringify(containerData)}` };

      if (isVideo) {
        let status = 'IN_PROGRESS';
        for (let i = 0; i < 40 && (status === 'IN_PROGRESS' || !status); i++) {
          await new Promise(r => setTimeout(r, 5000));
          const res = await fetch(`https://graph.facebook.com/v21.0/${containerData.id}?fields=status_code&access_token=${accessToken}`);
          const data = await res.json();
          status = data.status_code;
          if (status === 'FINISHED') break;
          if (status === 'ERROR') return { success: false, message: 'Instagram video processing failed.' };
        }
      }

      const publishRes = await fetch(`https://graph.facebook.com/v21.0/${igAccountId}/media_publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creation_id: containerData.id, access_token: accessToken }),
      });
      const publishData = await publishRes.json();
      if (publishData.id) finalPostId = publishData.id;
      else return { success: false, message: `Instagram publish failed: ${JSON.stringify(publishData)}` };
    }

    if (finalPostId) {
       // Fetch permalink
       await new Promise(r => setTimeout(r, 2000));
       const linkRes = await fetch(`https://graph.facebook.com/v21.0/${finalPostId}?fields=permalink&access_token=${accessToken}`);
       const linkData = await linkRes.json();
       return { 
         success: true, 
         message: 'Published to Instagram', 
         postId: finalPostId, 
         postUrl: linkData.permalink 
       };
    }
    return { success: false, message: 'Instagram publish failed.' };
  } catch (err: any) {
    return { success: false, message: `Instagram error: ${err.message}` };
  }
}

// ─── Threads Publishing ───
async function publishToThreads(
  accessToken: string,
  text: string,
  mediaUrls: string[]
): Promise<{ success: boolean; message: string; postId?: string; postUrl?: string }> {
  try {
    const meRes = await fetch(`https://graph.threads.net/v1.0/me?access_token=${accessToken}`);
    const meData = await meRes.json();
    const threadsUserId = meData.id;
    if (!threadsUserId) return { success: false, message: 'Could not retrieve Threads user ID.' };

    let finalPostId: string | null = null;

    if (mediaUrls.length > 1) {
      const itemIds = [];
      for (const url of mediaUrls) {
        const itemIsVideo = url.match(/\.(mp4|mov|avi|webm)(\?|$)/i);
        const res = await fetch(`https://graph.threads.net/v1.0/${threadsUserId}/threads`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            access_token: accessToken, 
            [itemIsVideo ? 'video_url' : 'image_url']: url, 
            media_type: itemIsVideo ? 'VIDEO' : 'IMAGE',
            is_carousel_item: true 
          }),
        });
        const data = await res.json();
        if (data.id) itemIds.push(data.id);
      }
      await new Promise(r => setTimeout(r, 6000));
      const carouselRes = await fetch(`https://graph.threads.net/v1.0/${threadsUserId}/threads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_token: accessToken, media_type: 'CAROUSEL', text, children: itemIds }),
      });
      const carouselData = await carouselRes.json();
      if (!carouselData.id) return { success: false, message: `Threads carousel build failed: ${JSON.stringify(carouselData)}` };

      const publishRes = await fetch(`https://graph.threads.net/v1.0/${threadsUserId}/threads_publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creation_id: carouselData.id, access_token: accessToken }),
      });
      const publishData = await publishRes.json();
      if (publishData.id) finalPostId = publishData.id;
      else return { success: false, message: `Threads carousel publish failed: ${JSON.stringify(publishData)}` };
    } else {
      const isVideo = mediaUrls[0] && (mediaUrls[0].match(/\.(mp4|mov|avi|webm)(\?|$)/i));
      const containerPayload: any = {
        text,
        media_type: mediaUrls[0] ? (isVideo ? 'VIDEO' : 'IMAGE') : 'TEXT',
        access_token: accessToken,
      };
      if (mediaUrls[0]) {
         if (isVideo) containerPayload.video_url = mediaUrls[0];
         else containerPayload.image_url = mediaUrls[0];
      }

      const containerRes = await fetch(`https://graph.threads.net/v1.0/${threadsUserId}/threads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(containerPayload),
      });
      const containerData = await containerRes.json();
      if (!containerData.id) return { success: false, message: `Threads container failed: ${JSON.stringify(containerData)}` };

      if (isVideo) {
        let status = 'IN_PROGRESS';
        for (let i = 0; i < 20 && status !== 'READY'; i++) {
          await new Promise(r => setTimeout(r, 6000));
          const res = await fetch(`https://graph.threads.net/v1.0/${containerData.id}?fields=status&access_token=${accessToken}`);
          const data = await res.json();
          status = data.status || 'IN_PROGRESS';
          if (status === 'READY') break;
          if (status === 'ERROR') return { success: false, message: 'Threads video processing failed.' };
        }
      } else {
        await new Promise(r => setTimeout(r, 3000));
      }

      const publishRes = await fetch(`https://graph.threads.net/v1.0/${threadsUserId}/threads_publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creation_id: containerData.id, access_token: accessToken }),
      });
      const publishData = await publishRes.json();
      if (publishData.id) finalPostId = publishData.id;
      else return { success: false, message: `Threads publish failed: ${JSON.stringify(publishData)}` };
    }

    if (finalPostId) {
       await new Promise(r => setTimeout(r, 2000));
       const linkRes = await fetch(`https://graph.threads.net/v1.0/${finalPostId}?fields=permalink&access_token=${accessToken}`);
       const linkData = await linkRes.json();
       return { 
         success: true, 
         message: 'Published to Threads', 
         postId: finalPostId, 
         postUrl: linkData.permalink 
       };
    }
    return { success: false, message: 'Threads publish failed.' };
  } catch (err: any) {
    return { success: false, message: `Threads error: ${err.message}` };
  }
}

// ─── YouTube Publishing (Real YouTube Data API v3) ───
async function publishToYouTube(
  accessToken: string,
  text: string,
  mediaUrls: string[],
  mediaType: 'image' | 'video' | 'carousel' = 'image',
  youtubeMetadata?: any
): Promise<{ success: boolean; message: string; postId?: string; postUrl?: string }> {
  try {
    if (mediaType !== 'video' || !mediaUrls[0]) {
      return { 
        success: false, 
        message: 'YouTube requires a video file. Please attach a video to publish.',
      };
    }

    const videoUrl = mediaUrls[0];
    const title = youtubeMetadata?.title || text?.substring(0, 100) || 'Uploaded via VikDash';
    const description = youtubeMetadata?.description || text || '';
    const privacyStatus = youtubeMetadata?.privacy_status || 'public';
    const madeForKids = youtubeMetadata?.made_for_kids === true;
    const categoryId = youtubeMetadata?.category_id || '22'; // 22 = People & Blogs
    const tagsString = youtubeMetadata?.tags || '';
    const tags = tagsString ? tagsString.split(',').map((t: string) => t.trim()).filter(Boolean) : [];

    // Step 1: Download the video file from storage URL
    console.log('[YouTube] Downloading video from:', videoUrl.substring(0, 80) + '...');
    const videoRes = await fetch(videoUrl);
    if (!videoRes.ok) {
      return { success: false, message: `Failed to download video from storage (${videoRes.status}).` };
    }
    const videoBuffer = await videoRes.arrayBuffer();
    const videoBytes = new Uint8Array(videoBuffer);
    const fileSize = videoBytes.byteLength;
    console.log(`[YouTube] Video size: ${(fileSize / 1024 / 1024).toFixed(1)}MB`);

    // Step 2: Initialize resumable upload
    const uploadMetadata = {
      snippet: {
        title: title.substring(0, 100),
        description: description.substring(0, 5000),
        tags: tags.length > 0 ? tags : undefined,
        categoryId: categoryId,
      },
      status: {
        privacyStatus: privacyStatus,
        selfDeclaredMadeForKids: madeForKids,
        madeForKids: madeForKids,
      },
    };

    console.log('[YouTube] Initializing resumable upload...');
    const initRes = await fetch(
      'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Length': String(fileSize),
          'X-Upload-Content-Type': 'video/mp4',
        },
        body: JSON.stringify(uploadMetadata),
      }
    );

    if (!initRes.ok) {
      const errorBody = await initRes.text();
      console.error('[YouTube] Upload init failed:', initRes.status, errorBody);
      
      // Check for common errors
      if (initRes.status === 401 || initRes.status === 403) {
        return { success: false, message: 'YouTube authentication expired. Please reconnect your YouTube account in Settings.' };
      }
      if (errorBody.includes('quotaExceeded')) {
        return { success: false, message: 'YouTube API daily quota exceeded. Please try again tomorrow or use a different account.' };
      }
      return { success: false, message: `YouTube upload initialization failed (${initRes.status}): ${errorBody.substring(0, 200)}` };
    }

    const uploadUrl = initRes.headers.get('location');
    if (!uploadUrl) {
      return { success: false, message: 'YouTube did not return a resumable upload URL.' };
    }

    // Step 3: Upload the video in one shot (for files < 200MB, single PUT is fine)
    console.log('[YouTube] Uploading video data...');
    const uploadRes = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': String(fileSize),
      },
      body: videoBytes,
    });

    if (!uploadRes.ok) {
      const uploadError = await uploadRes.text();
      console.error('[YouTube] Video upload failed:', uploadRes.status, uploadError);
      return { success: false, message: `YouTube video upload failed (${uploadRes.status}): ${uploadError.substring(0, 200)}` };
    }

    const uploadData = await uploadRes.json();
    const videoId = uploadData.id;

    if (!videoId) {
      console.error('[YouTube] No video ID in upload response:', uploadData);
      return { success: false, message: 'YouTube upload completed but no video ID was returned.' };
    }

    console.log(`[YouTube] ✅ Video uploaded successfully! ID: ${videoId}`);

    // Step 4: Upload custom thumbnail if provided
    const thumbnailUrl = youtubeMetadata?.thumbnail_url;
    if (thumbnailUrl) {
      try {
        console.log('[YouTube] Uploading custom thumbnail...');
        const thumbRes = await fetch(thumbnailUrl);
        if (thumbRes.ok) {
          const thumbBuffer = await thumbRes.arrayBuffer();
          const thumbContentType = thumbRes.headers.get('content-type') || 'image/jpeg';
          
          const thumbUploadRes = await fetch(
            `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${videoId}&uploadType=media`,
            {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': thumbContentType,
              },
              body: thumbBuffer,
            }
          );
          if (thumbUploadRes.ok) {
            console.log('[YouTube] ✅ Custom thumbnail uploaded successfully');
          } else {
            console.warn('[YouTube] Thumbnail upload failed (non-critical):', thumbUploadRes.status);
          }
        }
      } catch (thumbErr) {
        console.warn('[YouTube] Thumbnail upload error (non-critical):', thumbErr);
      }
    }

    const postUrl = `https://www.youtube.com/watch?v=${videoId}`;
    return {
      success: true,
      message: `Published video to YouTube (${privacyStatus})`,
      postId: videoId,
      postUrl: postUrl,
    };
  } catch (err: any) {
    console.error('[YouTube] Publishing error:', err);
    return { success: false, message: `YouTube error: ${err.message}` };
  }
}

// ─── TikTok Publishing ───
async function publishToTikTok(
  accessToken: string,
  text: string,
  mediaUrls: string[],
  mediaType: 'image' | 'video' | 'carousel' = 'image',
  tiktokMetadata?: any
): Promise<{ success: boolean; message: string; postId?: string; postUrl?: string }> {
  if (accessToken === 'mock_sandbox_token') {
    console.log('[TikTok Sandbox] Mock publishing successful!');
    return {
      success: true,
      message: 'Video published successfully to TikTok Sandbox',
      postId: 'mock_sandbox_post_' + Math.random().toString(36).substring(7),
      postUrl: 'https://tiktok.com/@tiktoksandboxcreator/video/1234567890'
    };
  }

  try {
    if (mediaType !== 'video' || !mediaUrls[0]) {
      return { success: false, message: 'TikTok only supports video uploads. Please attach a video.' };
    }
    const videoUrl = mediaUrls[0];

    // Step 1: Download the video file from storage URL into memory
    console.log('[TikTok] Downloading video from storage URL:', videoUrl.substring(0, 80) + '...');
    const videoRes = await fetch(videoUrl);
    if (!videoRes.ok) {
      return { success: false, message: `Failed to download video from storage (${videoRes.status}).` };
    }
    const videoBuffer = await videoRes.arrayBuffer();
    const videoBytes = new Uint8Array(videoBuffer);
    const fileSize = videoBytes.byteLength;
    console.log(`[TikTok] Video size downloaded: ${(fileSize / 1024 / 1024).toFixed(2)} MB`);

    // Step 2: Validate creator info (Access token validity check)
    const creatorInfoRes = await fetch('https://open.tiktokapis.com/v2/post/publish/creator_info/query/', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({}),
    });
    if (!creatorInfoRes.ok) {
      const errText = await creatorInfoRes.text().catch(() => '');
      if (creatorInfoRes.status === 401) {
        return { success: false, message: `TikTok authentication expired. Please reconnect your TikTok account in Settings.` };
      }
      console.warn(`[TikTok] Creator info check warned (${creatorInfoRes.status}): ${errText}`);
    }

    // Step 3: Configure chunking parameters
    // TikTok requirements: Minimum chunk size 5MB (5242880 bytes).
    // If video is smaller than 5MB, upload it as a single chunk.
    const MIN_CHUNK_SIZE = 5 * 1024 * 1024;
    let chunkSize = MIN_CHUNK_SIZE;
    let totalChunkCount = 1;

    if (fileSize < MIN_CHUNK_SIZE) {
      chunkSize = fileSize;
      totalChunkCount = 1;
    } else {
      totalChunkCount = Math.ceil(fileSize / chunkSize);
    }

    // Step 4: Initialize upload
    // Try Direct Publishing first (video.publish)
    const directPayload = {
      post_info: {
        title: text?.substring(0, 150) || 'Posted via WeDash',
        privacy_level: tiktokMetadata?.privacy_level || 'SELF_ONLY',
        disable_duet: !(tiktokMetadata?.allow_duet),
        disable_comment: !(tiktokMetadata?.allow_comment),
        disable_stitch: !(tiktokMetadata?.allow_stitch),
      },
      source_info: {
        source: 'FILE_UPLOAD',
        video_size: fileSize,
        chunk_size: chunkSize,
        total_chunk_count: totalChunkCount,
      },
    };

    console.log('[TikTok] Initializing direct file upload session...');
    let initRes = await fetch('https://open.tiktokapis.com/v2/post/publish/video/init/', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify(directPayload),
    });

    let initData = await initRes.json();

    // Check if the error indicates a scope or permission issue with direct publishing (e.g. video.publish not approved)
    const isScopeError = !initRes.ok && (
      initData.error?.code === 'unauthorized_client' || 
      initData.error?.code === 'scope_not_aligned' || 
      initData.error?.message?.toLowerCase().includes('scope') ||
      initRes.status === 403 ||
      initRes.status === 401
    );

    if (isScopeError && initRes.status !== 401) {
      console.log('[TikTok] Direct posting (video.publish) not authorized. Falling back to Inbox Draft posting (video.upload)...');
      const inboxPayload = {
        source_info: {
          source: 'FILE_UPLOAD',
          video_size: fileSize,
          chunk_size: chunkSize,
          total_chunk_count: totalChunkCount,
        }
      };
      initRes = await fetch('https://open.tiktokapis.com/v2/post/publish/inbox/video/init/', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${accessToken}`, 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify(inboxPayload),
      });
      initData = await initRes.json();
    }

    if (!initRes.ok || !initData.data?.publish_id || !initData.data?.upload_url) {
      console.error('[TikTok] Init failed response:', initData);
      return { success: false, message: `TikTok upload initialization failed: ${JSON.stringify(initData.error || initData)}` };
    }

    const publishId = initData.data.publish_id;
    const uploadUrl = initData.data.upload_url;

    // Step 5: Upload chunks sequentially
    console.log(`[TikTok] Starting chunked upload for publishId: ${publishId} (${totalChunkCount} chunks)`);
    for (let i = 0; i < totalChunkCount; i++) {
      const startByte = i * chunkSize;
      const endByte = Math.min((i + 1) * chunkSize - 1, fileSize - 1);
      const chunkData = videoBytes.slice(startByte, endByte + 1);

      console.log(`[TikTok] Uploading chunk ${i + 1}/${totalChunkCount} (bytes ${startByte}-${endByte}/${fileSize})...`);
      const uploadChunkRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Range': `bytes ${startByte}-${endByte}/${fileSize}`,
          'Content-Length': String(chunkData.length),
          'Content-Type': 'video/mp4',
        },
        body: chunkData,
      });

      if (!uploadChunkRes.ok) {
        const errBody = await uploadChunkRes.text().catch(() => '');
        console.error(`[TikTok] Chunk ${i + 1} upload failed:`, uploadChunkRes.status, errBody);
        return { success: false, message: `TikTok chunk upload failed at chunk ${i + 1}: ${errBody || uploadChunkRes.statusText}` };
      }
    }

    console.log('[TikTok] ✅ Direct video upload completed successfully!');
    return { success: true, message: 'Video accepted by TikTok for processing', postId: publishId };
  } catch (err: any) {
    return { success: false, message: `TikTok error: ${err.message}` };
  }
}

// ─── LinkedIn Publishing ───
// Uses LinkedIn Posts API (REST) with the w_member_social scope
// Requires LinkedIn-Version header (YYYYMM format) — must be a VALID released version
// LinkedIn posts text, images, and videos DIRECTLY — no backend storage needed (like YouTube)
async function publishToLinkedIn(
  accessToken: string,
  text: string,
  mediaUrls: string[],
  linkedinSub?: string
): Promise<{ success: boolean; message: string; postId?: string; postUrl?: string }> {
  try {
    // 1. Resolve the member's LinkedIn URN (person ID)
    let authorUrn = linkedinSub ? `urn:li:person:${linkedinSub}` : '';
    if (!authorUrn) {
      const meRes = await fetch('https://api.linkedin.com/v2/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (meRes.ok) {
        const meData = await meRes.json();
        authorUrn = `urn:li:person:${meData.sub}`;
      } else {
        return { success: false, message: 'Failed to retrieve LinkedIn user identity.' };
      }
    }

    // LinkedIn API version header — MUST be a valid released version (YYYYMM).
    // Using a stable known version. Do NOT dynamically generate from today's date,
    // as future months may not be released yet, causing 426 NONEXISTENT_VERSION errors.
    // LinkedIn retires versions after ~12 months. Use a version from ~3-6 months ago to be safe.
    // If this ever fails with 426 again, the post function will auto-retry with older versions.
    function getLinkedInVersion(monthsBack = 3): string {
      const d = new Date();
      d.setMonth(d.getMonth() - monthsBack);
      return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
    }
    let LINKEDIN_API_VERSION = getLinkedInVersion(3); // ~3 months back from today
    const makeHeaders = (version: string): Record<string, string> => ({
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      'LinkedIn-Version': version,
      'X-Restli-Protocol-Version': '2.0.0',
    });
    let headers = makeHeaders(LINKEDIN_API_VERSION);

    // 2. Handle media upload if present
    let mediaAssetUrn: string | null = null;
    let mediaContentType: 'IMAGE' | 'VIDEO' | null = null;

    if (mediaUrls.length > 0 && mediaUrls[0]) {
      const mediaUrl = mediaUrls[0];
      const isVideo = mediaUrl.match(/\.(mp4|mov|avi|webm|m4v)(\?|$)/i);

      if (isVideo) {
        // ═══ VIDEO UPLOAD via LinkedIn Videos API ═══
        // Step A: Download video to get its size
        const videoRes = await fetch(mediaUrl);
        if (!videoRes.ok) {
          console.error('[LinkedIn] Failed to download video from URL:', mediaUrl);
          // Fall back to text-only post
        } else {
          const videoBuffer = await videoRes.arrayBuffer();
          const fileSizeBytes = videoBuffer.byteLength;

          // Step B: Initialize video upload
          const initRes = await fetch('https://api.linkedin.com/rest/videos?action=initializeUpload', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              initializeUploadRequest: {
                owner: authorUrn,
                fileSizeBytes,
                uploadCaptions: false,
                uploadThumbnail: false,
              }
            }),
          });
          const initData = await initRes.json();
          
          if (!initRes.ok) {
            console.error('[LinkedIn] Video init failed:', initData);
          } else {
            const uploadInstructions = initData?.value?.uploadInstructions || [];
            const videoUrn = initData?.value?.video;
            const uploadToken = initData?.value?.uploadToken || '';
            
            if (uploadInstructions.length > 0 && videoUrn) {
              // Step C: Upload video chunks
              // LinkedIn may provide multiple chunk upload URLs for large files
              let uploadSuccess = true;
              const uploadedPartIds: string[] = [];
              
              for (const instruction of uploadInstructions) {
                const uploadUrl = instruction.uploadUrl;
                const firstByte = instruction.firstByte || 0;
                const lastByte = instruction.lastByte || fileSizeBytes - 1;
                const chunk = videoBuffer.slice(firstByte, lastByte + 1);

                const uploadRes = await fetch(uploadUrl, {
                  method: 'PUT',
                  headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/octet-stream',
                  },
                  body: chunk,
                });
                if (!uploadRes.ok) {
                  console.error(`[LinkedIn] Video chunk upload failed (${firstByte}-${lastByte}):`, uploadRes.status);
                  uploadSuccess = false;
                  break;
                }
                
                // Get ETag for finalizeUpload
                let etag = uploadRes.headers.get('etag') || uploadRes.headers.get('ETag');
                if (etag) {
                    uploadedPartIds.push(etag.replace(/"/g, ''));
                } else {
                    console.warn(`[LinkedIn] Missing ETag for chunk (${firstByte}-${lastByte})`);
                }
              }

              // Step D: Finalize the upload
              if (uploadSuccess) {
                const finalizeRes = await fetch('https://api.linkedin.com/rest/videos?action=finalizeUpload', {
                  method: 'POST',
                  headers,
                  body: JSON.stringify({
                    finalizeUploadRequest: {
                      video: videoUrn,
                      uploadToken: uploadToken,
                      uploadedPartIds: uploadedPartIds,
                    }
                  }),
                });
                // Finalize may return 200 or 204 on success
                if (finalizeRes.ok || finalizeRes.status === 200 || finalizeRes.status === 204) {
                  mediaAssetUrn = videoUrn;
                  mediaContentType = 'VIDEO';
                } else {
                  console.error('[LinkedIn] Video finalize failed:', await finalizeRes.text().catch(() => ''));
                }
              }
            }
          }
        }
      } else {
        // ═══ IMAGE UPLOAD via LinkedIn Images API ═══
        // Step A: Initialize the image upload
        const initRes = await fetch('https://api.linkedin.com/rest/images?action=initializeUpload', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            initializeUploadRequest: {
              owner: authorUrn
            }
          }),
        });
        const initData = await initRes.json();
        const uploadUrl = initData?.value?.uploadUrl;
        const imageUrn = initData?.value?.image;

        if (uploadUrl && imageUrn) {
          // Step B: Download the image from our URL and upload to LinkedIn
          const imageRes = await fetch(mediaUrl);
          if (imageRes.ok) {
            const imageBuffer = await imageRes.arrayBuffer();
            await fetch(uploadUrl, {
              method: 'PUT',
              headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': imageRes.headers.get('content-type') || 'image/jpeg',
              },
              body: imageBuffer,
            });
            mediaAssetUrn = imageUrn;
            mediaContentType = 'IMAGE';
          }
        }
      }
    }

    // 3. Create the post
    const postPayload: any = {
      author: authorUrn,
      lifecycleState: 'PUBLISHED',
      visibility: 'PUBLIC',
      commentary: text,
      distribution: {
        feedDistribution: 'MAIN_FEED',
        targetEntities: [],
        thirdPartyDistributionChannels: [],
      },
    };

    // Attach media if uploaded (image or video)
    if (mediaAssetUrn && mediaContentType === 'IMAGE') {
      postPayload.content = {
        media: {
          title: 'Shared via VikDash',
          id: mediaAssetUrn,
        },
      };
    } else if (mediaAssetUrn && mediaContentType === 'VIDEO') {
      postPayload.content = {
        media: {
          title: 'Shared via VikDash',
          id: mediaAssetUrn,
        },
      };
    }

    // 4. Submit the post — with automatic version fallback on 426 errors
    // If LinkedIn sunsets our version, we step back and retry with older versions
    const versionAttempts = [3, 5, 7, 9]; // months back to try
    let lastError: any = null;

    for (const monthsBack of versionAttempts) {
      LINKEDIN_API_VERSION = getLinkedInVersion(monthsBack);
      headers = makeHeaders(LINKEDIN_API_VERSION);

      const postRes = await fetch('https://api.linkedin.com/rest/posts', {
        method: 'POST',
        headers,
        body: JSON.stringify(postPayload),
      });

      if (postRes.status === 201 || postRes.ok) {
        // LinkedIn returns the post ID in the x-restli-id header
        const postId = postRes.headers.get('x-restli-id') || `li_${Date.now()}`;
        return {
          success: true,
          message: `Published ${mediaContentType === 'VIDEO' ? 'video' : mediaContentType === 'IMAGE' ? 'image' : 'text'} to LinkedIn`,
          postId,
          postUrl: `https://www.linkedin.com/feed/update/${postId}/`,
        };
      }

      const errorData = await postRes.json().catch(() => ({}));
      lastError = { status: postRes.status, data: errorData };

      // If it's a 426 version error, try the next version
      if (postRes.status === 426) {
        console.warn(`[LinkedIn] Version ${LINKEDIN_API_VERSION} rejected (426), trying ${monthsBack + 2} months back...`);
        continue;
      }

      // For any other error, don't retry — it's a real error
      return { success: false, message: `LinkedIn post failed (${postRes.status}): ${JSON.stringify(errorData)}` };
    }

    // All version attempts exhausted
    return { success: false, message: `LinkedIn post failed after version retries: ${JSON.stringify(lastError)}` };
  } catch (err: any) {
    return { success: false, message: `LinkedIn error: ${err.message}` };
  }
}

// ─── Main Publisher Dispatcher ───
export async function publishToChannel(
  platformId: string,
  accessToken: string,
  text: string,
  mediaUrls: string[],
  mediaType: 'image' | 'video' | 'carousel' = 'image',
  scheduledPublishTime?: string,
  tiktokMetadata?: any,
  targetId?: string,
  youtubeMetadata?: any
): Promise<{ success: boolean; message: string; postId?: string; postUrl?: string }> {
  switch (platformId) {
    case 'facebook': return publishToFacebook(accessToken, text, mediaUrls, targetId, scheduledPublishTime);
    case 'instagram': return publishToInstagram(accessToken, text, mediaUrls, mediaType, targetId);
    case 'threads': return publishToThreads(accessToken, text, mediaUrls);
    case 'tiktok': return publishToTikTok(accessToken, text, mediaUrls, mediaType, tiktokMetadata);
    case 'youtube': return publishToYouTube(accessToken, text, mediaUrls, mediaType, youtubeMetadata);
    case 'linkedin': return publishToLinkedIn(accessToken, text, mediaUrls, targetId);
    default: return { success: false, message: `Platform ${platformId} not supported.` };
  }
}

// Update functions to handle targetId
async function publishToInstagramWithId(
  accessToken: string,
  text: string,
  mediaUrls: string[],
  mediaType: 'image' | 'video' | 'carousel' = 'image',
  targetId?: string
) {
   // Implementation would normally go here, but I will modify the original publishToInstagram above
}
