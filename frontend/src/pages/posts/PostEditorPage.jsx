import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import apiClient from "../../api/client";

function PostEditorPage({ mode }) {
  const navigate = useNavigate();
  const { postId } = useParams();
  const [title, setTitle] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const editorInstanceRef = useRef(null);
  const initialContentRef = useRef(null);

  useEffect(() => {
    async function loadPost() {
      if (mode !== "edit" || !postId) {
        return;
      }

      try {
        const response = await apiClient.get(`/posts/${postId}`);
        const post = response.data.post;
        setTitle(post.title || "");
        setTagsInput(Array.isArray(post.tags) ? post.tags.join(", ") : "");
        initialContentRef.current = post.content || null;
      } catch {
        setError("Failed to load post");
      } finally {
        setLoading(false);
      }
    }

    loadPost();
  }, [mode, postId]);

  useEffect(() => {
    let editorInstance;

    async function initEditor() {
      const module = await import("@editorjs/editorjs");
      const EditorJS = module.default || module;

      editorInstance = new EditorJS({
        holder: "editor-root",
        placeholder: "Write your story...",
        data: initialContentRef.current || undefined,
      });

      editorInstanceRef.current = editorInstance;
    }

    initEditor();

    return () => {
      if (editorInstance) {
        editorInstance.destroy();
      }
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      const editor = editorInstanceRef.current;

      if (!editor) {
        throw new Error("Editor is not ready");
      }

      const content = await editor.save();

      const tags =
        tagsInput
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean) || [];

      const payload = {
        title: title.trim(),
        content,
        tags,
      };

      if (!payload.title) {
        setError("Title is required");
        setSaving(false);
        return;
      }

      if (mode === "edit" && postId) {
        await apiClient.put(`/posts/${postId}`, payload);
      } else {
        const response = await apiClient.post("/posts", payload);
        navigate(`/posts/${response.data.post.id}`);
        return;
      }

      navigate(`/posts/${postId}`);
    } catch {
      setError("Failed to save post. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="flex-between page-header">
        <div>
          <p className="page-label">
            {mode === "edit" ? "Update" : "New"}
          </p>
          <h1 className="page-title">
            {mode === "edit" ? "Edit your story" : "Write a new story"}
          </h1>
        </div>
      </div>
      {loading ? (
        <div style={{ opacity: 0.5 }}>Loading...</div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <input
            type="text"
            placeholder="Post title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            style={{ 
              fontSize: '2rem', 
              fontWeight: 600, 
              color: '#0f172a', 
              width: '100%', 
              border: 'none', 
              outline: 'none',
              background: 'transparent'
            }}
          />
          <input
            type="text"
            placeholder="Tags, separated by commas"
            value={tagsInput}
            onChange={(event) => setTagsInput(event.target.value)}
            style={{ 
              width: '100%', 
              padding: '0.75rem', 
              borderRadius: '0.5rem', 
              border: '1px solid #cbd5e1', 
              fontSize: '0.9rem' 
            }}
          />
          <div style={{ 
            borderRadius: '0.5rem', 
            border: '1px solid #e2e8f0', 
            padding: '1rem', 
            minHeight: '300px',
            backgroundColor: '#f8fafc' 
          }}>
            <div
              id="editor-root"
              className="cursor-text"
              style={{ color: '#334155' }}
            />
          </div>
          {error && (
            <p className="text-sm text-rose-400" role="alert">
              {error}
            </p>
          )}
          <div className="flex-between" style={{ justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={() => navigate(-1)}
              style={{ 
                padding: '0.5rem 1rem', 
                borderRadius: '9999px', 
                border: '1px solid #cbd5e1', 
                background: 'white', 
                color: '#64748b', 
                cursor: 'pointer',
                fontWeight: 500,
                fontSize: '0.875rem'
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="button"
              style={{ 
                backgroundColor: '#10b981', 
                color: '#fff', 
                padding: '0.5rem 1rem', 
                borderRadius: '9999px',
                fontSize: '0.875rem',
                fontWeight: 600,
                cursor: 'pointer',
                border: 'none',
                opacity: saving ? 0.7 : 1
              }}
            >
              {saving
                ? mode === "edit"
                  ? "Updating..."
                  : "Publishing..."
                : mode === "edit"
                ? "Update story"
                : "Publish story"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default PostEditorPage;
