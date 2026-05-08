import { useParams } from 'react-router-dom';
import type { BskyPost } from '../utils/carParser';
import RichText from './RichText';
import EmbedCard from './EmbedCard';
import ImageEmbed from './ImageEmbed';
import { useMemo } from 'react';

interface DayViewerProps {
  posts: BskyPost[];
  getBlob: ((cid: string) => Promise<Uint8Array | null>) | null;
  userHandle: string;
}

export default function DayViewer({ posts, getBlob, userHandle }: DayViewerProps) {
  const { monthDay } = useParams(); // Expected format MM-DD

  const filteredPosts = useMemo(() => {
    if (!monthDay) return [];
    return posts.filter(post => {
      const date = new Date(post.createdAt);
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${month}-${day}` === monthDay;
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [posts, monthDay]);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
    const weekday = weekdays[date.getDay()];
    return `${year}-${month}-${day}(${weekday})`;
  };

  const groupedPosts = useMemo(() => {
    const groups: Record<string, BskyPost[]> = {};
    filteredPosts.forEach(post => {
      const date = formatDate(post.createdAt);
      if (!groups[date]) groups[date] = [];
      groups[date].push(post);
    });
    return groups;
  }, [filteredPosts]);

  return (
    <div className="main-content" style={{ display: 'block', maxWidth: '800px', margin: '0 auto', padding: '1rem' }}>
      <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.8rem', marginBottom: '0.5rem' }}>{monthDay} のすべての年のツイート</h2>
        <div style={{ color: '#666' }}>{filteredPosts.length} posts</div>
      </div>
      
      <main className="post-feed" style={{ maxWidth: '100%', margin: '0 auto' }}>
        {Object.entries(groupedPosts).map(([date, groupPosts]) => (
          <div key={date} className="feed-date-group">
            <h2 id={`date-${date.split('(')[0]}`} className="feed-date-header">{date}</h2>
            {groupPosts.map(post => {
              const rkey = post.rkey;
              if (!rkey) return null;
              return (
                <article key={post.cid} className="post-card">
                  <div className="post-date" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <a
                      href={`https://bsky.app/profile/${userHandle}/post/${rkey}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#888', textDecoration: 'none' }}
                    >
                      {new Date(post.createdAt).toLocaleTimeString()}
                    </a>
                    {post.likeCount !== undefined && post.likeCount > 0 && (
                      <div style={{ color: '#888', fontSize: '0.9rem' }}>
                        ♥ {post.likeCount}
                      </div>
                    )}
                  </div>
                  <div className="post-text">
                    <RichText text={post.text} facets={post.facets} />
                  </div>
                  {post.embed && post.embed.$type === 'app.bsky.embed.external' && getBlob && (
                    <EmbedCard embed={post.embed} getBlob={getBlob} />
                  )}
                  {post.embed && post.embed.$type === 'app.bsky.embed.images' && getBlob && (
                    <ImageEmbed embed={post.embed} getBlob={getBlob} />
                  )}
                </article>
              );
            })}
          </div>
        ))}
        {filteredPosts.length === 0 && (
          <div style={{ color: '#888', padding: '2rem', textAlign: 'center' }}>No posts found for this day.</div>
        )}
      </main>
    </div>
  );
}
