import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import "./index.css";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import LoginPage from "./pages/auth/LoginPage.jsx";
import RegisterPage from "./pages/auth/RegisterPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import PostListPage from "./pages/posts/PostListPage.jsx";
import PostEditorPage from "./pages/posts/PostEditorPage.jsx";
import PostDetailPage from "./pages/posts/PostDetailPage.jsx";
import ProfilePage from "./pages/profile/ProfilePage.jsx";
import BookmarksPage from "./pages/profile/BookmarksPage.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<App />}>
            <Route index element={<PostListPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="editor/new" element={<PostEditorPage mode="create" />} />
              <Route
                path="editor/:postId"
                element={<PostEditorPage mode="edit" />}
              />
              <Route path="bookmarks" element={<BookmarksPage />} />
            </Route>
            <Route path="posts/:postId" element={<PostDetailPage />} />
            <Route path="profile/:userId" element={<ProfilePage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
