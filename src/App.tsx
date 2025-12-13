import { useState, useEffect, useMemo } from 'react';
import { Routes, Route, useParams, useNavigate, Navigate } from 'react-router-dom';
import './App.css';
import type { BskyPost } from './utils/carParser';
import { parseCarFile } from './utils/carParser';
import RichText from './components/RichText';
import EmbedCard from './components/EmbedCard';
import ImageEmbed from './components/ImageEmbed';

function Viewer() {
  const { year: yearParam, month: monthParam } = useParams();
  const navigate = useNavigate();

  const selectedYear = yearParam ? parseInt(yearParam, 10) : null;
  // URL month is 1-indexed (01-12), date.getMonth is 0-indexed (0-11)
  const selectedMonth = monthParam ? parseInt(monthParam, 10) - 1 : null;

  const [posts, setPosts] = useState<BskyPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedYear, setExpandedYear] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [getBlob, setGetBlob] = useState<((cid: string) => Promise<Uint8Array | null>) | null>(null);

  // Sync expanded year with URL parameters
  useEffect(() => {
    if (selectedYear !== null) {
      setExpandedYear(selectedYear);
    }
  }, [selectedYear]);

  useEffect(() => {
    async function loadData() {
      try {
        const response = await fetch('/repo.car');
        if (!response.ok) {
          throw new Error('Failed to load repo.car');
        }
        const buffer = await response.arrayBuffer();
        const { posts: parsedPosts, getBlob: blobGetter } = await parseCarFile(buffer);
        setPosts(parsedPosts);
        setGetBlob(() => blobGetter);
        setLoading(false);
      } catch (err) {
        console.error(err);
        setError('Failed to load or parse CAR file. Ensure repo.car is in the public folder.');
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Group posts by Year/Month
  const dateStructure = useMemo(() => {
    const structure: Record<number, number[]> = {};
    posts.forEach(post => {
      const date = new Date(post.createdAt);
      const year = date.getFullYear();
      const month = date.getMonth(); // 0-11

      if (!structure[year]) {
        structure[year] = [];
      }
      if (!structure[year].includes(month)) {
        structure[year].push(month);
      }
    });

    // Sort years and months
    Object.keys(structure).forEach(y => {
      structure[Number(y)].sort((a, b) => b - a); // Descending months
    });

    return structure;
  }, [posts]);

  // Filter posts
  const filteredPosts = useMemo(() => {
    return posts.filter(post => {
      // Date Filter
      if (selectedYear !== null) {
        const date = new Date(post.createdAt);
        if (date.getFullYear() !== selectedYear) return false;
        if (selectedMonth !== null && date.getMonth() !== selectedMonth) return false;
      }

      // Search Filter
      if (searchQuery) {
        const text = post.text || '';
        if (!text.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      }

      return true;
    });
  }, [posts, selectedYear, selectedMonth, searchQuery]);

  const groupedPosts = useMemo(() => {
    const groups: Record<string, BskyPost[]> = {};
    filteredPosts.forEach(post => {
      const date = new Date(post.createdAt).toLocaleDateString(undefined, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
      if (!groups[date]) groups[date] = [];
      groups[date].push(post);
    });
    return groups;
  }, [filteredPosts]);

  const years = Object.keys(dateStructure).map(Number).sort((a, b) => b - a);

  // Toggle accordion only
  const handleYearClick = (year: number) => {
    setExpandedYear(expandedYear === year ? null : year);
  };

  // Set filter via navigation
  const handleMonthClick = (e: React.MouseEvent, year: number, month: number) => {
    e.stopPropagation();
    if (selectedYear === year && selectedMonth === month) {
      // Toggle off -> go to root
      navigate('/');
    } else {
      // Go to /YYYY/MM
      const monthStr = (month + 1).toString().padStart(2, '0');
      navigate(`/${year}/${monthStr}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getMonthName = (monthIndex: number) => {
    return new Date(2000, monthIndex).toLocaleString('default', { month: 'long' });
  };

  if (loading) return <div className="loading">Loading repo.car...</div>;
  if (error) return <div className="loading" style={{ color: 'red' }}>{error}</div>;

  return (
    <div className="app-container">
      <header className="header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 2rem' }}>
        <h1 style={{ margin: 0 }}>Bluesky Archive Viewer</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <input
            type="text"
            placeholder="Search posts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid #555', background: '#333', color: '#fff' }}
          />
          <div>{filteredPosts.length} posts found</div>
        </div>
      </header>

      <div className="main-content">
        <aside className="sidebar">
          {years.map(year => (
            <div key={year} className="year-group">
              <div
                className={`year-title ${expandedYear === year ? 'active' : ''}`}
                onClick={() => handleYearClick(year)}
                style={{
                  color: selectedYear === year ? '#535bf2' : undefined
                }}
              >
                {year}
              </div>
              {expandedYear === year && (
                <div className="month-list">
                  {dateStructure[year].map(month => (
                    <div
                      key={month}
                      className={`month-item ${selectedYear === year && selectedMonth === month ? 'active' : ''}`}
                      onClick={(e) => handleMonthClick(e, year, month)}
                    >
                      {getMonthName(month)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </aside>

        <main className="post-feed">
          {Object.entries(groupedPosts).map(([date, groupPosts]) => (
            <div key={date} className="feed-date-group">
              <h2 className="feed-date-header">{date}</h2>
              {groupPosts.map(post => (
                <article key={post.cid} className="post-card">
                  <div className="post-date">
                    {new Date(post.createdAt).toLocaleTimeString()}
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
              ))}
            </div>
          ))}
          {filteredPosts.length === 0 && (
            <div style={{ color: '#888' }}>No posts found for this date.</div>
          )}
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Viewer />} />
      <Route path="/:year" element={<Viewer />} />
      <Route path="/:year/:month" element={<Viewer />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
