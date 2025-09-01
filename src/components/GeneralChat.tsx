import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import type { Database } from '@/integrations/supabase/types';

type GeneralChatMessage = Database['public']['Tables']['general_chat_messages']['Row'];
type Profile = {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
};

export default function GeneralChat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<(GeneralChatMessage & { sender_profile?: Profile })[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Fetch messages and sender profiles
    const fetchMessages = async () => {
      setLoading(true);
      const { data: msgs } = await supabase
        .from('general_chat_messages')
        .select('*')
        .order('created_at', { ascending: true });
      const messages = msgs || [];
      // Get unique sender IDs
      const senderIds = Array.from(new Set(messages.map(m => m.sender_id)));
      // Fetch profiles
      let profileMap: Record<string, Profile> = {};
      if (senderIds.length > 0) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('user_id, full_name, avatar_url')
          .in('user_id', senderIds);
        if (profileData) {
          profileMap = Object.fromEntries(profileData.map((p: Profile) => [p.user_id, p]));
          setProfiles(profileMap);
        }
      }
      // Attach profile to each message
      setMessages(messages.map(m => ({ ...m, sender_profile: profileMap[m.sender_id] })));
      setLoading(false);
    };
    fetchMessages();
    // Subscribe to new messages
    const subscription = supabase
      .channel('public:general_chat_messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'general_chat_messages' }, async (payload) => {
        const msg = payload.new as GeneralChatMessage;
        let sender_profile = profiles[msg.sender_id];
        if (!sender_profile) {
          // Fetch profile if not already loaded
          const { data: profileData } = await supabase
            .from('profiles')
            .select('user_id, full_name, avatar_url')
            .eq('user_id', msg.sender_id)
            .single();
          if (profileData) {
            sender_profile = profileData;
            setProfiles(prev => ({ ...prev, [msg.sender_id]: profileData }));
          }
        }
        setMessages((msgs) => [...msgs, { ...msg, sender_profile }]);
      })
      .subscribe();
    return () => { supabase.removeChannel(subscription); };
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!newMessage.trim() || !user) return;
    const tempMsg: GeneralChatMessage & { sender_profile?: Profile } = {
      id: crypto.randomUUID(),
      content: newMessage,
      sender_id: user.id,
      created_at: new Date().toISOString(),
      sender_profile: profiles[user.id] || { user_id: user.id, full_name: 'You', avatar_url: null },
    };
    setMessages((msgs) => [...msgs, tempMsg]); // Optimistically add
    setNewMessage('');
    await supabase.from('general_chat_messages').insert([{ content: newMessage, sender_id: user.id }]);
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex flex-col h-[400px] border rounded-md p-4 bg-white max-w-xl mx-auto">
      <div className="flex-1 overflow-y-auto mb-4">
        {loading ? (
          <div className="text-center text-muted-foreground">Loading...</div>
        ) : (
          messages.map(msg => {
            const isMe = msg.sender_id === user?.id;
            return (
              <div key={msg.id} className={`flex mb-4 ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`rounded-lg px-3 py-2 max-w-[70%] shadow-sm border-2 ${isMe ? 'border-blue-400' : 'border-orange-400'}`}
                  style={{ wordBreak: 'break-word', background: 'white' }}
                >
                  <div className="flex items-center mb-1">
                    <span className="font-semibold text-xs mr-2">{isMe ? 'You' : (msg.sender_profile?.full_name || msg.sender_id)}</span>
                    <span className="text-[10px] text-muted-foreground">{formatTime(msg.created_at)}</span>
                  </div>
                  <div className="text-sm">{msg.content}</div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className="flex gap-2">
        <input
          className="flex-1 border rounded px-2 py-1 text-sm"
          value={newMessage}
          onChange={e => setNewMessage(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') sendMessage(); }}
          placeholder="Type a message..."
        />
        <Button onClick={sendMessage} disabled={!newMessage.trim()}>Send</Button>
      </div>
    </div>
  );
} 