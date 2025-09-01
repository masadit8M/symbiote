import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

type Profile = {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
};

type ChatListItem = {
  partner_id: string;
  profile: Profile;
  last_message: string;
  last_time: string;
};

export default function ChatList({ selectedPartner, onSelect }: {
  selectedPartner: string | null;
  onSelect: (partnerId: string) => void;
}) {
  const { user } = useAuth();
  const [chats, setChats] = useState<ChatListItem[]>([]);
  const [extraPartner, setExtraPartner] = useState<Profile | null>(null);

  useEffect(() => {
    if (!user) return;
    const fetchChats = async () => {
      const { data: messages } = await supabase
        .from('private_messages')
        .select('*')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order('created_at', { ascending: false });
      let chatMap: Record<string, ChatListItem> = {};
      console.log('Fetched messages:', messages);
      if (messages && messages.length > 0) {
        for (const msg of messages) {
          // Only show the other user as the chat partner
          const partner_id = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
          if (partner_id === user.id) continue; // skip self
          // Always keep the most recent message for each partner
          if (!chatMap[partner_id] || new Date(msg.created_at) > new Date(chatMap[partner_id].last_time)) {
            chatMap[partner_id] = {
              partner_id,
              profile: { user_id: partner_id, full_name: partner_id, avatar_url: null },
              last_message: msg.content,
              last_time: msg.created_at,
            };
          }
        }
        console.log('Built chatMap:', chatMap);
        const partnerIds = Object.keys(chatMap);
        if (partnerIds.length > 0) {
          const { data: profiles } = await supabase
            .from('profiles')
            .select('user_id, full_name, avatar_url')
            .in('user_id', partnerIds);
          if (profiles) {
            for (const p of profiles) {
              if (chatMap[p.user_id]) {
                chatMap[p.user_id].profile = p;
              }
            }
          }
        }
        // Sort by last_time descending (most recent first)
        const chatList = Object.values(chatMap).sort((a, b) => new Date(b.last_time).getTime() - new Date(a.last_time).getTime());
        console.log('Final chat list:', chatList);
        setChats(chatList);
      } else {
        // No chats available
        setChats([]);
      }
    };
    fetchChats();
  }, [user]);

  // Only add extraPartner if it is not already in the chat list
  useEffect(() => {
    if (
      selectedPartner &&
      chats.length > 0 &&
      !chats.some(chat => chat.partner_id === selectedPartner)
    ) {
      supabase
        .from('profiles')
        .select('user_id, full_name, avatar_url')
        .eq('user_id', selectedPartner)
        .single()
        .then(({ data, error }) => {
          if (data) {
            setExtraPartner(data);
          } else {
            setExtraPartner(null);
          }
        });
    } else {
      setExtraPartner(null);
    }
  }, [selectedPartner, chats]);

  // Combine chats and extraPartner for display, but never remove old partners
  const displayChats = extraPartner && selectedPartner && !chats.some(chat => chat.partner_id === selectedPartner)
    ? [
        ...chats,
        {
          partner_id: extraPartner.user_id,
          profile: extraPartner,
          last_message: '',
          last_time: '',
        },
      ]
    : chats;

  return (
    <div className="w-72 border-r h-full overflow-y-auto bg-white">
      <div className="p-4 font-bold text-lg border-b">Chats</div>
      {displayChats.length === 0 && (
        <div className="p-4 text-muted-foreground">No chats yet</div>
      )}
      {displayChats.map(chat => (
        <div
          key={chat.partner_id}
          className={`flex items-center gap-3 p-3 cursor-pointer hover:bg-blue-50 ${selectedPartner === chat.partner_id ? 'bg-blue-100' : ''}`}
          onClick={() => onSelect(chat.partner_id)}
        >
          <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center text-lg font-bold">
            {chat.profile.avatar_url
              ? <img src={chat.profile.avatar_url} alt={chat.profile.full_name} className="h-10 w-10 rounded-full" />
              : chat.profile.full_name[0]}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold truncate">{chat.profile.full_name}</div>
            <div className="text-xs text-muted-foreground truncate">{chat.last_message}</div>
          </div>
          <div className="text-xs text-muted-foreground">{chat.last_time && new Date(chat.last_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
        </div>
      ))}
    </div>
  );
} 