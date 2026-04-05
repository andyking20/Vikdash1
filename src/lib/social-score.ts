// Social Score Calculation Engine
// Computes a normalized 0-100 score for each platform and a combined score

export interface PlatformScore {
  platform: string;
  handle: string;
  followers: number;
  engagement: number; // percentage
  posts: number;
  score: number; // 0-100
  rank: string; // e.g., "Top 5%"
  badge: string; // e.g., "Rising Star", "Influencer"
  tier: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  metrics: {
    followerScore: number;
    engagementScore: number;
    contentScore: number;
    consistencyScore: number;
  };
}

export interface CombinedScore {
  overallScore: number; // 0-100
  overallRank: string;
  overallBadge: string;
  overallTier: 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  platforms: PlatformScore[];
  totalFollowers: number;
  avgEngagement: number;
  strengths: string[];
  improvements: string[];
  worldRank: number; // simulated global rank
  percentile: number;
  calculatedAt: string;
}

// Logarithmic scale for followers (handles massive ranges like 100 to 100M)
function followerScore(count: number): number {
  if (count <= 0) return 0;
  // Log10 scale: 100 followers = ~20, 1K = ~30, 10K = ~40, 100K = ~50, 1M = ~65, 10M = ~80, 100M = ~95
  const logScore = (Math.log10(count) - 1) * 15;
  return Math.min(100, Math.max(0, logScore));
}

// Engagement rate scoring
function engagementScore(rate: number, platform: string): number {
  // Benchmarks vary by platform
  const benchmarks: Record<string, { poor: number; avg: number; good: number; excellent: number }> = {
    instagram: { poor: 0.5, avg: 1.5, good: 3.5, excellent: 6 },
    youtube: { poor: 0.5, avg: 1.5, good: 3, excellent: 5 },
    tiktok: { poor: 1, avg: 3, good: 6, excellent: 10 },
    facebook: { poor: 0.2, avg: 0.5, good: 1.5, excellent: 3 },
    twitter: { poor: 0.2, avg: 0.5, good: 1, excellent: 2 },
  };
  const bench = benchmarks[platform.toLowerCase()] || benchmarks.instagram;
  
  if (rate >= bench.excellent) return Math.min(100, 80 + (rate - bench.excellent) * 3);
  if (rate >= bench.good) return 60 + ((rate - bench.good) / (bench.excellent - bench.good)) * 20;
  if (rate >= bench.avg) return 40 + ((rate - bench.avg) / (bench.good - bench.avg)) * 20;
  if (rate >= bench.poor) return 15 + ((rate - bench.poor) / (bench.avg - bench.poor)) * 25;
  return Math.max(0, (rate / bench.poor) * 15);
}

// Content volume scoring
function contentScore(posts: number): number {
  if (posts <= 0) return 0;
  if (posts >= 5000) return 95;
  if (posts >= 2000) return 80 + ((posts - 2000) / 3000) * 15;
  if (posts >= 500) return 55 + ((posts - 500) / 1500) * 25;
  if (posts >= 100) return 30 + ((posts - 100) / 400) * 25;
  if (posts >= 20) return 10 + ((posts - 20) / 80) * 20;
  return (posts / 20) * 10;
}

function getTier(score: number): 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' {
  if (score >= 85) return 'diamond';
  if (score >= 70) return 'platinum';
  if (score >= 50) return 'gold';
  if (score >= 30) return 'silver';
  return 'bronze';
}

function getBadge(score: number): string {
  if (score >= 90) return '🏆 Industry Leader';
  if (score >= 80) return '💎 Top Creator';
  if (score >= 70) return '🔥 Influencer';
  if (score >= 60) return '⭐ Rising Star';
  if (score >= 45) return '🚀 Growing Fast';
  if (score >= 30) return '📈 Building Momentum';
  if (score >= 15) return '🌱 Getting Started';
  return '🎯 Newcomer';
}

function getRankString(score: number): string {
  if (score >= 95) return 'Top 1%';
  if (score >= 90) return 'Top 2%';
  if (score >= 85) return 'Top 5%';
  if (score >= 75) return 'Top 10%';
  if (score >= 65) return 'Top 15%';
  if (score >= 55) return 'Top 25%';
  if (score >= 40) return 'Top 35%';
  if (score >= 30) return 'Top 50%';
  return 'Top 70%';
}

function getWorldRank(score: number): number {
  // Based on ~200M active content creators globally (2024 data)
  // Score distribution is approximately:
  //   90+ → Top 0.1% (~200K)  
  //   80+ → Top 1% (~2M)
  //   70+ → Top 5% (~10M)
  //   60+ → Top 15% (~30M)
  //   50+ → Top 30% (~60M)
  //   40+ → Top 50% (~100M)
  //   30+ → Top 70% (~140M)
  //   <30  → Top 85%+ (~170M+)
  const totalCreators = 200000000;
  if (score >= 95) return Math.max(1, Math.round(totalCreators * 0.0005 * (1 - (score - 95) / 10)));
  if (score >= 90) return Math.round(totalCreators * 0.001 + (95 - score) * 40000);
  if (score >= 80) return Math.round(totalCreators * 0.01 + (90 - score) * 180000);
  if (score >= 70) return Math.round(totalCreators * 0.05 + (80 - score) * 500000);
  if (score >= 60) return Math.round(totalCreators * 0.15 + (70 - score) * 1500000);
  if (score >= 50) return Math.round(totalCreators * 0.30 + (60 - score) * 3000000);
  if (score >= 40) return Math.round(totalCreators * 0.50 + (50 - score) * 5000000);
  if (score >= 30) return Math.round(totalCreators * 0.70 + (40 - score) * 3000000);
  return Math.round(totalCreators * 0.85 + (30 - score) * 1000000);
}

