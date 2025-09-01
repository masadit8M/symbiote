import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Send, 
  Paperclip, 
  Image, 
  File, 
  Video, 
  X,
  Download,
  Play,
  FileText,
  Copy,
  Gavel,
  Handshake,
  User,
  MapPin,
  Clock,
  DollarSign
} from 'lucide-react';

import { useUnreadMessages } from '@/hooks/useUnreadMessages';
import { decodeUniqueCode, isValidUniqueCode, generateUniqueCode } from '@/lib/uniqueCodeUtils';
import { useToast } from '@/hooks/use-toast';
import { formatRupiah } from '@/lib/utils';
import { EditableCard } from './EditableCard';
import { useNegotiation } from '@/hooks/useNegotiation';

type PrivateMessage = {
  id: string;
  content: string;
  sender_id: string;
  receiver_id: string;
  created_at: string;
  read_at: string | null;
};

type Profile = {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
};

type Attachment = {
  id: string;
  name: string;
  type: 'image' | 'file' | 'video';
  url: string;
  size: number;
  duration?: number; // for videos
  thumbnail?: string; // for videos
};

type MessageWithAttachments = PrivateMessage & { 
  sender_profile?: Profile;
  attachments?: Attachment[];
  message_type?: string;
  bid_data?: any;
};

interface PrivateChatProps {
  partnerId: string;
  initialUniqueCode?: string | null;
}

// File size limits (in bytes)
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB
const MAX_VIDEO_DURATION = 300; // 5 minutes in seconds

// Supported file types
const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
const SUPPORTED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/ogg', 'video/avi'];
const SUPPORTED_FILE_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'application/zip',
  'application/x-rar-compressed'
];

