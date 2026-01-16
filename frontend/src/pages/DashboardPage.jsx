import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient from "../api/client";
import useAuth from "../hooks/useAuth.js";

function DashboardPage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const response = await apiClient.get("/users/me");
        setPosts(response.data.posts || []);
      } catch {
        setPosts([]);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  return (
    <div>
      <div className="flex-between page-header">
        <div>
          <p className="page-label">
            Dashboard
          </p>
          <h1 className="page-title">
            Good to see you, {user?.displayName || user?.email}
          </h1>
          <p className="page-subtitle">
            Draft, publish, and manage your stories in one place.
          </p>
        </div>
        <Link
          to="/editor/new"
          className="button"
          style={{ 
            backgroundColor: '#10b981', 
            color: '#fff', 
            padding: '0.5rem 1rem', 
            borderRadius: '9999px',
            fontSize: '0.875rem',
            fontWeight: 600,
            display: 'inline-block'
          }}
        >
          Write a story
        </Link>
      </div>
      <section className="content-card">
        {loading ? (
          <div style={{ opacity: 0.5 }}>Loading...</div>
        ) : posts.length === 0 ? (
          <p className="empty-state">
            You haven&apos;t published any stories yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-800">
            {posts.map((post) => (
              <li key={post.id} className="list-item">
                <Link
                  to={`/posts/${post.id}`}
                  style={{ display: 'block' }}
                >
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#0f172a' }}>{post.title}</h3>
                  <p style={{ fontSize: '0.85rem', color: '#64748b', marginTop: '0.25rem' }}>
                    Published on {new Date(post.createdAt._seconds * 1000).toLocaleDateString()}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default DashboardPage;
