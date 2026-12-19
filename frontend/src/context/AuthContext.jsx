import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { apiFetch, getToken, setToken, SOCKET_URL } from '../api/client';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  async function refreshUser() {
    if (!getToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch('/auth/me');
      setUser(res.data);
    } catch {
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshUser();
  }, []);

  // Global real-time Socket.IO listener for notifications & live page updates
  useEffect(() => {
    if (!user?.id || !getToken()) return undefined;
    const socket = io(SOCKET_URL, {
      auth: { token: getToken() },
      transports: ['websocket', 'polling'],
    });

    socket.on('notification:new', (notif) => {
      showToast(`${notif.title}: ${notif.message}`, 'info');
      window.dispatchEvent(new CustomEvent('marketsphere:notification', { detail: notif }));
    });

    socket.on('data:refresh', (payload) => {
      window.dispatchEvent(new CustomEvent('marketsphere:live-update', { detail: payload }));
    });

    return () => socket.disconnect();
  }, [user?.id, showToast]);

  async function login(email, password) {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }

  async function register(payload) {
    const res = await apiFetch('/auth/register', {
      method: 'POST',
      body: payload,
    });
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
