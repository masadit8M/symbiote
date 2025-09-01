import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, ArrowLeft, Paperclip, FileText, Image as ImageIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useUnreadMessages } from "@/hooks/useUnreadMessages";

interface Message {
  id: string;
  content: string;
  sender_id: string;
  created_at: string;
  file_url?: string | null;
  sender_profile?: {
    full_name: string;
    avatar_url: string | null;
  };
}

interface ChatProps {
  sessionId: string;
  partnerName: string;
  onBack: () => void;
}

const Chat = ({ sessionId, partnerName, onBack }: ChatProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { markAllAsRead } = useUnreadMessages();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchMessages();
    setupRealtimeSubscription();
  }, [sessionId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Mark messages as read when chat opens AND when new messages arrive
  useEffect(() => {
    if (user && sessionId) {
      console.log('Marking messages as read for session:', sessionId);
      
      // Wait a bit to ensure messages are loaded, then mark as read
      const timer = setTimeout(async () => {
        await markAllAsRead(sessionId);
        console.log('Messages marked as read');
      }, 1500);
      
      return () => clearTimeout(timer);
    }
  }, [sessionId, user, messages.length]);

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  };

  const fetchMessages = async () => {
    try {
      // Fetch messages between the current user and the partner (sessionId is partner's user_id)
      const { data: messagesData, error: messagesError } = await supabase
        .from('private_messages')
        .select('*')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${sessionId}),and(sender_id.eq.${sessionId},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: true });

      if (messagesError) throw messagesError;

      if (!messagesData || messagesData.length === 0) {
        setMessages([]);
        setLoading(false);
        return;
      }

      // Get unique sender IDs
      const senderIds = [...new Set(messagesData.map(msg => msg.sender_id))];

      // Fetch profiles for all senders
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, full_name, avatar_url')
        .in('user_id', senderIds);

      if (profilesError) throw profilesError;

      // Create profile map
      const profileMap = new Map(profilesData?.map(profile => [profile.user_id, profile]) || []);

      // Combine messages with profiles
      const messagesWithProfiles = messagesData.map(message => ({
        ...message,
        sender_profile: profileMap.get(message.sender_id) || null
      }));

      setMessages(messagesWithProfiles as Message[]);
    } catch (error) {
      console.error('Error fetching messages:', error);
      toast({
        title: "Error",
        description: "Failed to load messages",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = () => {
    const channel = supabase
      .channel('private_messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'private_messages',
          filter: `or(and(sender_id.eq.${user.id},receiver_id.eq.${sessionId}),and(sender_id.eq.${sessionId},receiver_id.eq.${user.id}))`,
        },
        async (payload) => {
          const newMessage = payload.new as {
            id: string;
            content: string;
            sender_id: string;
            receiver_id: string;
            created_at: string;
            file_url?: string;
          };
          // Fetch sender profile
          const { data: profileData } = await supabase
            .from('profiles')
            .select('user_id, full_name, avatar_url')
            .eq('user_id', newMessage.sender_id)
            .single();

          const messageWithProfile: Message = {
            id: newMessage.id,
            content: newMessage.content,
            sender_id: newMessage.sender_id,
            created_at: newMessage.created_at,
            sender_profile: profileData || null
          };

          setMessages(prev => [...prev, messageWithProfile]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select a file smaller than 10MB",
          variant: "destructive",
        });
        return;
      }
      
      // Check file type
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'];
      if (!allowedTypes.includes(file.type)) {
        toast({
          title: "Unsupported file type",
          description: "Please select an image (JPEG, PNG, GIF) or PDF file",
          variant: "destructive",
        });
        return;
      }
      
      setSelectedFile(file);
    }
  };

  const uploadFile = async (file: File): Promise<string | null> => {
    try {
      setUploading(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`; // Use user.id for storage path
      
      const { data, error } = await supabase.storage
        .from('chat-attachments')
        .upload(fileName, file);

      if (error) throw error;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('chat-attachments')
        .getPublicUrl(fileName);

      return publicUrl;
    } catch (error) {
      console.error('Error uploading file:', error);
      toast({
        title: "Upload failed",
        description: "Failed to upload file",
        variant: "destructive",
      });
      return null;
    } finally {
      setUploading(false);
    }
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!newMessage.trim() && !selectedFile) || !user) {
      console.log('Cannot send message - no content or user:', { newMessage: newMessage.trim(), selectedFile, user: user?.id });
      return;
    }

    setSending(true);
    try {
      let fileUrl = null;
      // Upload file if selected
      if (selectedFile) {
        fileUrl = await uploadFile(selectedFile);
        if (!fileUrl) {
          setSending(false);
          return;
        }
      }
      // Insert into private_messages with sender_id and receiver_id
      const { data, error } = await supabase
        .from('private_messages')
        .insert({
          sender_id: user.id,
          receiver_id: sessionId,
          content: newMessage.trim() || (selectedFile ? `Sent ${selectedFile.type.startsWith('image/') ? 'an image' : 'a file'}` : ''),
          file_url: fileUrl,
        })
        .select();
      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }
      setNewMessage("");
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase();
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <Card className="flex flex-col h-[600px]">
      <CardHeader className="pb-3">
        <div className="flex items-center space-x-3">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <CardTitle className="text-lg">Chat with {partnerName}</CardTitle>
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 flex flex-col p-0">
        <ScrollArea ref={scrollAreaRef} className="flex-1 p-4">
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                <p>No messages yet. Start the conversation!</p>
              </div>
            ) : (
              messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[70%] ${message.sender_id === user?.id ? 'order-2' : 'order-1'}`}>
                    <div className="flex items-start space-x-2">
                      {message.sender_id !== user?.id && (
                        <Avatar className="h-8 w-8 mt-1">
                          {message.sender_profile?.avatar_url && (
                            <AvatarImage 
                              src={message.sender_profile.avatar_url} 
                              alt={message.sender_profile.full_name || "User"}
                            />
                          )}
                          <AvatarFallback className="text-xs">
                            {getInitials(message.sender_profile?.full_name || "User")}
                          </AvatarFallback>
                        </Avatar>
                      )}
                       <div className={`rounded-lg px-3 py-2 ${
                         message.sender_id === user?.id
                           ? 'bg-primary text-primary-foreground'
                           : 'bg-muted'
                       }`}>
                         {message.file_url && (
                           <div className="mb-2">
                             {message.file_url.includes('.pdf') ? (
                               <div className="flex items-center space-x-2 p-2 border rounded border-border">
                                 <FileText className="h-4 w-4" />
                                 <a 
                                   href={message.file_url} 
                                   target="_blank" 
                                   rel="noopener noreferrer"
                                   className="text-sm hover:underline"
                                 >
                                   View PDF
                                 </a>
                               </div>
                             ) : (
                               <div className="max-w-[200px]">
                                 <img 
                                   src={message.file_url} 
                                   alt="Attachment" 
                                   className="rounded border border-border cursor-pointer hover:opacity-80"
                                   onClick={() => window.open(message.file_url, '_blank')}
                                 />
                               </div>
                             )}
                           </div>
                         )}
                         {message.content && <p className="text-sm">{message.content}</p>}
                         <p className={`text-xs mt-1 ${
                           message.sender_id === user?.id
                             ? 'text-primary-foreground/70'
                             : 'text-muted-foreground'
                         }`}>
                           {formatTime(message.created_at)}
                         </p>
                       </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
        
        <div className="p-4 border-t">
          {selectedFile && (
            <div className="mb-3 p-2 border rounded border-border bg-muted/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {selectedFile.type.startsWith('image/') ? (
                    <ImageIcon className="h-4 w-4" />
                  ) : (
                    <FileText className="h-4 w-4" />
                  )}
                  <span className="text-sm font-medium">{selectedFile.name}</span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSelectedFile(null);
                    if (fileInputRef.current) {
                      fileInputRef.current.value = '';
                    }
                  }}
                >
                  ×
                </Button>
              </div>
            </div>
          )}
          
          <form onSubmit={sendMessage} className="flex space-x-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf"
              onChange={handleFileSelect}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => fileInputRef.current?.click()}
              disabled={sending || uploading}
            >
              <Paperclip className="h-4 w-4" />
            </Button>
            <Input
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type your message..."
              disabled={sending || uploading}
              className="flex-1"
            />
            <Button type="submit" disabled={(sending || uploading) || (!newMessage.trim() && !selectedFile)}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </CardContent>
    </Card>
  );
};

export default Chat;