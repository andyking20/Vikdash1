'use client';

// ============================================================
// VikDash Scheduling — Post Creator Page
// Rich post editor with media upload, AI, platform previews
// © VikDash. All rights reserved.
// ============================================================

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { getUserPlan, canUseScheduler } from '@/lib/planUtils';
import Sidebar from '@/components/Sidebar';
import TopBar from '@/components/TopBar';
import PlatformLogo from '@/components/scheduling/PlatformLogo';
import {
  Bold, Italic, Underline, Smile, Image as ImageIcon, Wand2, Film,
  Clock, Plus, X, Save, Send, Hash, ChevronDown, Eye, Settings2,
  PenSquare, MessageSquare, ArrowLeft, Calendar, BarChart3, Plug,
  Upload, FileVideo, Sparkles, Loader2, Play
} from 'lucide-react';
import type { Channel, PlatformId, Post, MediaAttachment } from '@/types/scheduling';
import { PLATFORM_CONFIGS } from '@/types/scheduling';
import { createClient } from '@supabase/supabase-js';

// Note: Supabase client retained for potential future client-side features
// All media uploads now use the server-side /api/scheduling/upload endpoint
const supaUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supaKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supaClient = supaUrl && supaKey ? createClient(supaUrl, supaKey) : null;

function PostCreatorInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const userPlan = getUserPlan(session?.user?.email, (session?.user as any)?.plan, (session?.user as any)?.planEndsAt);
  const hasSchedulerAccess = canUseScheduler(userPlan);
  const [showSubscribeModal, setShowSubscribeModal] = useState(false);

  const gatedAction = (action: () => void) => {
    if (!hasSchedulerAccess) { setShowSubscribeModal(true); return; }
    action();
  };
  const editPostId = searchParams.get('edit');
  const presetSchedule = searchParams.get('scheduledAt');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const formatText = (style: 'bold' | 'italic' | 'underline') => {
    const el = textRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = postText.substring(start, end);
    if (!selected) return;

    let res = selected;
    if (style === 'bold') {
      res = selected.split('').map(c => {
         const code = c.charCodeAt(0);
         if(code >= 65 && code <= 90) return String.fromCodePoint(code + 119743);
         if(code >= 97 && code <= 122) return String.fromCodePoint(code + 119737);
         return c;
      }).join('');
    } else if (style === 'italic') {
      res = selected.split('').map(c => {
         const code = c.charCodeAt(0);
         if(code >= 65 && code <= 90) return String.fromCodePoint(code + 119795);
         if(code >= 97 && code <= 122) return String.fromCodePoint(code + 119789);
         return c;
      }).join('');
    } else if (style === 'underline') {
      res = selected.split('').map(c => c !== ' ' ? c + '\u0332' : c).join('');
    }

    const newText = postText.substring(0, start) + res + postText.substring(end);
    setPostText(newText);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start, start + res.length);
    }, 0);
  };

  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedChannelIds, setSelectedChannelIds] = useState<string[]>([]);
  const [postText, setPostText] = useState('');
  const [hashtags, setHashtags] = useState('');
  const [firstComment, setFirstComment] = useState('');
  const [showFirstComment, setShowFirstComment] = useState(false);
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [repeatFrequency, setRepeatFrequency] = useState<string>('none');
  const [activePreviewTab, setActivePreviewTab] = useState(0);
  const [previewMode, setPreviewMode] = useState<'preview' | 'settings' | 'edit'>('preview');
  const [saving, setSaving] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [mediaFiles, setMediaFiles] = useState<MediaAttachment[]>([]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [isUploading, setIsUploading] = useState(false);
  const [showTiktokConsentModal, setShowTiktokConsentModal] = useState(false);
  const [pendingPublishType, setPendingPublishType] = useState<'scheduled' | 'publish_now' | null>(null);
  
  // TikTok Mandatory UX States
  const [tiktokPrivacy, setTiktokPrivacy] = useState<string>(''); // Must NOT have a default value
  const [tiktokComment, setTiktokComment] = useState(false); // Must be OFF by default
  const [tiktokDuet, setTiktokDuet] = useState(false); // Must be OFF by default
  const [tiktokStitch, setTiktokStitch] = useState(false); // Must be OFF by default
  const [tiktokBranded, setTiktokBranded] = useState(false); 
  const [tiktokYourBrand, setTiktokYourBrand] = useState(false);
  const [tiktokDisclosure, setTiktokDisclosure] = useState(false); // Content disclosure toggle

  // YouTube Mandatory UX States
  const [youtubeTitle, setYoutubeTitle] = useState('');
  const [youtubePrivacy, setYoutubePrivacy] = useState<'public'|'unlisted'|'private'>('public');
  const [youtubeKids, setYoutubeKids] = useState<boolean | null>(null); // Mandatory to set true or false
  const [youtubeCategory, setYoutubeCategory] = useState('22'); // 22 is default for People & Blogs

  // Fetch channels
  useEffect(() => {
    fetch('/api/scheduling/channels')
      .then(r => r.json())
      .then(d => {
        const allChannels = d.channels || [];
        setChannels(allChannels);
        if (allChannels.length > 0 && selectedChannelIds.length === 0) {
          setSelectedChannelIds(allChannels.slice(0, 1).map((c: Channel) => c.id));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (presetSchedule) {
      const d = new Date(presetSchedule);
      setScheduledDate(d.toISOString().split('T')[0]);
      setScheduledTime(d.toTimeString().slice(0, 5));
    }
  }, [presetSchedule]);

  useEffect(() => {
    if (editPostId) {
      fetch(`/api/scheduling/posts?status=`)
        .then(r => r.json())
        .then(d => {
          const post = (d.posts || []).find((p: Post) => p.id === editPostId);
          if (post) {
            setPostText(post.content.text);
            setHashtags(post.content.hashtags.join(' '));
            setSelectedChannelIds(post.channelIds);
            setFirstComment(post.content.firstComment || '');
            setShowFirstComment(!!post.content.firstComment);
            setTags(post.tags);
            setMediaFiles(post.content.media || []);
            if (post.scheduledAt) {
              const d = new Date(post.scheduledAt);
              setScheduledDate(d.toISOString().split('T')[0]);
              setScheduledTime(d.toTimeString().slice(0, 5));
            }
          }
        })
        .catch(() => {});
    }
  }, [editPostId]);

  const toggleChannel = (id: string) => {
    const channel = channels.find(c => c.id === id);
    if (channel?.platformId === 'tiktok') {
      const hasVideo = mediaFiles.some(m => m.type === 'video');
      if (!hasVideo && mediaFiles.length > 0) {
        setValidationError('Note: TikTok requires video content. Please remove images and add a video.');
      } else {
        setValidationError(null);
      }
    } else {
      setValidationError(null);
    }
    setSelectedChannelIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags(prev => [...prev, tagInput.trim()]);
      setTagInput('');
    }
  };

  // ── Media Upload Handler (Server-Side) ──
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const files = e.target.files;
    if (!files || !supaClient) return;

    setUploadingMedia(true);
    setIsUploading(true);
    setUploadProgress(0);
    setValidationError(null);
    try {
      const fileArray = Array.from(files);
      for (let i = 0; i < fileArray.length; i++) {
        const file = fileArray[i];
        if (file.size > 200 * 1024 * 1024) {
          setValidationError(`File ${file.name} exceeds 200MB limit.`);
          continue;
        }

        setUploadProgress(Math.round(((i) / fileArray.length) * 100));

        // Direct Client-Side Upload to bypass Vercel 4.5MB Limit
        const fileExt = file.name.split('.').pop() || 'mp4';
        const fileName = `client_${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
        const filePath = `uploads/${fileName}`;

        const { data, error } = await supaClient.storage
           .from('vikdash-media')
           .upload(filePath, file, {
             cacheControl: '3600',
             upsert: false
           });

        if (error) {
          console.error("Supabase storage error:", error);
          setValidationError(`Failed to upload ${file.name}: ${error.message}`);
          continue;
        }

        const { data: { publicUrl } } = supaClient.storage.from('vikdash-media').getPublicUrl(filePath);

        const mediaItem: MediaAttachment = {
          id: `media_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
          type: file.type.startsWith('video/') ? 'video' : (file.type === 'image/gif' ? 'gif' : 'image'),
          url: publicUrl,
          fileName: file.name,
          fileSize: file.size,
        };
        setMediaFiles(prev => [...prev, mediaItem]);
        setUploadProgress(Math.round(((i + 1) / fileArray.length) * 100));
      }
    } catch (err) {
      console.error("Error uploading file", err);
      setValidationError("An error occurred during file upload. Please try again.");
    } finally {
      setUploadingMedia(false);
      setIsUploading(false);
      setUploadProgress(100);
      e.target.value = '';
    }
  };

  const removeMedia = (id: string) => {
    setMediaFiles(prev => prev.filter(m => m.id !== id));
  };

  // ── AI Content Generation ──
  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setAiGenerating(true);
    setAiSuggestion('');

    try {
      const res = await fetch('/api/marko/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `You are a professional social media content writer. Generate a high-quality, engaging social media post based on this request: "${aiPrompt}". Keep it concise, engaging, and suitable for platforms like Instagram, Twitter, Facebook. Include relevant hashtags. Only output the post text, nothing else.`,
          history: [],
          context: { memory: 'Social media post generation for VikDash scheduling' },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text = data.response || data.answer || data.result || '';
        setAiSuggestion(text);
      } else {
        setAiSuggestion('⚠️ AI is currently unavailable. Please try again later or write your post manually.');
      }
    } catch {
      setAiSuggestion('⚠️ Could not connect to AI. Please check your connection.');
    } finally {
      setAiGenerating(false);
    }
  };

  const applyAiSuggestion = () => {
    if (aiSuggestion) {
      // Extract hashtags from AI suggestion
      const hashtagMatch = aiSuggestion.match(/#\w+/g);
      const cleanText = aiSuggestion.replace(/#\w+/g, '').trim();
      setPostText(cleanText);
      if (hashtagMatch) {
        setHashtags(hashtagMatch.join(' '));
      }
      setShowAiPanel(false);
      setAiPrompt('');
      setAiSuggestion('');
    }
  };

  const getSelectedChannels = () => channels.filter(c => selectedChannelIds.includes(c.id));

  const handleSave = async (status: 'draft' | 'scheduled') => {
    const selectedPlatforms = getSelectedChannels();
    const hasTikTok = selectedPlatforms.some(c => c.platformId === 'tiktok');
    const hasYouTube = selectedPlatforms.some(c => c.platformId === 'youtube');
    const hasVideo = mediaFiles.some(m => m.type === 'video');
    const hasImage = mediaFiles.some(m => m.type === 'image' || m.type === 'gif');

    // Support Multi-Media for Meta platforms while being safe for TikTok/YouTube
    if (hasTikTok && !hasVideo) {
      setValidationError('TikTok requires at least one video. Please upload a video to continue.');
      return;
    }
    if (hasTikTok && !tiktokPrivacy) {
      setValidationError('Please select a visibility level (Everyone, Friends, or Only Me) for TikTok.');
      return;
    }

    if (hasTikTok && tiktokDisclosure && !tiktokYourBrand && !tiktokBranded) {
      setValidationError('You need to indicate if your content promotes yourself, a third party, or both.');
      return;
    }

    if (hasTikTok && status === 'scheduled' && !showTiktokConsentModal) {
      setPendingPublishType('scheduled');
      setShowTiktokConsentModal(true);
      return;
    }
    
    if (hasYouTube) {
        if (!hasVideo) {
            setValidationError('YouTube requires a video file. Please upload a video to continue.');
            return;
        }
        if (youtubeKids === null) {
            setValidationError('YouTube requires you to declare if this video is "Made for Kids". Please make a selection.');
            return;
        }
    }

    setSaving(true);
    setValidationError(null);
    try {
      let scheduledAt: string | undefined;
      if (status === 'scheduled' && scheduledDate && scheduledTime) {
        // Construct date using local time pieces to avoid timezone shifting
        const dateParts = scheduledDate.split('-');
        const timeParts = scheduledTime.split(':');
        const localDate = new Date(
            parseInt(dateParts[0]),
            parseInt(dateParts[1]) - 1,
            parseInt(dateParts[2]),
            parseInt(timeParts[0]),
            parseInt(timeParts[1])
        );
        scheduledAt = localDate.toISOString();
      }

      const body = {
        ...(editPostId ? { id: editPostId } : {}),
        content: {
          text: postText,
          media: mediaFiles,
          hashtags: hashtags.split(/[\s,]+/).filter(Boolean).map(h => h.startsWith('#') ? h : `#${h}`),
          mentions: postText.match(/@\w+/g) || [],
          firstComment: showFirstComment ? firstComment : undefined,
        },
        channelIds: selectedChannelIds,
        scheduledAt,
        status,
        tags,
        repeatConfig: repeatFrequency !== 'none' ? { enabled: true, frequency: repeatFrequency, repeatCount: 0 } : undefined,
        tiktokMetadata: hasTikTok ? {
          privacy_level: tiktokPrivacy,
          allow_comment: tiktokComment,
          allow_duet: tiktokDuet,
          allow_stitch: tiktokStitch,
          content_disclosure: tiktokDisclosure,
          brand_content: tiktokBranded,
          your_brand: tiktokYourBrand,
        } : undefined,
        youtubeMetadata: hasYouTube ? {
            title: youtubeTitle,
            description: postText,
            privacy_status: youtubePrivacy,
            made_for_kids: youtubeKids,
            category_id: youtubeCategory,
            tags: hashtags.split(/[\s,]+/).filter(Boolean).map(h => h.replace('#', '')).join(','),
        } : undefined,
      };

      const res = await fetch('/api/scheduling/posts', {
        method: editPostId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const { post } = await res.json();
        
        // If we scheduled it, ping the publish API to register the schedule
        // and trigger immediate publish if it's within 1 minute
        if (status === 'scheduled') {
          await fetch('/api/scheduling/publish', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ postId: post.id || editPostId, action: 'schedule', scheduledAt }),
          });
        }
        
        router.push('/schedule');
      } else {
        const errObj = await res.json().catch(() => ({}));
        console.error('API Error:', errObj);
        setValidationError(errObj.error || `Server error ${res.status}: Failed to save post. Please ensure videos are under 4MB or try again.`);
      }
    } catch (e) {
      console.error('Save failed:', e);
      setValidationError('An error occurred while saving. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handlePublishNow = async () => {
    const selectedPlatforms = getSelectedChannels();
    const hasTikTok = selectedPlatforms.some(c => c.platformId === 'tiktok');
    const hasYouTube = selectedPlatforms.some(c => c.platformId === 'youtube');
    const hasVideo = mediaFiles.some(m => m.type === 'video');
    const hasImage = mediaFiles.some(m => m.type === 'image' || m.type === 'gif');

    if (hasTikTok && !hasVideo) {
      setValidationError('TikTok requires a video. Please upload a video to continue.');
      return;
    }
    if (hasTikTok && hasImage) {
      setValidationError('TikTok does not support images in our current integration. Please remove images.');
      return;
    }
    if (hasTikTok && !tiktokPrivacy) {
      setValidationError('Please select a visibility level (Everyone, Friends, or Only Me) for TikTok.');
      return;
    }

    if (hasTikTok && tiktokDisclosure && !tiktokYourBrand && !tiktokBranded) {
      setValidationError('You need to indicate if your content promotes yourself, a third party, or both.');
      return;
    }

    if (hasTikTok && !showTiktokConsentModal) {
      setPendingPublishType('publish_now');
      setShowTiktokConsentModal(true);
      return;
    }

    if (hasYouTube) {
        if (!hasVideo) {
            setValidationError('YouTube requires a video file. Please upload a video to continue.');
            return;
        }
        if (youtubeKids === null) {
            setValidationError('YouTube requires you to declare if this video is "Made for Kids". Please make a selection.');
            return;
        }
    }

    setSaving(true);
    setValidationError(null);
    try {
      const body = {
        content: {
          text: postText, media: mediaFiles,
          hashtags: hashtags.split(/[\s,]+/).filter(Boolean),
          mentions: [], firstComment: showFirstComment ? firstComment : undefined,
        },
        title: getSelectedChannels().map(c => c.platformId).join(', '),
        channelIds: selectedChannelIds, status: 'scheduled' as const, tags,
        tiktokMetadata: hasTikTok ? {
          privacy_level: tiktokPrivacy,
          allow_comment: tiktokComment,
          allow_duet: tiktokDuet,
          allow_stitch: tiktokStitch,
          content_disclosure: tiktokDisclosure,
          brand_content: tiktokBranded,
          your_brand: tiktokYourBrand,
        } : undefined,
        youtubeMetadata: hasYouTube ? {
            title: youtubeTitle,
            description: postText,
            privacy_status: youtubePrivacy,
            made_for_kids: youtubeKids,
            category_id: youtubeCategory,
            tags: hashtags.split(/[\s,]+/).filter(Boolean).map(h => h.replace('#', '')).join(','),
        } : undefined,
      };
      const createRes = await fetch('/api/scheduling/posts', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (createRes.ok) {
        const { post } = await createRes.json();
        const pubRes = await fetch('/api/scheduling/publish', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ postId: post.id, action: 'publish_now' }),
        });
        
        if (!pubRes.ok) {
            const errData = await pubRes.json();
            setValidationError(errData.error || 'Failed to publish post.');
            return;
        }

        router.push('/schedule');
      }
    } catch (e) { 
        console.error('Publish failed:', e); 
        setValidationError('An error occurred during publishing.');
    }
    finally { setSaving(false); }
  };

  const selectedChannels = getSelectedChannels();
  const charCount = postText.length;

  const subTabs = [
    { label: 'Calendar', href: '/schedule', icon: <Calendar size={14} /> },
    { label: 'Create Post', href: '/schedule/create', icon: <PenSquare size={14} /> },
    { label: 'Analytics', href: '/schedule/analytics', icon: <BarChart3 size={14} /> },
    { label: 'Settings', href: '/schedule/settings', icon: <Settings2 size={14} /> },
  ];

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <TopBar />
        <div className="page-content" style={{ padding: '0', display: 'flex', flexDirection: 'column', height: 'calc(100vh - 56px)' }}>
          {/* Sub-navigation */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: '4px', padding: '8px 16px',
            borderBottom: '1px solid var(--border-default)', background: 'var(--bg-main)',
            overflowX: 'auto', flexShrink: 0,
          }}>
            {subTabs.map(tab => (
              <button key={tab.href} onClick={() => router.push(tab.href)} style={{
                display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px',
                borderRadius: '8px', border: 'none',
                background: tab.href === '/schedule/create' ? 'rgba(139, 92, 246, 0.15)' : 'transparent',
                color: tab.href === '/schedule/create' ? '#A78BFA' : 'var(--text-muted)',
                fontSize: '12px', fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap',
              }}>
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {/* Hidden file inputs */}
          <input ref={fileInputRef} type="file" accept="image/*,video/*,image/gif" multiple
            style={{ display: 'none' }} onChange={(e) => handleFileSelect(e, 'image')} />
          <input ref={videoInputRef} type="file" accept="video/*" multiple
            style={{ display: 'none' }} onChange={(e) => handleFileSelect(e, 'video')} />

          {/* Editor Layout */}
          <div className="create-post-layout" style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
            {/* Left: Editor */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', borderRight: '1px solid var(--border-default)', overflow: 'auto' }}>
              {/* Post Header */}
              <div style={{
                padding: '16px 20px', borderBottom: '1px solid var(--border-default)',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <button onClick={() => router.push('/schedule')} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                    <ArrowLeft size={18} />
                  </button>
                  <h2 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)' }}>
                    {editPostId ? 'Edit Post' : 'Create Post'}
                  </h2>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <select value={repeatFrequency} onChange={(e) => setRepeatFrequency(e.target.value)}
                    style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontSize: '12px', cursor: 'pointer', outline: 'none' }}>
                    <option value="none">No Repeat</option>
                    <option value="daily">Repeat Daily</option>
                    <option value="weekly">Repeat Weekly</option>
                    <option value="biweekly">Repeat Bi-Weekly</option>
                    <option value="monthly">Repeat Monthly</option>
                  </select>
                  <input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)}
                    style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontSize: '12px', outline: 'none' }} />
                  <input type="time" value={scheduledTime} onChange={(e) => setScheduledTime(e.target.value)}
                    style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--border-default)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontSize: '12px', outline: 'none' }} />
                </div>
              </div>

              {/* Validation Error Message */}
              {validationError && (
                <div style={{ padding: '10px 20px', background: 'rgba(239, 68, 68, 0.1)', borderBottom: '1px solid rgba(239, 68, 68, 0.2)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ color: '#EF4444', fontSize: '13px', fontWeight: 500 }}>{validationError}</span>
                    <button onClick={() => setValidationError(null)} style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer' }}><X size={14} /></button>
                </div>
              )}

              {/* Channel Selection & Routing */}
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)', background: 'var(--bg-main)' }}>
                <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '12px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Select Platforms
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                  {channels.map(ch => {
                    const cfg = PLATFORM_CONFIGS[ch.platformId] || { name: ch.platformId || 'Unknown', color: '#888', icon: '' };
                    const selected = selectedChannelIds.includes(ch.id);
                    return (
                      <button key={ch.id} onClick={() => toggleChannel(ch.id)} style={{
                        display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 14px',
                        borderRadius: '12px', border: `1px solid ${selected ? cfg.color : 'var(--border-default)'}`,
                        background: selected ? `${cfg.color}15` : 'var(--bg-elevated)',
                        color: selected ? 'var(--text-primary)' : 'var(--text-secondary)',
                        fontSize: '13px', fontWeight: 500, cursor: 'pointer', transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                        boxShadow: selected ? `0 0 0 1px ${cfg.color}30` : 'none'
                      }}>
                        {ch.avatarUrl ? (
                          <img src={ch.avatarUrl} style={{ width: 18, height: 18, borderRadius: '4px' }} alt="" />
                        ) : (
                          <PlatformLogo platformId={ch.platformId} size={18} />
                        )}
                        <span>{ch.accountName}</span>
                        {selected && <div style={{ width: 6, height: 6, borderRadius: '50%', background: cfg.color, marginLeft: 4 }} />}
                      </button>
                    );
                  })}
                  <button onClick={() => router.push('/schedule')} style={{
                    display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 14px',
                    borderRadius: '8px', border: '1px dashed var(--border-default)',
                    background: 'transparent', color: '#8B5CF6',
                    fontSize: '13px', fontWeight: 500, cursor: 'pointer', transition: 'all 0.2s'
                  }} onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(139, 92, 246, 0.05)'; }} onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}>
                    <Plus size={14} /> Connect New Platform
                  </button>
                </div>
              </div>

              {/* Text Formatting Toolbar */}
              <div style={{ padding: '8px 20px', borderBottom: '1px solid var(--border-default)', display: 'flex', gap: '4px', alignItems: 'center', justifyContent: 'space-between', background: 'var(--bg-main)' }}>
                <div style={{ display: 'flex', gap: '2px', position: 'relative' }}>
                  <button onClick={() => formatText('bold')} title="Bold" style={{ padding: '6px 8px', borderRadius: '6px', border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', transition: 'all 0.1s' }} onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-hover)'; }} onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}><Bold size={15} /></button>
                  <button onClick={() => formatText('underline')} title="Underline" style={{ padding: '6px 8px', borderRadius: '6px', border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', transition: 'all 0.1s' }} onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-hover)'; }} onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}><Underline size={15} /></button>
                  <button onClick={() => formatText('italic')} title="Italic" style={{ padding: '6px 8px', borderRadius: '6px', border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', transition: 'all 0.1s' }} onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-hover)'; }} onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}><Italic size={15} /></button>
                  <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} title="Emoji" style={{ padding: '6px 8px', borderRadius: '6px', border: 'none', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', transition: 'all 0.1s' }} onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-hover)'; }} onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}><Smile size={15} /></button>
                  {showEmojiPicker && (
                    <div style={{ position: 'absolute', top: '100%', left: 0, zIndex: 50, background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '8px', padding: '8px', display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '4px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
                      {['🔥','🚀','✨','🎉','👍','❤️','😂','🙌','💡','👇'].map(emoji => (
                        <button key={emoji} onClick={() => { setPostText(prev => prev + emoji); setShowEmojiPicker(false); textRef.current?.focus(); }} style={{ background: 'transparent', border: 'none', fontSize: '18px', cursor: 'pointer', padding: '4px', borderRadius: '4px' }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'} onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>{emoji}</button>
                      ))}
                    </div>
                  )}
                </div>
                {/* Dynamic Character count */}
                {(() => {
                  let limit = 2200; // default IG limit
                  const activeCh = getSelectedChannels()[0]; // use the primary selected for the warning
                  if (activeCh?.platformId) {
                    if (activeCh.platformId === 'x') limit = 280;
                    else if (activeCh.platformId === 'threads') limit = 500;
                    else if (activeCh.platformId === 'facebook') limit = 63206;
                    else if (activeCh.platformId === 'linkedin') limit = 3000;
                    else if (activeCh.platformId === 'tiktok') limit = 150; // TikTok title limit is 150
                  }
                  const isOver = charCount > limit;
                  return (
                    <span style={{ fontSize: '11px', fontWeight: 500, color: isOver ? '#EF4444' : charCount > limit * 0.9 ? '#F59E0B' : 'var(--text-muted)' }}>
                      {charCount} / {limit}
                    </span>
                  );
                })()}
              </div>

              {/* Main Text Area */}
              <div style={{ flex: 1, padding: '20px' }}>
                <textarea ref={textRef} value={postText} onChange={(e) => setPostText(e.target.value)}
                  placeholder="What's on your mind? Write your post content here..."
                  style={{
                    width: '100%', minHeight: '180px', padding: '0', border: 'none',
                    background: 'transparent', color: 'var(--text-primary)', fontSize: '14px',
                    lineHeight: 1.7, resize: 'none', outline: 'none', fontFamily: 'inherit',
                  }}
                />

                {/* Media Preview Grid */}
                {mediaFiles.length > 0 && (
                  <div style={{
                    display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
                    gap: '8px', marginTop: '12px', padding: '12px',
                    borderRadius: '10px', background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-default)',
                  }}>
                    {mediaFiles.map(media => (
                      <div key={media.id} style={{ position: 'relative', borderRadius: '8px', overflow: 'hidden', aspectRatio: '1', background: '#1a1a2e' }}>
                        {media.type === 'video' ? (
                          <div style={{ width: '100%', height: '100%', position: 'relative' }}>
                            <video src={media.url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} muted />
                            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', pointerEvents: 'none' }}>
                                <Play size={20} fill="white" color="white" />
                            </div>
                            <span style={{ position: 'absolute', bottom: '4px', left: '4px', fontSize: '9px', color: 'white', background: 'rgba(0,0,0,0.6)', padding: '2px 4px', borderRadius: '3px' }}>
                              {media.fileName?.slice(0, 12)}
                            </span>
                          </div>
                        ) : (
                          <img src={media.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        )}
                        <button onClick={() => removeMedia(media.id)} style={{
                          position: 'absolute', top: '4px', right: '4px',
                          width: '20px', height: '20px', borderRadius: '50%',
                          background: 'rgba(0,0,0,0.7)', border: 'none',
                          color: 'white', cursor: 'pointer', display: 'flex',
                          alignItems: 'center', justifyContent: 'center',
                        }}>
                          <X size={10} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Hashtags */}
                <div style={{ marginTop: '12px' }}>
                  <input type="text" value={hashtags} onChange={(e) => setHashtags(e.target.value)}
                    placeholder="#hashtags #socialmedia #marketing"
                    style={{
                      width: '100%', padding: '8px 0', border: 'none',
                      borderTop: '1px solid var(--border-default)',
                      background: 'transparent', color: '#8B5CF6', fontSize: '13px', outline: 'none',
                    }}
                  />
                </div>
              </div>

              {/* Platform Specific Settings (MANDATORY FOR AUDIT) */}
              {selectedChannels.some(c => c.platformId === 'tiktok') && (
                <div style={{ padding: '20px', borderTop: '2px solid var(--border-default)', background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-default)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                    <PlatformLogo platformId="tiktok" size={20} />
                    <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>TikTok Direct Post Settings</h3>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {/* Account Awareness (Point 1a) */}
                    <div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Posting to Account</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#00f2ea', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: 'black', fontSize: '12px' }}>
                          {selectedChannels.find(c => c.platformId === 'tiktok')?.accountName?.charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontSize: '14px', fontWeight: 500 }}>{selectedChannels.find(c => c.platformId === 'tiktok')?.accountName} (@{selectedChannels.find(c => c.platformId === 'tiktok')?.accountHandle})</span>
                      </div>
                    </div>

                    {/* Privacy Selector (Point 2b) - NO DEFAULT VALUE */}
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '8px', color: 'var(--text-primary)' }}>
                        Who can view this video? <span style={{ color: '#EF4444' }}>*</span>
                      </label>
                      <select 
                        value={tiktokPrivacy} 
                        onChange={(e) => {
                          const val = e.target.value;
                          setTiktokPrivacy(val);
                          // Point 3b: When privacy is Private, disable branded content
                          if (val === 'SELF_ONLY') {
                            setTiktokBranded(false);
                          }
                        }}
                        style={{ width: '100%', padding: '10px', borderRadius: '8px', border: tiktokPrivacy ? '1px solid var(--border-default)' : '1px solid #EF4444', background: 'var(--bg-main)', color: 'var(--text-primary)', outline: 'none' }}
                      >
                        <option value="">-- Please Select Visibility --</option>
                        <option value="PUBLIC_TO_EVERYONE">Everyone (Public)</option>
                        <option value="FRIENDS">Friends</option>
                        <option value="SELF_ONLY" disabled={tiktokBranded} title={tiktokBranded ? "Branded content visibility cannot be set to private." : ""}>Only Me (Private)</option>
                      </select>
                      {!tiktokPrivacy && <div style={{ color: '#EF4444', fontSize: '11px', marginTop: '4px' }}>TikTok requires manual selection of visibility.</div>}
                    </div>

                    {/* Interaction Ability (Point 2c) - DEFAULT OFF */}
                    <div style={{ background: 'var(--bg-main)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-default)' }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '12px' }}>Allow Interactions</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
                          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Allow Comments</span>
                          <input type="checkbox" checked={tiktokComment} onChange={(e) => setTiktokComment(e.target.checked)} />
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
                          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Allow Duet</span>
                          <input type="checkbox" checked={tiktokDuet} onChange={(e) => setTiktokDuet(e.target.checked)} />
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
                          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Allow Stitch</span>
                          <input type="checkbox" checked={tiktokStitch} onChange={(e) => setTiktokStitch(e.target.checked)} />
                        </label>
                      </div>
                    </div>

                    {/* Commercial Content Disclosure (Point 3) */}
                    <div style={{ background: 'var(--bg-main)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-default)' }}>
                      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', marginBottom: tiktokDisclosure ? '12px' : '0' }}>
                        <span style={{ fontSize: '13px', fontWeight: 600 }}>Commercial Content Disclosure</span>
                        <input type="checkbox" checked={tiktokDisclosure} onChange={(e) => setTiktokDisclosure(e.target.checked)} />
                      </label>
                      {tiktokDisclosure && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '10px', borderTop: '1px solid var(--border-default)' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                            <input type="checkbox" checked={tiktokYourBrand} onChange={(e) => setTiktokYourBrand(e.target.checked)} />
                            <span style={{ fontSize: '12px' }}>Your Brand (Promoting yourself or your own business)</span>
                          </label>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: tiktokPrivacy === 'SELF_ONLY' ? 'not-allowed' : 'pointer', opacity: tiktokPrivacy === 'SELF_ONLY' ? 0.4 : 1 }}>
                            <input type="checkbox" checked={tiktokBranded} disabled={tiktokPrivacy === 'SELF_ONLY'} onChange={(e) => {
                                setTiktokBranded(e.target.checked);
                            }} />
                            <span style={{ fontSize: '12px' }}>Branded Content (Promoting another brand or a third party)</span>
                          </label>
                          {tiktokPrivacy === 'SELF_ONLY' && (
                            <div style={{ fontSize: '11px', color: '#F59E0B', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span>⚠️</span> Branded Content is not available when privacy is set to "Only Me (Private)". Change visibility to enable this option.
                            </div>
                          )}
                          {tiktokYourBrand && !tiktokBranded && <div style={{ fontSize: '11px', color: '#8B5CF6' }}>Your video will be labeled as 'Promotional content'</div>}
                          {tiktokBranded && <div style={{ fontSize: '11px', color: '#8B5CF6' }}>Your video will be labeled as 'Paid partnership'</div>}
                        </div>
                      )}
                    </div>

                    {/* Processing Time Notice (Point 5d - MANDATORY) */}
                    <div style={{ padding: '14px 16px', background: 'rgba(59, 130, 246, 0.08)', borderRadius: '10px', border: '1px solid rgba(59, 130, 246, 0.2)', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                      <span style={{ fontSize: '18px', flexShrink: 0, lineHeight: 1 }}>⏳</span>
                      <div>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#60A5FA', marginBottom: '4px' }}>Processing Notice</div>
                        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.5', margin: 0 }}>
                          After you finish publishing your content, it may take a few minutes for the content to process and become visible on your TikTok profile.
                        </p>
                      </div>
                    </div>

                    {/* Mandatory Legal Declaration (Point 2c & 4) */}
                    <div style={{ padding: '12px', background: 'rgba(139, 92, 246, 0.05)', borderRadius: '8px', border: '1px solid rgba(139, 92, 246, 0.1)' }}>
                      <p style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: '1.4', margin: 0 }}>
                        {(!tiktokDisclosure || (!tiktokYourBrand && !tiktokBranded) || (tiktokYourBrand && !tiktokBranded)) ? (
                            <>By posting, you agree to TikTok's <a href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en" target="_blank" rel="noreferrer" style={{ color: '#8B5CF6', textDecoration: 'none' }}>Music Usage Confirmation</a>.</>
                        ) : (
                            <>By posting, you agree to TikTok's <a href="https://www.tiktok.com/legal/page/global/bc-policy/en" target="_blank" rel="noreferrer" style={{ color: '#8B5CF6', textDecoration: 'none' }}>Branded Content Policy</a> and <a href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en" target="_blank" rel="noreferrer" style={{ color: '#8B5CF6', textDecoration: 'none' }}>Music Usage Confirmation</a>.</>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* YouTube Specific Settings (MANDATORY FOR AUDIT) */}
              {selectedChannels.some(c => c.platformId === 'youtube') && (
                <div style={{ padding: '20px', borderTop: '2px solid var(--border-default)', background: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-default)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                    <PlatformLogo platformId="youtube" size={20} />
                    <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>YouTube Upload Settings</h3>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {/* Title */}
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '6px', color: 'var(--text-primary)' }}>
                        Video Title (Optional, defaults to post text)
                      </label>
                      <input 
                        type="text" 
                        value={youtubeTitle} 
                        onChange={(e) => setYoutubeTitle(e.target.value)}
                        placeholder="Catchy video title..."
                        maxLength={100}
                        style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-default)', background: 'var(--bg-main)', color: 'var(--text-primary)', outline: 'none', fontSize: '13px' }}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                        {/* Privacy Selector */}
                        <div style={{ flex: 1, minWidth: '200px' }}>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '6px', color: 'var(--text-primary)' }}>
                            Visibility
                        </label>
                        <select 
                            value={youtubePrivacy} 
                            onChange={(e) => setYoutubePrivacy(e.target.value as any)}
                            style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-default)', background: 'var(--bg-main)', color: 'var(--text-primary)', outline: 'none', fontSize: '13px' }}
                        >
                            <option value="public">Public</option>
                            <option value="unlisted">Unlisted</option>
                            <option value="private">Private</option>
                        </select>
                        </div>

                        {/* Category Selector */}
                        <div style={{ flex: 1, minWidth: '200px' }}>
                        <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, marginBottom: '6px', color: 'var(--text-primary)' }}>
                            Category
                        </label>
                        <select 
                            value={youtubeCategory} 
                            onChange={(e) => setYoutubeCategory(e.target.value)}
                            style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-default)', background: 'var(--bg-main)', color: 'var(--text-primary)', outline: 'none', fontSize: '13px' }}
                        >
                            <option value="22">People & Blogs</option>
                            <option value="1">Film & Animation</option>
                            <option value="2">Autos & Vehicles</option>
                            <option value="10">Music</option>
                            <option value="15">Pets & Animals</option>
                            <option value="17">Sports</option>
                            <option value="20">Gaming</option>
                            <option value="23">Comedy</option>
                            <option value="24">Entertainment</option>
                            <option value="25">News & Politics</option>
                            <option value="26">Howto & Style</option>
                            <option value="27">Education</option>
                            <option value="28">Science & Technology</option>
                        </select>
                        </div>
                    </div>

                    {/* Made for Kids (COPPA Mandatory) */}
                    <div style={{ background: 'var(--bg-main)', padding: '16px', borderRadius: '12px', border: youtubeKids === null ? '1px solid #EF4444' : '1px solid var(--border-default)' }}>
                        <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>Audience <span style={{ color: '#EF4444' }}>*</span></div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '12px' }}>
                            Regardless of your location, you're legally required to comply with the Children's Online Privacy Protection Act (COPPA) and/or other laws. You're required to tell us whether your videos are made for kids.
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                <input 
                                    type="radio" 
                                    name="madeForKids" 
                                    checked={youtubeKids === true} 
                                    onChange={() => setYoutubeKids(true)} 
                                    style={{ accentColor: '#8B5CF6' }}
                                />
                                <span style={{ fontSize: '13px', fontWeight: 500 }}>Yes, it's made for kids</span>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                <input 
                                    type="radio" 
                                    name="madeForKids" 
                                    checked={youtubeKids === false} 
                                    onChange={() => setYoutubeKids(false)} 
                                    style={{ accentColor: '#8B5CF6' }}
                                />
                                <span style={{ fontSize: '13px', fontWeight: 500 }}>No, it's not made for kids</span>
                            </label>
                        </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Media & Action Buttons */}
              <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border-default)', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <button onClick={() => gatedAction(() => fileInputRef.current?.click())} style={{
                  display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px',
                  borderRadius: '8px', border: '1px solid var(--border-default)',
                  background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontSize: '12px', cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#8B5CF6'; e.currentTarget.style.color = '#A78BFA'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-default)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
                >
                  <Upload size={14} /> Insert Media
                </button>
                <button onClick={() => gatedAction(() => videoInputRef.current?.click())} style={{
                  display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px',
                  borderRadius: '8px', border: '1px solid var(--border-default)',
                  background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontSize: '12px', cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#3B82F6'; e.currentTarget.style.color = '#60A5FA'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-default)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
                >
                  <Film size={14} /> Add Video
                </button>
                <button onClick={() => gatedAction(() => setShowAiPanel(!showAiPanel))} style={{
                  display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 14px',
                  borderRadius: '8px', border: `1px solid ${showAiPanel ? '#8B5CF6' : 'rgba(139, 92, 246, 0.3)'}`,
                  background: showAiPanel ? 'rgba(139, 92, 246, 0.2)' : 'rgba(139, 92, 246, 0.1)',
                  color: '#A78BFA', fontSize: '12px', cursor: 'pointer', fontWeight: 500,
                }}>
                  <Sparkles size={14} /> AI Generate
                </button>
              </div>

              {/* AI Panel */}
              {showAiPanel && (
                <div style={{
                  padding: '16px 20px', borderTop: '1px solid rgba(139, 92, 246, 0.2)',
                  background: 'rgba(139, 92, 246, 0.05)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                    <Sparkles size={16} style={{ color: '#A78BFA' }} />
                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#A78BFA' }}>Marko AI Post Writer</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                    <input type="text" value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)}
                      placeholder="Describe what you want to post about..."
                      onKeyDown={(e) => { if (e.key === 'Enter') handleAiGenerate(); }}
                      style={{
                        flex: 1, padding: '10px 14px', borderRadius: '8px',
                        border: '1px solid rgba(139, 92, 246, 0.3)', background: 'var(--bg-main)',
                        color: 'var(--text-primary)', fontSize: '13px', outline: 'none',
                      }}
                    />
                    <button onClick={handleAiGenerate} disabled={aiGenerating || !aiPrompt.trim()}
                      style={{
                        padding: '10px 18px', borderRadius: '8px', border: 'none',
                        background: aiGenerating ? '#555' : '#8B5CF6', color: 'white',
                        fontSize: '12px', fontWeight: 600, cursor: aiGenerating ? 'wait' : 'pointer',
                        display: 'flex', alignItems: 'center', gap: '6px',
                      }}>
                      {aiGenerating ? <Loader2 size={14} className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} /> : <Wand2 size={14} />}
                      {aiGenerating ? 'Generating...' : 'Generate'}
                    </button>
                  </div>
                  {/* Quick prompts */}
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: aiSuggestion ? '10px' : '0' }}>
                    {['Product launch announcement', 'Motivational quote', 'Behind the scenes', 'Industry tip', 'Customer testimonial'].map(prompt => (
                      <button key={prompt} onClick={() => { setAiPrompt(prompt); }}
                        style={{
                          padding: '4px 10px', borderRadius: '12px', border: '1px solid var(--border-default)',
                          background: 'transparent', color: 'var(--text-muted)', fontSize: '10px',
                          cursor: 'pointer', whiteSpace: 'nowrap',
                        }}>
                        {prompt}
                      </button>
                    ))}
                  </div>
                  {aiSuggestion && (
                    <div style={{
                      padding: '12px', borderRadius: '8px', background: 'var(--bg-card)',
                      border: '1px solid var(--border-default)', marginTop: '8px',
                    }}>
                      <p style={{ fontSize: '13px', color: 'var(--text-primary)', lineHeight: 1.6, whiteSpace: 'pre-wrap', marginBottom: '10px' }}>
                        {aiSuggestion}
                      </p>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={applyAiSuggestion} style={{
                          padding: '6px 14px', borderRadius: '6px', border: 'none',
                          background: '#22C55E', color: 'white', fontSize: '11px', fontWeight: 600,
                          cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px',
                        }}>
                          ✓ Use This
                        </button>
                        <button onClick={handleAiGenerate} style={{
                          padding: '6px 14px', borderRadius: '6px', border: '1px solid var(--border-default)',
                          background: 'transparent', color: 'var(--text-secondary)', fontSize: '11px',
                          cursor: 'pointer',
                        }}>
                          ↻ Regenerate
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* First Comment Toggle */}
              <div style={{ padding: '0 20px 12px' }}>
                <button onClick={() => setShowFirstComment(!showFirstComment)} style={{
                  display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px',
                  borderRadius: '6px', border: 'none',
                  background: showFirstComment ? 'rgba(34, 197, 94, 0.1)' : 'transparent',
                  color: showFirstComment ? '#22C55E' : 'var(--text-muted)',
                  fontSize: '12px', cursor: 'pointer',
                }}>
                  <MessageSquare size={12} />
                  {showFirstComment ? 'First comment enabled' : '+ Add first comment'}
                </button>
                {showFirstComment && (
                  <textarea value={firstComment} onChange={(e) => setFirstComment(e.target.value)}
                    placeholder="Write your first comment..." style={{
                      width: '100%', marginTop: '8px', padding: '10px', borderRadius: '8px',
                      border: '1px solid var(--border-default)', background: 'var(--bg-elevated)',
                      color: 'var(--text-primary)', fontSize: '12px', resize: 'none', height: '60px', outline: 'none',
                    }}
                  />
                )}
              </div>

              {/* Tags */}
              <div style={{ padding: '12px 20px', borderTop: '1px solid var(--border-default)', display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                <Hash size={14} style={{ color: 'var(--text-muted)' }} />
                {tags.map((tag, i) => (
                  <span key={i} style={{
                    padding: '3px 8px', borderRadius: '4px', background: 'var(--bg-elevated)',
                    fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px',
                  }}>
                    {tag}
                    <X size={10} style={{ cursor: 'pointer', opacity: 0.5 }} onClick={() => setTags(tags.filter((_, j) => j !== i))} />
                  </span>
                ))}
                <input type="text" value={tagInput} onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTag(); } }}
                  placeholder="Add tag..." style={{
                    border: 'none', background: 'transparent', color: 'var(--text-primary)',
                    fontSize: '11px', outline: 'none', width: '80px',
                  }}
                />
              </div>

              {/* Action Footer */}
              <div style={{
                padding: '16px 20px', borderTop: '1px solid var(--border-default)',
                display: 'flex', gap: '8px', justifyContent: 'flex-end', flexShrink: 0, flexWrap: 'wrap',
              }}>
                <button onClick={() => gatedAction(() => handleSave('draft'))} disabled={saving || !postText}
                  style={{
                    padding: '10px 20px', borderRadius: '8px', border: '1px solid var(--border-default)',
                    background: 'var(--bg-elevated)', color: 'var(--text-primary)', fontSize: '13px',
                    fontWeight: 500, cursor: saving || !postText ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', gap: '6px', opacity: saving || !postText ? 0.5 : 1,
                  }}>
                  <Save size={14} /> Save Draft
                </button>
                <div 
                  title={selectedChannels.some(c => c.platformId === 'tiktok') && tiktokDisclosure && !tiktokYourBrand && !tiktokBranded ? "You need to indicate if your content promotes yourself, a third party, or both." : ""}
                  style={{ display: 'inline-block' }}
                >
                  <button
                    onClick={() => gatedAction(() => scheduledDate ? handleSave('scheduled') : handlePublishNow())}
                    disabled={saving || !postText || selectedChannelIds.length === 0 || (selectedChannels.some(c => c.platformId === 'tiktok') && tiktokDisclosure && !tiktokYourBrand && !tiktokBranded)}
                    style={{
                      padding: '10px 20px', borderRadius: '8px', border: 'none',
                      background: (saving || !postText || selectedChannelIds.length === 0 || (selectedChannels.some(c => c.platformId === 'tiktok') && tiktokDisclosure && !tiktokYourBrand && !tiktokBranded)) ? '#555' : 'linear-gradient(135deg, #8B5CF6, #6D28D9)',
                      color: 'white', fontSize: '13px', fontWeight: 600,
                      cursor: (saving || !postText || selectedChannelIds.length === 0 || (selectedChannels.some(c => c.platformId === 'tiktok') && tiktokDisclosure && !tiktokYourBrand && !tiktokBranded)) ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', gap: '6px',
                    }}>
                    <Send size={14} />
                    {scheduledDate ? 'Schedule Post' : 'Publish Now'}
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Preview Panel */}
            <div style={{
              width: '380px', minWidth: '320px', background: 'var(--bg-sidebar)',
              display: 'flex', flexDirection: 'column', overflow: 'hidden',
            }} className="schedule-preview-panel">
              {/* Channel Tabs */}
              {selectedChannels.length > 0 && (
                <div style={{ display: 'flex', gap: '2px', padding: '10px 16px', borderBottom: '1px solid var(--border-default)', overflowX: 'auto' }}>
                  {selectedChannels.map((ch, i) => {
                    const cfg = PLATFORM_CONFIGS[ch.platformId] || { name: ch.platformId || 'Unknown', color: '#888', icon: '' };
                    return (
                      <button key={ch.id} onClick={() => setActivePreviewTab(i)} style={{
                        padding: '6px 12px', borderRadius: '8px', border: 'none',
                        background: activePreviewTab === i ? `${cfg.color}22` : 'transparent',
                        color: activePreviewTab === i ? 'var(--text-primary)' : 'var(--text-muted)',
                        fontSize: '12px', fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap',
                        display: 'flex', alignItems: 'center', gap: '6px',
                      }}>
                        <PlatformLogo platformId={ch.platformId} size={14} />
                        {ch.accountName}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Preview/Settings/Edit tabs */}
              <div style={{ display: 'flex', gap: '2px', padding: '4px 16px', borderBottom: '1px solid var(--border-default)' }}>
                {(['preview', 'settings', 'edit'] as const).map(mode => (
                  <button key={mode} onClick={() => setPreviewMode(mode)} style={{
                    padding: '6px 14px', borderRadius: '6px', border: 'none',
                    background: previewMode === mode ? '#8B5CF6' : 'transparent',
                    color: previewMode === mode ? 'white' : 'var(--text-muted)',
                    fontSize: '11px', fontWeight: 500, cursor: 'pointer', textTransform: 'capitalize',
                  }}>
                    {mode}
                  </button>
                ))}
              </div>

              {/* Preview Content */}
              <div style={{ flex: 1, overflow: 'auto', padding: '16px' }}>
                {selectedChannels.length === 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', gap: '8px' }}>
                    <Eye size={32} style={{ opacity: 0.3 }} />
                    <p>Select a channel to see post preview</p>
                  </div>
                ) : previewMode === 'preview' ? (() => {
                  const ch = selectedChannels[activePreviewTab] || selectedChannels[0];
                  const cfg = PLATFORM_CONFIGS[ch?.platformId] || { name: ch?.platformId || 'Unknown', color: '#888', icon: '' };
                  if (!ch) return null;
                  return (
                    <div style={{ borderRadius: '16px', border: '1px solid var(--border-default)', background: 'var(--bg-card)', overflow: 'hidden', boxShadow: '0 8px 30px rgba(0,0,0,0.3)', position: 'relative' }}>
                      
                      {/* Top Bar */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 14px', borderBottom: ch.platformId !== 'instagram' || mediaFiles[0]?.type !== 'video' ? '1px solid var(--border-default)' : 'none', position: ch.platformId === 'instagram' && mediaFiles[0]?.type === 'video' ? 'absolute' : 'relative', top: 0, left: 0, right: 0, zIndex: 10, background: ch.platformId === 'instagram' && mediaFiles[0]?.type === 'video' ? 'linear-gradient(to bottom, rgba(0,0,0,0.6) 0%, transparent 100%)' : 'transparent' }}>
                        {ch.avatarUrl ? (
                          <img src={ch.avatarUrl} style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' }} alt="" />
                        ) : (
                          <PlatformLogo platformId={ch.platformId} size={32} />
                        )}
                         <div style={{ flex: 1, minWidth: 0 }}>
                           <div style={{ fontSize: '13px', fontWeight: 600, color: (ch.platformId === 'instagram' || ch.platformId === 'tiktok') && mediaFiles[0]?.type === 'video' ? 'white' : 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ch.accountName}</div>
                           {ch.platformId !== 'instagram' && <div style={{ fontSize: '11px', color: (ch.platformId === 'instagram' || ch.platformId === 'tiktok') && mediaFiles[0]?.type === 'video' ? 'rgba(255,255,255,0.7)' : 'var(--text-muted)' }}>{ch.accountHandle}</div>}
                         </div>
                        {ch.platformId !== 'instagram' && mediaFiles[0]?.type !== 'video' && (
                          <div style={{ fontSize: '10px', padding: '3px 8px', borderRadius: '4px', background: `${cfg.color}22`, color: cfg.color, fontWeight: 500 }}>
                            {cfg.name}
                          </div>
                        )}
                      </div>

                      {/* Main Post Media & Text */}
                      {(ch.platformId === 'instagram' || ch.platformId === 'tiktok' || ch.platformId === 'youtube') && mediaFiles[0]?.type === 'video' ? (
                        // REEL / TIKTOK / SHORTS MOCKUP
                        <div style={{ position: 'relative', width: '100%', aspectRatio: '9/16', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {mediaFiles[0]?.url ? (
                            <video src={mediaFiles[0].url} autoPlay muted loop playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <FileVideo size={48} style={{ color: '#8B5CF6', opacity: 0.5 }} />
                          )}
                          {/* Caption overlaid at bottom */}
                          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '60px 16px 20px', background: 'linear-gradient(to top, rgba(0,0,0,0.9) 0%, transparent 100%)', zIndex: 10 }}>
                            <div style={{ fontSize: '13px', fontWeight: 600, color: 'white', marginBottom: '6px' }}>{ch.accountHandle || ch.accountName}</div>
                            <div style={{ fontSize: '13px', lineHeight: 1.4, color: 'rgba(255,255,255,0.9)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                              {postText || 'Caption will appear here...'}
                            </div>
                            {hashtags && <div style={{ marginTop: '4px', color: 'white', fontWeight: 600, fontSize: '12px' }}>{hashtags.split(' ')[0]} ...</div>}
                          </div>
                           {/* Fake Side actions */}
                          <div style={{ position: 'absolute', right: '12px', bottom: '20px', display: 'flex', flexDirection: 'column', gap: '16px', alignItems: 'center', zIndex: 11 }}>
                            <div style={{ color: 'white', textAlign: 'center' }}><span style={{ fontSize: '20px' }}>♡</span><div style={{ fontSize: '10px' }}>Like</div></div>
                            <div style={{ color: 'white', textAlign: 'center' }}><MessageSquare size={20} /><div style={{ fontSize: '10px', marginTop:'4px' }}>0</div></div>
                            <div style={{ color: 'white', textAlign: 'center' }}><span style={{ fontSize: '20px' }}>↗</span><div style={{ fontSize: '10px' }}>Share</div></div>
                          </div>
                        </div>
                      ) : (
                        // STANDARD POST MOCKUP (FB / LI / X)
                        <div>
                          <div style={{ padding: '14px' }}>
                            <div style={{ fontSize: '14px', lineHeight: 1.6, color: 'var(--text-primary)', whiteSpace: 'pre-wrap', wordBreak: 'break-word', minHeight: mediaFiles.length > 0 ? 'auto' : '60px' }}>
                              {postText || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Your post content will appear here...</span>}
                            </div>
                            {hashtags && <div style={{ marginTop: '8px', color: ch.platformId === 'x' ? '#1DA1F2' : ch.platformId === 'linkedin' ? '#0A66C2' : '#8B5CF6', fontSize: '13px' }}>{hashtags}</div>}
                          </div>
                          
                          {/* Media preview */}
                          {mediaFiles.length > 0 && (
                            <div style={{ borderTop: '1px solid var(--border-default)', borderBottom: '1px solid var(--border-default)', overflow: 'hidden', background: '#000' }}>
                              {mediaFiles[0].type === 'video' ? (
                                <div style={{ aspectRatio: '16/9', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  <video src={mediaFiles[0].url} controls style={{ width: '100%', maxHeight: '400px' }} />
                                </div>
                              ) : (
                                <img src={mediaFiles[0].url} alt="" style={{ width: '100%', maxHeight: '400px', objectFit: 'contain', background: '#000' }} />
                              )}
                            </div>
                          )}

                          {/* Fake Engagement Bar */}
                          <div style={{ display: 'flex', justifyContent: 'space-around', padding: '12px', borderTop: '1px solid var(--border-default)', fontSize: '13px', color: 'var(--text-muted)', background: 'var(--bg-main)' }}>
                            <button style={{ background: 'none', border: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}><span>♡</span> Like</button>
                            <button style={{ background: 'none', border: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}><MessageSquare size={13} /> Comment</button>
                            <button style={{ background: 'none', border: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}><span>🔃</span> Share</button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })() : previewMode === 'settings' ? (
                  <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                    <h4 style={{ color: 'var(--text-primary)', marginBottom: '12px', fontSize: '14px' }}>Post Settings</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div>
                        <label style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Post Delay (minutes between channels)</label>
                        <input type="number" defaultValue={0} min={0} style={{
                          width: '100%', padding: '8px 12px', borderRadius: '8px',
                          border: '1px solid var(--border-default)', background: 'var(--bg-main)',
                          color: 'var(--text-primary)', fontSize: '12px', outline: 'none',
                        }} />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div style={{ color: 'var(--text-muted)', fontSize: '12px' }}>
                    <h4 style={{ color: 'var(--text-primary)', marginBottom: '12px', fontSize: '14px' }}>
                      Edit only {selectedChannels[activePreviewTab]?.accountName}
                    </h4>
                    <textarea placeholder={`Custom text for ${selectedChannels[activePreviewTab]?.accountName}...`}
                      style={{
                        width: '100%', minHeight: '120px', padding: '10px', borderRadius: '8px',
                        border: '1px solid var(--border-default)', background: 'var(--bg-main)',
                        color: 'var(--text-primary)', fontSize: '13px', resize: 'none', outline: 'none',
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        <SubscribeModal show={showSubscribeModal} onClose={() => setShowSubscribeModal(false)} router={router} />

        {/* TikTok Explicit Consent Modal (MANDATORY FOR AUDIT) */}
        {showTiktokConsentModal && (
          <div style={{ position: 'fixed', inset: 0, zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.9)', backdropFilter: 'blur(8px)' }}>
            <div style={{ width: '480px', maxWidth: '92%', background: 'var(--bg-card)', borderRadius: '24px', border: '1px solid #00f2ea', padding: '32px', boxShadow: '0 0 50px rgba(0, 242, 234, 0.2)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                <PlatformLogo platformId="tiktok" size={28} />
                <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'white' }}>Confirm TikTok Publication</h2>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '32px' }}>
                <div style={{ padding: '16px', background: 'var(--bg-elevated)', borderRadius: '12px', border: '1px solid var(--border-default)' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase' }}>Selected Account</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'linear-gradient(45deg, #00f2ea, #ff0050)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', color: 'white' }}>
                      {selectedChannels.find(c => c.platformId === 'tiktok')?.accountName?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontSize: '15px', fontWeight: 700 }}>{selectedChannels.find(c => c.platformId === 'tiktok')?.accountName}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>@{selectedChannels.find(c => c.platformId === 'tiktok')?.accountHandle}</div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Visibility:</span>
                    <span style={{ fontWeight: 600, color: '#00f2ea' }}>{tiktokPrivacy === 'PUBLIC_TO_EVERYONE' ? 'Public (Everyone)' : tiktokPrivacy === 'FRIENDS' ? 'Friends' : 'Private (Only Me)'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Interactions:</span>
                    <span style={{ fontWeight: 600 }}>{tiktokComment ? 'Comments ' : ''}{tiktokDuet ? 'Duet ' : ''}{tiktokStitch ? 'Stitch' : ''}{(!tiktokComment && !tiktokDuet && !tiktokStitch) ? 'Disabled' : ''}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Content Disclosure:</span>
                    <span style={{ fontWeight: 600 }}>{tiktokDisclosure ? (tiktokBranded ? 'Branded Content' : 'Your Brand') : 'None'}</span>
                  </div>
                </div>

                {/* Processing Time Notice in Consent Modal (Point 5d - MANDATORY) */}
                <div style={{ padding: '14px 16px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '10px', border: '1px solid rgba(59, 130, 246, 0.25)', display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '12px' }}>
                  <span style={{ fontSize: '18px', flexShrink: 0, lineHeight: 1 }}>⏳</span>
                  <p style={{ fontSize: '12px', color: '#93C5FD', lineHeight: '1.5', margin: 0, fontWeight: 500 }}>
                    After you finish publishing your content, it may take a few minutes for the content to process and become visible on your TikTok profile.
                  </p>
                </div>

                <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.5', padding: '12px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '8px' }}>
                  By clicking "Confirm and Post", you explicitly authorize VikDash to upload this video and its associated metadata to your TikTok profile. You confirm you have the rights to this content and comply with TikTok's Terms of Service.
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button 
                  onClick={() => { setShowTiktokConsentModal(false); setPendingPublishType(null); }}
                  style={{ flex: 1, padding: '14px', borderRadius: '12px', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--text-secondary)', fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    const type = pendingPublishType;
                    setShowTiktokConsentModal(false);
                    if (type === 'scheduled') handleSave('scheduled');
                    else if (type === 'publish_now') handlePublishNow();
                  }}
                  style={{ flex: 1, padding: '14px', borderRadius: '12px', border: 'none', background: 'linear-gradient(45deg, #ff0050, #00f2ea)', color: 'white', fontWeight: 700, cursor: 'pointer', boxShadow: '0 4px 20px rgba(0, 242, 234, 0.3)' }}
                >
                  Confirm and Post
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Subscribe Modal for free users
function SubscribeModal({ show, onClose, router }: { show: boolean; onClose: () => void; router: any }) {
  if (!show) return null;
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)' }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ width: '440px', maxWidth: '92%', background: 'var(--bg-card)', borderRadius: '24px', border: '1px solid rgba(139, 92, 246, 0.3)', padding: '40px 32px', textAlign: 'center', boxShadow: '0 30px 80px rgba(139, 92, 246, 0.2)' }}>
        <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: 'linear-gradient(135deg, #8B5CF6, #6D28D9)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', boxShadow: '0 8px 30px rgba(139, 92, 246, 0.4)' }}>
          <span style={{ fontSize: '32px' }}>✨</span>
        </div>
        <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '10px' }}>Subscription Required</h2>
        <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '24px', maxWidth: '340px', margin: '0 auto 24px' }}>
          Upgrade to our <strong style={{ color: '#8B5CF6' }}>Starter Plan ($20/mo)</strong> to create posts, upload media, and schedule content across all your platforms.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button onClick={() => router.push('/growth-plan')} style={{ padding: '14px 24px', borderRadius: '12px', border: 'none', background: 'linear-gradient(135deg, #8B5CF6, #7C3AED)', color: 'white', fontWeight: 700, fontSize: '15px', cursor: 'pointer', boxShadow: '0 4px 20px rgba(139, 92, 246, 0.4)' }}>🚀 View Plans & Subscribe</button>
          <button onClick={onClose} style={{ padding: '10px', borderRadius: '10px', border: '1px solid var(--border-default)', background: 'transparent', color: 'var(--text-muted)', fontSize: '13px', cursor: 'pointer' }}>Maybe Later</button>
        </div>
      </div>
    </div>
  );
}

function PostCreatorWithModal() {
  return <PostCreatorInner />;
}

export default function CreatePostPage() {
  return (
    <Suspense fallback={
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: 'var(--bg-main)' }}>
        <div style={{ width: '32px', height: '32px', border: '2px solid var(--border-default)', borderTopColor: '#8B5CF6', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    }>
      <PostCreatorInner />
    </Suspense>
  );
}