export default function PrivateChat({ partnerId, initialUniqueCode }: PrivateChatProps) {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { markAllAsReadWithPartner } = useUnreadMessages();
  const { toast } = useToast();
  const { submitBid, acceptDeal, completeDeal, getCardByUniqueCode } = useNegotiation();
  const [messages, setMessages] = useState<MessageWithAttachments[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentCard, setCurrentCard] = useState<any>(null);
  const [isBiddingMode, setIsBiddingMode] = useState(false);
  const [sending, setSending] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [partnerProfile, setPartnerProfile] = useState<Profile | null>(null);
  const [uniqueCode, setUniqueCode] = useState(initialUniqueCode || '');
  const [postDetails, setPostDetails] = useState<any>(null);
  const [showUniqueCodeInput, setShowUniqueCodeInput] = useState(false);
  const [showBidForm, setShowBidForm] = useState(false);
  const [bidAmount, setBidAmount] = useState('');
  const [bidPriceType, setBidPriceType] = useState('hourly');
  const [bidCount, setBidCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user || !partnerId) return;
    
    // Mark all messages from this partner as read when opening the chat
    markAllAsReadWithPartner(partnerId);

    // Check if we're in bidding mode based on URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const type = urlParams.get('type');
    if (type === 'bid') {
      setIsBiddingMode(true);
    }
    
    // Fetch partner profile
    const fetchPartnerProfile = async () => {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('user_id, full_name, avatar_url')
        .eq('user_id', partnerId)
        .single();
      if (profileData) {
        setPartnerProfile(profileData);
      }
    };
    fetchPartnerProfile();

    // Auto-load unique code if provided
    if (initialUniqueCode && initialUniqueCode.trim()) {
      setUniqueCode(initialUniqueCode);
      // Auto-paste the code after a short delay
      setTimeout(() => {
        const decoded = decodeUniqueCode(initialUniqueCode.trim());
        if (decoded) {
          setPostDetails(decoded);
          
          console.log('Post details loaded:', decoded);
          
          // If in bidding mode, create a card for negotiation
          if (isBiddingMode) {
            const cardData = {
              uniqueCode: initialUniqueCode.trim(),
              userName: decoded.userName,
              userAvatar: '',
              subject: decoded.subject,
              description: decoded.description,
              location: decoded.location,
              price: decoded.price || 0,
              priceType: decoded.priceType || 'hourly',
              timestamp: new Date().toISOString(),
              status: 'active' as const
            };
            setCurrentCard(cardData);
          }
          
          toast({
            title: "Post Details Loaded",
            description: "Post details have been automatically loaded from the unique code.",
          });
        } else {
          console.error('Failed to decode unique code:', initialUniqueCode);
        }
      }, 500);
    }

    const fetchMessages = async () => {
      setLoading(true);
      
      try {
        // Only fetch regular messages (not bid messages) from database
        const { data: msgs, error } = await supabase
          .from('messages')
          .select('*')
          .or(`sender_id.eq.${user.id},sender_id.eq.${partnerId}`)
          .order('created_at', { ascending: true });
        
        if (error) {
          console.error('Error fetching messages:', error);
          setLoading(false);
          return;
        }
        
        // Filter messages to only show regular messages between current user and partner
        const filteredMessages = msgs?.filter(msg => {
          // Only include regular messages, not bid messages
          return !msg.content.startsWith('[BID]') && 
                 ((msg.sender_id === user.id && msg.receiver_id === partnerId) ||
                  (msg.sender_id === partnerId && msg.receiver_id === user.id));
        }) || [];
        
        // Get bid messages from localStorage (NO DATABASE)
        const bidMessages = JSON.parse(localStorage.getItem('bidMessages') || '[]');
        const relevantBids = bidMessages.filter((bid: any) => 
          (bid.sender_id === user.id && bid.receiver_id === partnerId) ||
          (bid.sender_id === partnerId && bid.receiver_id === user.id)
        );
        
        // Combine regular messages and bid messages
        const allMessages = [...filteredMessages, ...relevantBids];
        
        // Get profiles for regular messages only
        const senderIds = Array.from(new Set(filteredMessages.map(m => m.sender_id)));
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
        
        // Combine messages with profiles
        const messagesWithProfiles = allMessages.map(m => {
          if (m.sender_profile) {
            // This is a bid message from localStorage
            return m;
          } else {
            // This is a regular message from database
            return { ...m, sender_profile: profileMap[m.sender_id] };
          }
        });
        
        setMessages(messagesWithProfiles);
      } catch (error) {
        console.error('Error in fetchMessages:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchMessages();
    
    const subscription = supabase
      .channel('public:messages')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, async (payload) => {
        const msg = payload.new as PrivateMessage;
        
        // Only handle regular messages (not bid messages)
        if (!msg.content.startsWith('[BID]') && 
            ((msg.sender_id === user.id && msg.receiver_id === partnerId) ||
             (msg.sender_id === partnerId && msg.receiver_id === user.id))) {
          
          let sender_profile = profiles[msg.sender_id];
          if (!sender_profile) {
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
        }
      })
      .subscribe();
    
    return () => { supabase.removeChannel(subscription); };
  }, [user, partnerId]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const validateFile = (file: File): { valid: boolean; error?: string } => {
    // Check file size
    if (SUPPORTED_IMAGE_TYPES.includes(file.type) && file.size > MAX_IMAGE_SIZE) {
      return { valid: false, error: `Image size must be less than ${formatFileSize(MAX_IMAGE_SIZE)}` };
    }
    if (SUPPORTED_VIDEO_TYPES.includes(file.type) && file.size > MAX_VIDEO_SIZE) {
      return { valid: false, error: `Video size must be less than ${formatFileSize(MAX_VIDEO_SIZE)}` };
    }
    if (SUPPORTED_FILE_TYPES.includes(file.type) && file.size > MAX_FILE_SIZE) {
      return { valid: false, error: `File size must be less than ${formatFileSize(MAX_FILE_SIZE)}` };
    }

    // Check if file type is supported
    if (![...SUPPORTED_IMAGE_TYPES, ...SUPPORTED_VIDEO_TYPES, ...SUPPORTED_FILE_TYPES].includes(file.type)) {
      return { valid: false, error: 'File type not supported' };
    }

    return { valid: true };
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    
    for (const file of files) {
      const validation = validateFile(file);
      if (!validation.valid) {
        alert(validation.error);
        return;
      }
    }
    
    setSelectedFiles(prev => [...prev, ...files]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const getFileType = (file: File): 'image' | 'file' | 'video' => {
    if (SUPPORTED_IMAGE_TYPES.includes(file.type)) return 'image';
    if (SUPPORTED_VIDEO_TYPES.includes(file.type)) return 'video';
    return 'file';
  };

  const getFileIcon = (file: File) => {
    const type = getFileType(file);
    switch (type) {
      case 'image': return <Image className="h-4 w-4" />;
      case 'video': return <Video className="h-4 w-4" />;
      case 'file': return <File className="h-4 w-4" />;
    }
  };

  const sendMessage = async () => {
    if ((!newMessage.trim() && selectedFiles.length === 0) || !user || sending) return;
    
    setSending(true);
    
    try {
      // Upload files if any
      const uploadedAttachments: Attachment[] = [];
      
      for (const file of selectedFiles) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        
        const { data, error } = await supabase.storage
          .from('chat-attachments')
          .upload(fileName, file);
        
        if (error) {
          console.error('Error uploading file:', error);
          continue;
        }
        
        const { data: { publicUrl } } = supabase.storage
          .from('chat-attachments')
          .getPublicUrl(fileName);
        
        uploadedAttachments.push({
          id: data.path,
          name: file.name,
          type: getFileType(file),
          url: publicUrl,
          size: file.size,
        });
      }
      
      // Create message object
      const messageData = {
        content: newMessage.trim() || '',
        sender_id: user.id,
        session_id: null, // Use null for direct messages
        attachments: uploadedAttachments.length > 0 ? uploadedAttachments : undefined,
      };
      
      // Add temporary message to UI
      const tempMsg: MessageWithAttachments = {
        id: crypto.randomUUID(),
        content: messageData.content,
        sender_id: user.id,
        receiver_id: partnerId, // Keep this for UI purposes
        created_at: new Date().toISOString(),
        read_at: null,
        sender_profile: profiles[user.id] || { user_id: user.id, full_name: 'You', avatar_url: null },
        attachments: uploadedAttachments,
      };
      
      setMessages((msgs) => [...msgs, tempMsg]);
      setNewMessage('');
      setSelectedFiles([]);
      
      // Send to database
      await supabase.from('messages').insert([{
        ...messageData,
        session_id: null // Use null for direct messages
      }]);
      
    } catch (error) {
      console.error('Error sending message:', error);
      alert('Failed to send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  const renderAttachment = (attachment: Attachment) => {
    switch (attachment.type) {
      case 'image':
        return (
          <div className="relative group">
            <img 
              src={attachment.url} 
              alt={attachment.name}
              className="max-w-xs max-h-48 rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => window.open(attachment.url, '_blank')}
            />
            <div className="absolute top-2 right-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
              {formatFileSize(attachment.size)}
            </div>
          </div>
        );
      
      case 'video':
        return (
          <div className="relative group">
            <video 
              src={attachment.url} 
              controls
              className="max-w-xs max-h-48 rounded-lg"
              preload="metadata"
            />
            <div className="absolute top-2 right-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
              {attachment.duration ? formatDuration(attachment.duration) : formatFileSize(attachment.size)}
            </div>
          </div>
        );
      
      case 'file':
        return (
          <div className="flex items-center space-x-2 p-3 bg-gray-50 rounded-lg border max-w-xs">
            <FileText className="h-8 w-8 text-blue-500" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{attachment.name}</p>
              <p className="text-xs text-gray-500">{formatFileSize(attachment.size)}</p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => window.open(attachment.url, '_blank')}
            >
              <Download className="h-4 w-4" />
            </Button>
          </div>
        );
    }
  };

  const handlePasteUniqueCode = () => {
    if (!uniqueCode.trim()) {
      toast({
        title: "Error",
        description: "Please enter a unique code",
        variant: "destructive",
      });
      return;
    }

    if (!isValidUniqueCode(uniqueCode.trim())) {
      toast({
        title: "Error",
        description: "Invalid unique code format",
        variant: "destructive",
      });
      return;
    }

    console.log('🔍 Attempting to decode unique code:', uniqueCode.trim());
    const decoded = decodeUniqueCode(uniqueCode.trim());
    console.log('🔍 Decoded result:', decoded);
    
    if (decoded) {
      setPostDetails(decoded);
      setShowUniqueCodeInput(false);
      toast({
        title: "Success",
        description: "Post details loaded successfully",
      });
    } else {
      setPostDetails(null);
      toast({
        title: "Error",
        description: "Failed to decode unique code",
        variant: "destructive",
      });
    }
  };

  const formatPricing = (type: string, amount: number | null) => {
    if (!amount) return "Contact for price information";
    const pricingTypes = [
      { value: "free", label: "Free", suffix: "" },
      { value: "hourly", label: "Per Hour", suffix: "/hour" },
      { value: "daily", label: "Per Day", suffix: "/day" },
      { value: "weekly", label: "Per Week", suffix: "/week" },
      { value: "monthly", label: "Per Month", suffix: "/month" },
      { value: "per_event", label: "Per Event", suffix: "/event" },
      { value: "per_session", label: "Per Session", suffix: "/session" },
      { value: "per_activity", label: "Per Activity", suffix: "/activity" },
      { value: "voluntary", label: "Voluntary Contribution", suffix: "" },
      { value: "fixed", label: "Fixed Price", suffix: "" },
    ];
    const typeObj = pricingTypes.find(t => t.value === type);
    return `${formatRupiah(amount)}${typeObj ? typeObj.suffix : ''}`;
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase();
  };

  const handleMakeBid = (postDetails: any) => {
    if (!postDetails) {
      toast({
        title: "Error",
        description: "No post details available for bidding",
        variant: "destructive",
      });
      return;
    }

    // Set initial bid amount to original price
    setBidAmount(postDetails.price?.toString() || '');
    setBidPriceType(postDetails.priceType || 'hourly');
    setShowBidForm(true);
  };

  const handleMakeDeal = (postDetails: any) => {
    if (!postDetails) {
      toast({
        title: "Error",
        description: "No post details available for deal",
        variant: "destructive",
      });
      return;
    }

    // Create a deal message
    const dealMessage = `I would like to make a deal for your ${postDetails.subject} service at ${formatPricing(postDetails.priceType, postDetails.price)}. Please confirm if this works for you.`;
    
    // Add the deal message to the chat
    setNewMessage(dealMessage);
    
    toast({
      title: "Deal Initiated",
      description: "Deal message prepared. You can modify it before sending.",
    });
  };

  const handleSubmitBid = async () => {
    if (!bidAmount || !postDetails) {
      toast({
        title: "Error",
        description: "Please enter a valid bid amount",
        variant: "destructive",
      });
      return;
    }

    if (bidCount >= 3) {
      toast({
        title: "Error",
        description: "You have already made 3 bids for this post. Maximum bids reached.",
        variant: "destructive",
      });
      return;
    }

    const bidValue = parseFloat(bidAmount);

    if (bidValue <= 0) {
      toast({
        title: "Error",
        description: "Bid amount must be greater than 0",
        variant: "destructive",
      });
      return;
    }

    try {
      // Generate unique code for this bid
      const bidUniqueCode = generateUniqueCode({
        type: 'helper', // Use helper type for bid
        userId: user?.id || '',
        subject: postDetails.subject,
        description: `Bid for ${postDetails.subject}`,
        location: postDetails.location,
        price: bidValue,
        priceType: bidPriceType,
        userName: profile?.full_name || 'Unknown User',
      });

      // Create bid message with special format
      const formattedBid = formatPricing(bidPriceType, bidValue);
      const bidMessage = `[BID] ${formattedBid} for ${postDetails.subject} - Code: ${bidUniqueCode}`;
      
           // Send the bid message directly to the post owner (not to current chat)
     await sendBidMessage(postDetails.userId, bidMessage, bidUniqueCode, {
       type: 'bid',
       amount: bidValue,
       priceType: bidPriceType,
       subject: postDetails.subject,
       description: postDetails.description,
       location: postDetails.location,
       fromUser: profile?.full_name || 'Unknown User',
       fromUserId: user?.id || '',
     });
      
      // Increment bid count
      setBidCount(prev => prev + 1);
      
      // Close the bid form
      setShowBidForm(false);
      setBidAmount('');
      
      toast({
        title: "Bid Sent",
        description: `Your bid has been sent to ${postDetails.userName}. You have ${3 - bidCount - 1} bids remaining.`,
      });
    } catch (error) {
      console.error('Error sending bid:', error);
      toast({
        title: "Error",
        description: "Failed to send bid. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleCancelBid = () => {
    setShowBidForm(false);
    setBidAmount('');
  };

  const handleCounterBid = (bidData: any) => {
    // Set up counter bid form
    setBidAmount(bidData.amount.toString());
    setBidPriceType(bidData.priceType);
    setShowBidForm(true);
    
    // Store the original bid data for reference
    setPostDetails({
      ...postDetails,
      userId: bidData.fromUserId,
      userName: bidData.fromUser,
      subject: bidData.subject,
      price: bidData.amount,
      priceType: bidData.priceType,
    });
  };

  const handleAcceptBid = async (bidData: any) => {
    try {
      // Create payment card message
      const paymentCardMessage = `[PAYMENT CARD] Deal accepted for ${formatPricing(bidData.priceType, bidData.amount)} - Code: ${bidData.uniqueCode || 'N/A'}`;
      
      await sendBidMessage(bidData.fromUserId, paymentCardMessage, bidData.uniqueCode || 'N/A', {
        type: 'payment_card',
        amount: bidData.amount,
        priceType: bidData.priceType,
        subject: bidData.subject,
        fromUser: profile?.full_name || 'Unknown User',
        fromUserId: user?.id || '',
        status: 'accepted'
      });

      // Create pending transaction
      const pendingDeal = {
        id: Date.now().toString(),
        uniqueCode: bidData.uniqueCode || 'N/A',
        bidderName: bidData.fromUser,
        bidderId: bidData.fromUserId,
        amount: bidData.amount,
        priceType: bidData.priceType,
        originalPrice: bidData.originalPrice || 200000,
        originalPriceType: bidData.originalPriceType || 'hourly',
        subject: bidData.subject,
        description: bidData.description || 'ekonomi pancasila',
        acceptedAt: new Date().toISOString(),
        status: 'pending'
      };

      // Store in localStorage
      const existingDeals = JSON.parse(localStorage.getItem('acceptedDeals') || '[]');
      existingDeals.push(pendingDeal);
      localStorage.setItem('acceptedDeals', JSON.stringify(existingDeals));

      // Update timeline post status to "MEET DEMAND"
      const timelinePosts = JSON.parse(localStorage.getItem('timelinePosts') || '[]');
      const updatedPosts = timelinePosts.map((post: any) => {
        if (post.uniqueCode === bidData.uniqueCode) {
          return { ...post, status: 'MEET DEMAND' };
        }
        return post;
      });
      localStorage.setItem('timelinePosts', JSON.stringify(updatedPosts));

      toast({
        title: "Deal Accepted",
        description: "Payment card has been sent to the bidder. They can now create payment.",
      });
    } catch (error) {
      console.error('Error accepting bid:', error);
      toast({
        title: "Error",
        description: "Failed to accept bid. Please try again.",
        variant: "destructive",
      });
    }
  };

  const sendBidMessage = async (toUserId: string, message: string, uniqueCode: string, bidData: any) => {
    try {
      // Create a simple text-based bid message
      const bidMessageContent = `[BID] ${message} - Code: ${uniqueCode}`;

      // Store bid in local storage for now (avoids database issues)
      const bidInfo = {
        id: crypto.randomUUID(),
        sender_id: user?.id || '',
        receiver_id: toUserId,
        content: bidMessageContent,
        bidData: bidData,
        uniqueCode: uniqueCode,
        created_at: new Date().toISOString(),
        read_at: null,
        sender_profile: profiles[user?.id || ''] || { user_id: user?.id || '', full_name: 'You', avatar_url: null }
      };

      // Store in localStorage
      const existingBids = JSON.parse(localStorage.getItem('bidMessages') || '[]');
      existingBids.push(bidInfo);
      localStorage.setItem('bidMessages', JSON.stringify(existingBids));

      // Add to local state for immediate display
      setMessages(prev => [...prev, bidInfo as unknown as MessageWithAttachments]);
      
      console.log('Bid message stored locally:', bidInfo);
      
    } catch (error) {
      console.error('Error in sendBidMessage:', error);
      throw error;
    }
  };

  if (!partnerProfile) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-muted-foreground">Loading chat...</div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full">
      {/* Chat Header */}
      <div className="flex items-center space-x-3 p-4 border-b bg-white">
        <Avatar className="h-10 w-10">
          <AvatarImage src={partnerProfile?.avatar_url || undefined} />
          <AvatarFallback>
            {partnerProfile?.full_name?.charAt(0)?.toUpperCase() || 'U'}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <h3 className="font-semibold">{partnerProfile?.full_name}</h3>
          <p className="text-sm text-muted-foreground">Online</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowUniqueCodeInput(!showUniqueCodeInput)}
          className="mr-2"
        >
          <Copy className="h-4 w-4 mr-1" />
          Paste Code
        </Button>
        <button 
          className="text-blue-600 hover:text-blue-800 hover:underline text-sm font-medium"
          onClick={() => window.history.back()}
        >
          Back to Dashboard
        </button>
      </div>

      {/* Editable Card for Bidding */}
      {isBiddingMode && currentCard && (
        <div className="p-4 border-b bg-gray-50">
          <EditableCard
            postData={currentCard}
            isEditable={true}
            onBidSubmit={async (bidData) => {
              const result = await submitBid(currentCard.uniqueCode, {
                amount: bidData.amount,
                priceType: bidData.priceType
              });
              if (result) {
                // Update the card with new bid
                setCurrentCard(prev => ({
                  ...prev,
                  status: 'negotiating',
                  price: bidData.amount,
                  priceType: bidData.priceType
                }));
              }
            }}
            onDealAccept={async (dealData) => {
              const result = await acceptDeal(currentCard.uniqueCode, {
                uniqueCode: dealData.uniqueCode,
                amount: dealData.finalAmount,
                priceType: dealData.finalPriceType,
                bidderId: user?.id || '',
                bidderName: profile?.full_name || 'Unknown User',
                timestamp: new Date().toISOString(),
                status: 'accepted' as const
              });
              if (result) {
                // Update card status to deal
                setCurrentCard(prev => ({
                  ...prev,
                  status: 'deal',
                  price: dealData.finalAmount,
                  priceType: dealData.finalPriceType
                }));
              }
            }}
            currentUserId={user?.id}
            isOwner={false}
          />
        </div>
      )}

      {/* Unique Code Input */}
      {showUniqueCodeInput && (
        <div className="p-4 border-b bg-gray-50">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Paste Unique Code</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex space-x-2">
                <Input
                  placeholder="Enter unique code..."
                  value={uniqueCode}
                  onChange={(e) => setUniqueCode(e.target.value.toUpperCase())}
                  className="flex-1"
                />
                <Button onClick={handlePasteUniqueCode} size="sm">
                  <Copy className="h-4 w-4 mr-1" />
                  Load
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Paste a unique code from a timeline post to display post details
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Post Details Display */}
      {postDetails && (
        <div className="p-4 border-b bg-blue-50">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Post Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* User Info */}
              <div className="flex items-center space-x-3">
                <Avatar className="h-8 w-8">
                  <AvatarFallback>
                    {getInitials(postDetails.userName)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="font-semibold text-sm">{postDetails.userName}</div>
                  <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                    <div className="flex items-center">
                      <Clock className="h-3 w-3 mr-1" />
                      {new Date(postDetails.timestamp).toLocaleDateString('en-US', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false
                      })}
                    </div>
                    <div className="flex items-center">
                      <MapPin className="h-3 w-3 mr-1" />
                      {postDetails.location}
                    </div>
                  </div>
                </div>
              </div>

              {/* Post Content */}
              <div className="space-y-2">
                <div className="text-lg font-bold">
                  {postDetails.subject}
                </div>
                <div className="flex items-center text-sm text-muted-foreground">
                  <User className="h-4 w-4 mr-2" />
                  {postDetails.subject}
                </div>
                <div className="text-green-600 font-medium">
                  {formatPricing(postDetails.priceType, postDetails.price)}
                </div>
              </div>

              {/* Description */}
              <div className="bg-white p-3 rounded-md border">
                <p className="text-sm">{postDetails.description}</p>
              </div>

                            {/* Action Buttons */}
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => handleMakeBid(postDetails)}
                  disabled={bidCount >= 2}
                >
                  <Gavel className="h-4 w-4 mr-1" />
                  Make Bid {bidCount > 0 && `(${2 - bidCount} left)`}
                </Button>
                <Button
                  size="sm"
                  className="flex-1 bg-green-600 hover:bg-green-700"
                  onClick={() => handleMakeDeal(postDetails)}
                >
                  <Handshake className="h-4 w-4 mr-1" />
                  Make Deal
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Bid Form */}
      {showBidForm && postDetails && (
        <div className="p-4 border-b bg-yellow-50">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Place Your Bid</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Original Price: {formatPricing(postDetails.priceType, postDetails.price)}</label>
                <label className="text-sm text-muted-foreground">Bids remaining: {2 - bidCount}/2</label>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-sm font-medium">Bid Amount (Rp)</label>
                  <Input
                    type="number"
                    placeholder="Enter bid amount"
                    value={bidAmount}
                    onChange={(e) => setBidAmount(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Price Type</label>
                  <Select value={bidPriceType} onValueChange={setBidPriceType}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hourly">Per Hour</SelectItem>
                      <SelectItem value="daily">Per Day</SelectItem>
                      <SelectItem value="weekly">Per Week</SelectItem>
                      <SelectItem value="monthly">Per Month</SelectItem>
                      <SelectItem value="per_session">Per Session</SelectItem>
                      <SelectItem value="per_event">Per Event</SelectItem>
                      <SelectItem value="per_activity">Per Activity</SelectItem>
                      <SelectItem value="fixed">Fixed Price</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="flex space-x-2">
                <Button onClick={handleSubmitBid} className="flex-1">
                  <Gavel className="h-4 w-4 mr-1" />
                  Submit Bid
                </Button>
                <Button onClick={handleCancelBid} variant="outline" className="flex-1">
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {loading ? (
          <div className="text-center text-muted-foreground">Loading messages...</div>
        ) : (
          messages.map((msg, index) => {
            const isMe = msg.sender_id === user?.id;
            const showDate = index === 0 || 
              formatDate(msg.created_at) !== formatDate(messages[index - 1]?.created_at);
            
            return (
              <div key={msg.id}>
                {showDate && (
                  <div className="flex justify-center mb-4">
                    <Badge variant="secondary" className="text-xs">
                      {formatDate(msg.created_at)}
                    </Badge>
                  </div>
                )}
                
                <div className={`flex mb-4 ${isMe ? 'justify-end' : 'justify-start'}`}>
                  <div className={`flex max-w-[70%] ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                    {!isMe && (
                      <Avatar className="h-8 w-8 mr-2 mt-1">
                        <AvatarImage src={msg.sender_profile?.avatar_url || undefined} />
                        <AvatarFallback>
                          {msg.sender_profile?.full_name?.charAt(0)?.toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    
                    <div className={`space-y-2 ${isMe ? 'mr-2' : 'ml-2'}`}>
                      {msg.content && (
                        <div
                          className={`rounded-lg px-3 py-2 shadow-sm border ${
                            (() => {
                              try {
                                const parsed = JSON.parse(msg.content);
                                return parsed.type === 'bid' ? 'bg-green-100 border-green-300' : 
                                  isMe ? 'bg-blue-500 text-white border-blue-500' : 'bg-white border-gray-200';
                              } catch {
                                return isMe ? 'bg-blue-500 text-white border-blue-500' : 'bg-white border-gray-200';
                              }
                            })()
                          }`}
                          style={{ wordBreak: 'break-word' }}
                        >
                          {(() => {
                            // Check if this is a bid message (starts with [BID])
                            if (msg.content.startsWith('[BID]')) {
                              // Try to get bid data from local storage
                              const existingBids = JSON.parse(localStorage.getItem('bidMessages') || '[]');
                              const bidInfo = existingBids.find((bid: any) => bid.id === msg.id);
                              
                              if (bidInfo && bidInfo.bidData) {
                                // Set post details if not already set
                                if (!postDetails && bidInfo.uniqueCode) {
                                  const decoded = decodeUniqueCode(bidInfo.uniqueCode);
                                  if (decoded) {
                                    setPostDetails(decoded);
                                    console.log('Post details set from bid message:', decoded);
                                  }
                                }
                                return (
                                  <div className="space-y-2">
                                    <div className="text-sm font-semibold text-green-800">
                                      {msg.content}
                                    </div>
                                    <div className="bg-white p-3 rounded border">
                                      {/* Post Details in Image 2 Format */}
                                      <div className="space-y-3">
                                        {/* User Info - Show bidder (Subscriber First) */}
                                        <div className="flex items-center space-x-3">
                                          <Avatar className="h-8 w-8">
                                            <AvatarFallback>
                                              {getInitials(bidInfo.bidData.fromUser)}
                                            </AvatarFallback>
                                          </Avatar>
                                          <div className="flex-1">
                                            <div className="font-semibold text-sm">{bidInfo.bidData.fromUser}</div>
                                            <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                                              <div className="flex items-center">
                                                <Clock className="h-3 w-3 mr-1" />
                                                {new Date(msg.created_at).toLocaleDateString('en-US', {
                                                  day: 'numeric',
                                                  month: 'short',
                                                  hour: '2-digit',
                                                  minute: '2-digit',
                                                  hour12: false
                                                })}
                                              </div>
                                              <div className="flex items-center">
                                                <MapPin className="h-3 w-3 mr-1" />
                                                {bidInfo.bidData.location || 'Location not specified'}
                                              </div>
                                            </div>
                                          </div>
                                        </div>

                                        {/* Post Content */}
                                        <div className="space-y-2">
                                          <div className="text-lg font-bold">
                                            {bidInfo.bidData.subject}
                                          </div>
                                          <div className="flex items-center text-sm text-muted-foreground">
                                            <User className="h-4 w-4 mr-2" />
                                            {bidInfo.bidData.subject}
                                          </div>
                                          <div className="text-green-600 font-medium">
                                            {formatPricing(bidInfo.bidData.priceType, bidInfo.bidData.amount)}
                                          </div>
                                          {bidInfo.bidData.originalPrice && (
                                            <div className="text-xs text-muted-foreground line-through">
                                              Original: {formatPricing(bidInfo.bidData.originalPriceType || bidInfo.bidData.priceType, bidInfo.bidData.originalPrice)}
                                            </div>
                                          )}
                                        </div>

                                        {/* Description */}
                                        <div className="bg-gray-50 p-3 rounded-md border">
                                          <p className="text-sm">{bidInfo.bidData.description || `Bid for ${bidInfo.bidData.subject}`}</p>
                                        </div>
                                      </div>

                                      {/* Action Buttons - Only show for incoming messages and if user is the owner */}
                                      {(() => {
                                        const isIncomingMessage = msg.sender_id !== user?.id;
                                        const isOwner = postDetails?.userId === user?.id;
                                        const shouldShowButtons = isIncomingMessage && isOwner;
                                        
                                        console.log('Debug button visibility:', {
                                          msgSenderId: msg.sender_id,
                                          userId: user?.id,
                                          postDetailsUserId: postDetails?.userId,
                                          isIncomingMessage,
                                          isOwner,
                                          shouldShowButtons
                                        });
                                        
                                        return shouldShowButtons ? (
                                          <div className="flex space-x-2 mt-3">
                                            <Button
                                              variant="outline"
                                              size="sm"
                                              className="flex-1"
                                              onClick={() => handleCounterBid(bidInfo.bidData)}
                                            >
                                              <Gavel className="h-4 w-4 mr-1" />
                                              Counter Bid
                                            </Button>
                                            <Button
                                              size="sm"
                                              className="flex-1 bg-green-600 hover:bg-green-700"
                                              onClick={() => handleAcceptBid(bidInfo.bidData)}
                                            >
                                              <Handshake className="h-4 w-4 mr-1" />
                                              Accept Bid
                                            </Button>
                                          </div>
                                        ) : null;
                                      })()}
                                    </div>
                                  </div>
                                );
                              }
                              
                              // Check if this is a payment card message
                              if (msg.content.startsWith('[PAYMENT CARD]')) {
                                const paymentInfo = msg.bid_data;
                                if (paymentInfo && paymentInfo.type === 'payment_card') {
                                  const isIncomingMessage = msg.sender_id !== user?.id;
                                  
                                  return (
                                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                                      <div className="space-y-3">
                                        {/* Payment Card Header */}
                                        <div className="flex items-center justify-between">
                                          <div className="text-sm font-medium text-green-800">
                                            {msg.content}
                                          </div>
                                        </div>

                                        {/* Payment Details */}
                                        <div className="space-y-2">
                                          <div className="flex items-center justify-between">
                                            <span className="text-sm font-medium">Subject:</span>
                                            <span className="text-sm">{paymentInfo.subject}</span>
                                          </div>
                                          <div className="flex items-center justify-between">
                                            <span className="text-sm font-medium">Final Price:</span>
                                            <div className="text-green-600 font-medium">
                                              {formatPricing(paymentInfo.priceType, paymentInfo.amount)}
                                            </div>
                                          </div>
                                        </div>

                                        {/* Description */}
                                        <div className="bg-gray-50 p-3 rounded-md border">
                                          <p className="text-sm">Deal accepted! Ready for payment processing.</p>
                                        </div>
                                      </div>

                                      {/* Create Payment Button - Only show for incoming messages */}
                                      {isIncomingMessage && (
                                        <div className="flex space-x-2 mt-3">
                                          <Button
                                            size="sm"
                                            className="flex-1 bg-green-600 hover:bg-green-700"
                                            onClick={() => {
                                              // Navigate to payment page with unique code
                                              window.location.href = `/payment?code=${paymentInfo.uniqueCode}&amount=${paymentInfo.amount}&type=${paymentInfo.priceType}`;
                                            }}
                                          >
                                            <DollarSign className="h-4 w-4 mr-1" />
                                            Create Payment
                                          </Button>
                                        </div>
                                      )}
                                    </div>
                                  );
                                }
                              }
                            }
                            return <div className="text-sm">{msg.content}</div>;
                          })()}
                        </div>
                      )}
                      
                      {msg.attachments && msg.attachments.map((attachment) => (
                        <div
                          key={attachment.id}
                          className={`rounded-lg shadow-sm border ${
                            isMe 
                              ? 'bg-blue-500 text-white border-blue-500' 
                              : 'bg-white border-gray-200'
                          }`}
                        >
                          {renderAttachment(attachment)}
                        </div>
                      ))}
                      
                      <div className={`text-xs text-muted-foreground ${isMe ? 'text-right' : 'text-left'}`}>
                        {formatTime(msg.created_at)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Selected Files Preview */}
      {selectedFiles.length > 0 && (
        <div className="p-4 border-t bg-white">
          <div className="space-y-2">
            <p className="text-sm font-medium text-gray-700">Selected Files:</p>
            {selectedFiles.map((file, index) => (
              <div key={index} className="flex items-center space-x-2 p-2 bg-gray-50 rounded">
                {getFileIcon(file)}
                <span className="flex-1 text-sm truncate">{file.name}</span>
                <span className="text-xs text-gray-500">{formatFileSize(file.size)}</span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => removeFile(index)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Message Input */}
      <div className="p-4 border-t bg-white">
        <div className="flex items-end space-x-2">
          <div className="flex-1 flex items-end space-x-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => fileInputRef.current?.click()}
              className="p-2"
            >
              <Paperclip className="h-5 w-5" />
            </Button>
            
            <Input
              className="flex-1"
              value={newMessage}
              onChange={e => setNewMessage(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) sendMessage(); }}
              placeholder="Type a message..."
              disabled={sending}
            />
          </div>
          
          <Button 
            onClick={sendMessage} 
            disabled={(!newMessage.trim() && selectedFiles.length === 0) || sending}
            className="px-4"
          >
            {sending ? (
              <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={[...SUPPORTED_IMAGE_TYPES, ...SUPPORTED_VIDEO_TYPES, ...SUPPORTED_FILE_TYPES].join(',')}
          onChange={handleFileSelect}
          className="hidden"
        />
        
        <div className="mt-2 text-xs text-muted-foreground">
          Supported: Images (5MB), Videos (50MB, 5min), Files (10MB)
        </div>
      </div>
    </div>
  );
} 