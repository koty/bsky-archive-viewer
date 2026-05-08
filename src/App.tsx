import { useState, useEffect, useMemo } from 'react';
import { Routes, Route, useParams, useNavigate, Navigate, Link, useLocation } from 'react-router-dom';
import './App.css';
import type { BskyPost } from './utils/carParser';
import { parseCarFile } from './utils/carParser';
import RichText from './components/RichText';
import EmbedCard from './components/EmbedCard';
import ImageEmbed from './components/ImageEmbed';
import Analysis from './components/Analysis';
import Calendar from './components/Calendar';
import DayViewer from './components/DayViewer';

interface ViewerProps {
  posts: BskyPost[];
  getBlob: ((cid: string) => Promise<Uint8Array | null>) | null;
  userHandle: string;
}

function Viewer({ posts, getBlob, userHandle }: ViewerProps) {
  const { year: yearParam, month: monthParam } = useParams();
  const navigate = useNavigate();

  const selectedYear = yearParam ? parseInt(yearParam, 10) : null;
  const selectedMonth = monthParam ? parseInt(monthParam, 10) - 1 : null;

  const [expandedYearState, setExpandedYearState] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Derived state: If a year is selected via URL, force it open. Otherwise use manual state.
  const expandedYear = selectedYear !== null ? selectedYear : expandedYearState;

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

  const years = Object.keys(dateStructure).map(Number).sort((a, b) => b - a);


  const handleYearClick = (year: number) => {
    // If controlled by URL (selectedYear is set), clicking header could mean navigating up
    // but for now, we only control the expansion.
    // If not controlled, toggle.
    if (selectedYear === null) {
      setExpandedYearState(expandedYearState === year ? null : year);
    } else {
      // If we are deep linked, maybe we want to allow collapsing?
      // But our derived logic forces it open.
      // Let's keep it simple: clicking year header when deep linked does nothing or goes to that year root?
      navigate(`/${year}`);
    }
  };

  const handleMonthClick = (e: React.MouseEvent, year: number, month: number) => {
    e.stopPropagation();
    if (selectedYear === year && selectedMonth === month) {
      navigate('/');
    } else {
      const monthStr = (month + 1).toString().padStart(2, '0');
      navigate(`/${year}/${monthStr}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Scroll to date if requested via navigation state
  const { state } = useLocation();
  useEffect(() => {
    if (state && state.scrollTo) {
      // Small timeout to ensure rendering
      setTimeout(() => {
        const element = document.getElementById(`date-${state.scrollTo}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 500);
    }
  }, [state, filteredPosts]);

  const handleDateClick = (dateStr: string) => {
    // dateStr format: YYYY-MM-DD
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = date.getMonth();

    // If we are not in the correct year/month view, navigate there first
    if (selectedYear !== year || (selectedMonth !== null && selectedMonth !== month)) {
      // If showing all posts (selectedYear === null), we might just scroll if it's visible, 
      // but it's grounded to assume we want to filter to that context or at least ensure visibility.
      // However, the request implies standard calendar navigation.
      // Let's stick to the current view logic: 
      // If I click a date in 2022, I should go to 2022 view? 
      // Actually, the simplest UX is: Go to that specific Year/Month view to ensure the post is loaded and visible.
      const monthStr = (month + 1).toString().padStart(2, '0');
      navigate(`/${year}/${monthStr}`);

      // Allow time for navigation and render, then scroll
      setTimeout(() => {
        const element = document.getElementById(`date-${dateStr}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    } else {
      // Already in view, just scroll
      const element = document.getElementById(`date-${dateStr}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const getMonthName = (monthIndex: number) => {
    return new Date(2000, monthIndex).toLocaleString('default', { month: 'long' });
  };

  return (
    <>
      <div className="viewer-controls" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: '1rem',
        borderBottom: '1px solid #e0e0e0',
        marginBottom: '1rem'
      }}>
        <div style={{ fontWeight: 500 }}>
          Viewing {selectedYear ? `${selectedYear}${selectedMonth !== null ? '/' + (selectedMonth + 1) : ''}` : 'All Time'}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <input
            type="text"
            placeholder="Search filtered posts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              padding: '0.5rem',
              borderRadius: '4px',
              border: '1px solid #ccc',
              background: '#fff',
              color: '#333',
              width: '250px'
            }}
          />
          <div style={{ fontSize: '0.9rem', color: '#666', minWidth: '100px', textAlign: 'right' }}>
            {filteredPosts.length} posts
          </div>
        </div>
      </div>

      <div className="main-content">
        <aside className="sidebar">
          <Calendar
            key={`${selectedYear}-${selectedMonth}`}
            posts={posts}
            currentYear={selectedYear || undefined}
            currentMonth={selectedMonth || undefined}
            onDateClick={handleDateClick}
          />
          <div className="archive-container">
            <div style={{ marginBottom: '1rem', fontWeight: 'bold', color: '#666', fontSize: '0.9rem' }}>ARCHIVE</div>
            {years.map(year => (
              <div key={year} className="year-group">
                <div
                  className={`year-title ${expandedYear === year ? 'active' : ''}`}
                  onClick={() => handleYearClick(year)}
                  style={{
                    color: selectedYear === year ? '#0070f3' : undefined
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
          </div>
        </aside>

        <main className="post-feed">
          {Object.entries(groupedPosts).map(([date, groupPosts]) => (
            <div key={date} className="feed-date-group">
              <div className="feed-date-header" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <h2 id={`date-${date.split('(')[0]}`} style={{ margin: 0, padding: 0, border: 'none', fontSize: '1.5rem' }}>{date}</h2>
                <Link 
                  to={`/day/${date.split('(')[0].split('-').slice(1).join('-')}`} 
                  style={{ fontSize: '0.9rem', color: '#0070f3', textDecoration: 'none', fontWeight: 500, padding: '0.25rem 0.5rem', border: '1px solid #0070f3', borderRadius: '4px' }}
                >
                  すべての年の同日ツイート
                </Link>
              </div>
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
            <div style={{ color: '#888', padding: '2rem', textAlign: 'center' }}>No posts found matching filter.</div>
          )}
        </main>
      </div>
    </>
  );
}

function App() {
  const [posts, setPosts] = useState<BskyPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [getBlob, setGetBlob] = useState<((cid: string) => Promise<Uint8Array | null>) | null>(null);
  const [userHandle, setUserHandle] = useState<string>('');

  const location = useLocation();

  useEffect(() => {
    async function loadData() {
      try {
        const response = await fetch('/repo.car');
        if (!response.ok) {
          throw new Error('Failed to load repo.car');
        }
        const buffer = await response.arrayBuffer();
        const { posts: parsedPosts, getBlob: blobGetter, handle } = await parseCarFile(buffer);
        setPosts(parsedPosts);
        setGetBlob(() => blobGetter);
        setUserHandle(handle || 'user.bsky.social'); // Fallback if handle is not found
        setLoading(false);
      } catch (err) {
        console.error(err);
        setError('Failed to load or parse CAR file. Ensure repo.car is in the public folder.');
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) return <div className="loading">Loading Bluesky Archive...</div>;
  if (error) return <div className="loading" style={{ color: 'red' }}>{error}</div>;

  return (
    <div className="app-container">
      <header className="header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem 2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <img src="/favicon.png" alt="Logo" style={{ width: '32px', height: '32px' }} />
          <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Bluesky Archive Viewer</h1>
        </div>
        <nav style={{ display: 'flex', gap: '1rem' }}>
          <Link
            to="/"
            style={{
              textDecoration: 'none',
              color: location.pathname === '/' || location.pathname.startsWith('/2') ? '#0070f3' : '#333',
              fontWeight: 500
            }}
          >
            Feed
          </Link>
          <Link
            to="/analysis"
            style={{
              textDecoration: 'none',
              color: location.pathname === '/analysis' ? '#0070f3' : '#333',
              fontWeight: 500
            }}
          >
            Analysis
          </Link>
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<Viewer posts={posts} getBlob={getBlob} userHandle={userHandle} />} />
        <Route path="/analysis" element={<Analysis posts={posts} getBlob={getBlob} userHandle={userHandle} />} />
        <Route path="/:year" element={<Viewer posts={posts} getBlob={getBlob} userHandle={userHandle} />} />
        <Route path="/:year/:month" element={<Viewer posts={posts} getBlob={getBlob} userHandle={userHandle} />} />
        <Route path="/day/:monthDay" element={<DayViewer posts={posts} getBlob={getBlob} userHandle={userHandle} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
}

export default App;
