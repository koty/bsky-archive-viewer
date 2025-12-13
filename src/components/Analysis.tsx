import { useMemo } from 'react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip
} from 'recharts';
import type { BskyPost } from '../utils/carParser';

interface AnalysisProps {
    posts: BskyPost[];
}

export default function Analysis({ posts }: AnalysisProps) {
    // 1. Posts by Month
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

    // 2. Posts by Hour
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
                    <BarChart width={800} height={400} data={postsByHour}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip
                            contentStyle={{ background: '#fff', border: '1px solid #ccc' }}
                            cursor={{ fill: '#f0f0f0' }}
                        />
                        <Bar dataKey="count" fill="#8884d8" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </div>
            </div>
        </div>
    );
}
