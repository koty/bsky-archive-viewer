import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Cell
} from 'recharts';
import type { BskyPost } from '../utils/carParser';
import RichText from './RichText';
import EmbedCard from './EmbedCard';
import ImageEmbed from './ImageEmbed';

interface AnalysisProps {
    posts: BskyPost[];
    getBlob?: ((cid: string) => Promise<Uint8Array | null>) | null;
    userHandle?: string;
}

export default function Analysis({ posts, getBlob, userHandle }: AnalysisProps) {
    const navigate = useNavigate();
    const [selectedHour, setSelectedHour] = useState<number | null>(null);

    // 1. Posts by Year
    const postsByYear = useMemo(() => {
        const counts: Record<string, number> = {};
        posts.forEach(post => {
            const date = new Date(post.createdAt);
            const year = String(date.getFullYear());
            counts[year] = (counts[year] || 0) + 1;
        });

        return Object.entries(counts)
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([name, count]) => ({
                name,
                count
            }));
    }, [posts]);

    // 2. Posts by Month
    const postsByMonth = useMemo(() => {
        const counts: Record<string, number> = {};
        posts.forEach(post => {
            const date = new Date(post.createdAt);
            // const key = date.toLocaleString('default', { year: 'numeric', month: 'short' }); // e.g., "Oct 2023"
            // ISO sorting might be better for internal keys but for display let's try this, 
            // or use yyyy-mm for sorting and format later.
            const sortKey = date.toISOString().slice(0, 7); // YYYY-MM
            counts[sortKey] = (counts[sortKey] || 0) + 1;
        });

        return Object.entries(counts)
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([key, count]) => ({
                name: key,
                count
            }));
    }, [posts]);

    // 3. Posts by Hour
    const postsByHour = useMemo(() => {
        const counts = new Array(24).fill(0);
        posts.forEach(post => {
            const date = new Date(post.createdAt);
            const hour = date.getHours();
            counts[hour]++;
        });

        return counts.map((count, hour) => ({
            name: `${hour}:00`,
            count
        }));
    }, [posts]);

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
        const weekday = weekdays[date.getDay()];
        return `${year}-${month}-${day}(${weekday})`;
    };

    const totalPosts = posts.length;
    const firstPostDate = posts.length > 0 ? formatDate(posts[posts.length - 1].createdAt) : '-';
    const lastPostDate = posts.length > 0 ? formatDate(posts[0].createdAt) : '-';

    if (posts.length === 0) {
        return <div style={{ padding: '2rem' }}>No data available for analysis.</div>;
    }

    return (
        <div className="analysis-container" style={{ padding: '2rem', maxWidth: '1000px', margin: '0 auto' }}>
            <h1>Post Analysis</h1>

            <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                <div className="stat-card" style={{ padding: '1.5rem', background: '#fff', borderRadius: '8px', border: '1px solid #e0e0e0', textAlign: 'center' }}>
                    <h3 style={{ margin: '0 0 0.5rem 0', color: '#666' }}>Total Posts</h3>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold', color: '#0070f3' }}>{totalPosts}</div>
                </div>
                <div className="stat-card" style={{ padding: '1.5rem', background: '#fff', borderRadius: '8px', border: '1px solid #e0e0e0', textAlign: 'center' }}>
                    <h3 style={{ margin: '0 0 0.5rem 0', color: '#666' }}>First Post</h3>
                    <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{firstPostDate}</div>
                </div>
                <div className="stat-card" style={{ padding: '1.5rem', background: '#fff', borderRadius: '8px', border: '1px solid #e0e0e0', textAlign: 'center' }}>
                    <h3 style={{ margin: '0 0 0.5rem 0', color: '#666' }}>Last Post</h3>
                    <div style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{lastPostDate}</div>
                </div>
            </div>

            <div className="chart-section" style={{ marginBottom: '3rem' }}>
                <h2>Posts by Year</h2>
                <div style={{ background: '#fff', padding: '1rem', borderRadius: '8px', border: '1px solid #e0e0e0', overflowX: 'auto' }}>
                    <BarChart width={800} height={400} data={postsByYear}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip
                            contentStyle={{ background: '#fff', border: '1px solid #ccc' }}
                            cursor={{ fill: '#f0f0f0' }}
                        />
                        <Bar dataKey="count" fill="#0070f3" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </div>
            </div>

            <div className="chart-section" style={{ marginBottom: '3rem' }}>
                <h2>Posts by Month</h2>
                <div style={{ background: '#fff', padding: '1rem', borderRadius: '8px', border: '1px solid #e0e0e0', overflowX: 'auto' }}>
                    <BarChart width={800} height={400} data={postsByMonth}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip
                            contentStyle={{ background: '#fff', border: '1px solid #ccc' }}
                            cursor={{ fill: '#f0f0f0' }}
                        />
                        <Bar dataKey="count" fill="#0070f3" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </div>
            </div>

            <div className="chart-section" style={{ marginBottom: '3rem' }}>
                <h2>Activity by Hour of Day</h2>
                <div style={{ background: '#fff', padding: '1rem', borderRadius: '8px', border: '1px solid #e0e0e0', overflowX: 'auto' }}>
                    <BarChart
                        width={800}
                        height={400}
                        data={postsByHour}
                    >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip
                            contentStyle={{ background: '#fff', border: '1px solid #ccc' }}
                            cursor={{ fill: '#f0f0f0' }}
                        />
                        <Bar
                            dataKey="count"
                            fill="#8884d8"
                            radius={[4, 4, 0, 0]}
                            onClick={(data) => {
                                if (data && data.name) {
                                    const hourStr = data.name as string;
                                    const hour = parseInt(hourStr.split(':')[0], 10);
                                    if (!isNaN(hour)) {
                                        setSelectedHour(hour === selectedHour ? null : hour);
                                    }
                                }
                            }}
                            style={{ cursor: 'pointer' }}
                        >
                            {postsByHour.map((_, index) => (
                                <Cell key={`cell-${index}`} fill={index === selectedHour ? '#82ca9d' : '#8884d8'} />
                            ))}
                        </Bar>
                    </BarChart>
                </div>
                {selectedHour !== null && (
                    <div className="hour-detail" style={{ marginTop: '2rem' }}>
                        <h3>Posts from {selectedHour}:00 - {selectedHour}:59</h3>
                        <div className="posts-list" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {posts
                                .filter(post => new Date(post.createdAt).getHours() === selectedHour)
                                .map(post => (
                                    <article
                                        key={post.cid}
                                        className="post-card"
                                        style={{ padding: '1rem', border: '1px solid #e0e0e0', borderRadius: '8px', background: '#fff', cursor: 'pointer' }}
                                        onClick={() => {
                                            const date = new Date(post.createdAt);
                                            const year = date.getFullYear();
                                            const month = (date.getMonth() + 1).toString().padStart(2, '0');
                                            const day = date.getDate().toString().padStart(2, '0');
                                            const weekday = ['日', '月', '火', '水', '木', '金', '土'][date.getDay()];
                                            const dateStr = `${year}-${month}-${day}(${weekday})`;
                                            navigate(`/${year}/${month}`, { state: { scrollTo: dateStr } });
                                        }}
                                    >
                                        <div className="post-date" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                            <a
                                                href={userHandle && post.rkey ? `https://bsky.app/profile/${userHandle}/post/${post.rkey}` : '#'}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                style={{ color: '#888', textDecoration: 'none', fontSize: '0.9rem' }}
                                            >
                                                {new Date(post.createdAt).toLocaleDateString()} {new Date(post.createdAt).toLocaleTimeString()}
                                            </a>
                                            {post.likeCount !== undefined && post.likeCount > 0 && (
                                                <div style={{ color: '#888', fontSize: '0.9rem' }}>
                                                    ♥ {post.likeCount}
                                                </div>
                                            )}
                                        </div>
                                        <div className="post-text" style={{ marginBottom: '0.5rem' }}>
                                            <RichText text={post.text} facets={post.facets} />
                                        </div>
                                        {post.embed && post.embed.$type === 'app.bsky.embed.external' && getBlob && (
                                            <EmbedCard embed={post.embed} getBlob={getBlob} />
                                        )}
                                        {post.embed && post.embed.$type === 'app.bsky.embed.images' && getBlob && (
                                            <ImageEmbed embed={post.embed} getBlob={getBlob} />
                                        )}
                                    </article>
                                ))}
                            {posts.filter(post => new Date(post.createdAt).getHours() === selectedHour).length === 0 && (
                                <div>No posts found for this hour.</div>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