export function calculatePlatformScore(
  platform: string,
  followers: number,
  engagement: number,
  posts: number,
  handle: string
): PlatformScore {
  const fScore = followerScore(followers);
  const eScore = engagementScore(engagement, platform);
  const cScore = contentScore(posts);
  
  // Consistency bonus: Having decent metrics across all dimensions
  const minDimension = Math.min(fScore, eScore, cScore);
  const consistencyScore = minDimension > 20 ? Math.min(100, minDimension * 1.2) : minDimension;
  
  // Weighted final score: Followers (35%), Engagement (35%), Content (20%), Consistency (10%)
  const score = Math.round(
    fScore * 0.35 +
    eScore * 0.35 +
    cScore * 0.20 +
    consistencyScore * 0.10
  );
  
  return {
    platform,
    handle,
    followers,
    engagement,
    posts,
    score: Math.min(100, Math.max(0, score)),
    rank: getRankString(score),
    badge: getBadge(score),
    tier: getTier(score),
    metrics: {
      followerScore: Math.round(fScore),
      engagementScore: Math.round(eScore),
      contentScore: Math.round(cScore),
      consistencyScore: Math.round(consistencyScore),
    },
  };
}

export function calculateCombinedScore(platforms: PlatformScore[]): CombinedScore {
  if (platforms.length === 0) {
    return {
      overallScore: 0,
      overallRank: 'Not Ranked',
      overallBadge: '🎯 Connect Platforms',
      overallTier: 'bronze',
      platforms: [],
      totalFollowers: 0,
      avgEngagement: 0,
      strengths: [],
      improvements: ['Connect social media platforms to calculate your score'],
      worldRank: 500000000,
      percentile: 0,
      calculatedAt: new Date().toISOString(),
    };
  }
  
  const totalFollowers = platforms.reduce((sum, p) => sum + p.followers, 0);
  const avgEngagement = platforms.reduce((sum, p) => sum + p.engagement, 0) / platforms.length;
  const avgScore = platforms.reduce((sum, p) => sum + p.score, 0) / platforms.length;
  
  // Multi-platform bonus: up to 8 points for having multiple platforms
  const multiPlatformBonus = Math.min(8, (platforms.length - 1) * 2);
  
  // Cross-platform consistency bonus: up to 5 points
  const scores = platforms.map(p => p.score);
  const scoreVariance = scores.length > 1
    ? scores.reduce((sum, s) => sum + Math.pow(s - avgScore, 2), 0) / scores.length
    : 0;
  const consistencyBonus = Math.max(0, 5 - (scoreVariance / 100));
  
  const overallScore = Math.min(100, Math.round(avgScore + multiPlatformBonus + consistencyBonus));
  
  // Determine strengths and improvements
  const strengths: string[] = [];
  const improvements: string[] = [];
  
  const bestPlatform = platforms.reduce((best, p) => p.score > best.score ? p : best);
  const worstPlatform = platforms.reduce((worst, p) => p.score < worst.score ? p : worst);
  
  strengths.push(`${bestPlatform.platform} is your strongest platform (Score: ${bestPlatform.score})`);
  
  if (totalFollowers > 100000) strengths.push('Strong audience base across platforms');
  if (avgEngagement > 3) strengths.push('Excellent engagement rate — your audience loves your content');
  if (platforms.length >= 3) strengths.push('Great multi-platform presence');
  
  if (worstPlatform.score < 40) improvements.push(`Focus on growing your ${worstPlatform.platform} presence`);
  if (avgEngagement < 2) improvements.push('Improve engagement with more interactive content');
  if (platforms.length < 3) improvements.push('Expand to more platforms for wider reach');
  if (totalFollowers < 10000) improvements.push('Focus on audience growth strategies');
  
  // Always add Marko AI suggestion
  improvements.push('Use Marko AI Insights to get personalized growth strategies');
  
  return {
    overallScore,
    overallRank: getRankString(overallScore),
    overallBadge: getBadge(overallScore),
    overallTier: getTier(overallScore),
    platforms,
    totalFollowers,
    avgEngagement: Math.round(avgEngagement * 100) / 100,
    strengths: strengths.slice(0, 4),
    improvements: improvements.slice(0, 4),
    worldRank: getWorldRank(overallScore),
    percentile: overallScore,
    calculatedAt: new Date().toISOString(),
  };
}
