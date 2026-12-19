import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { Send, X } from 'lucide-react';
import { apiFetch, getToken, SOCKET_URL } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function OrderChatDrawer({ vendorOrder, onClose }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);
  const endRef = useRef(null);

  useEffect(() => {
    if (!vendorOrder) return;

    apiFetch(`/chat/${vendorOrder.id}`)
      .then((res) => setMessages(res.data || []))
      .catch(() => {});

    const socket = io(SOCKET_URL, {
      auth: { token: getToken() },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('chat:join', { vendorOrderId: vendorOrder.id });
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on('chat:new_message', (msg) => {
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    });

    return () => {
      socket.disconnect();
    };
  }, [vendorOrder?.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function sendMessage(e) {
    e.preventDefault();
    if (!text.trim()) return;
    const payload = text.trim();
    setText('');

    if (socketRef.current && connected) {
      socketRef.current.emit('chat:send', { vendorOrderId: vendorOrder.id, message: payload });
    } else {
      const res = await apiFetch(`/chat/${vendorOrder.id}`, {
        method: 'POST',
        body: { message: payload },
      });
      setMessages((prev) => [...prev, res.data]);
    }
  }

  if (!vendorOrder) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-box"
        style={{ maxWidth: 480, display: 'flex', flexDirection: 'column', height: '75vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="card-header">
          <div>
            <h3 className="card-title">Order Support Chat</h3>
            <div style={{ fontSize: '0.8rem', color: 'var(--ink-subtle)' }}>
              {vendorOrder.sub_order_number} â€¢{' '}
              <span style={{ color: connected ? 'var(--success)' : 'var(--warning)', fontWeight: 600 }}>
                {connected ? 'Live Socket Connected' : 'REST Sync'}
              </span>
            </div>
          </div>
          <button className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            background: 'var(--bg)',
            border: '1px solid var(--border)',
            borderRadius: 10,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            marginBottom: 12,
          }}
        >
          {messages.length === 0 && (
            <div style={{ textAlign: 'center', color: 'var(--ink-subtle)', marginTop: 40, fontSize: '0.88rem' }}>
              No messages yet. Start a conversation about this order!
            </div>
          )}
          {messages.map((m) => {
            const mine = m.sender_id === user?.id;
            return (
              <div
                key={m.id}
                style={{
                  alignSelf: mine ? 'flex-end' : 'flex-start',
                  maxWidth: '80%',
                  background: mine ? 'var(--primary)' : '#fff',
                  color: mine ? '#fff' : 'var(--ink)',
                  border: mine ? 'none' : '1px solid var(--border)',
                  borderRadius: 12,
                  padding: '8px 12px',
                  fontSize: '0.88rem',
                }}
              >
                <div style={{ fontSize: '0.7rem', opacity: 0.8, marginBottom: 2, fontWeight: 600 }}>
                  {m.sender_name || m.sender_role} ({m.sender_role})
                </div>
                <div>{m.message}</div>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>

        <form onSubmit={sendMessage} style={{ display: 'flex', gap: 8 }}>
          <input
            className="input"
            placeholder="Write a message..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button className="btn btn-primary" type="submit">
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
