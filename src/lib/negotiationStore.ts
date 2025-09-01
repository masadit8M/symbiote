import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface InboxItem {
  id: string;
  type: 'bid' | 'deal_request' | 'bid_response' | 'deal_response';
  requester_id: string;
  requester_name: string;
  requester_avatar?: string;
  post_unique_code: string;
  post_details: any;
  bid_amount?: number;
  deal_date?: string;
  deal_time?: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  message?: string;
  response_from?: string;
}

export interface StoredPost {
  unique_code: string;
  post_data: {
    type: 'helper' | 'requester';
    userId: string;
    subject: string;
    description: string;
    location: string;
    price?: number;
    priceType: string;
    userName: string;
    timestamp: number;
  };
}

interface NegotiationStore {
  inboxItems: InboxItem[];
  storedPosts: StoredPost[];
  addInboxItem: (item: InboxItem) => void;
  updateInboxItem: (id: string, updates: Partial<InboxItem>) => void;
  getInboxItemsForUser: (userId: string) => InboxItem[];
  clearInbox: () => void;
  storePost: (uniqueCode: string, postData: StoredPost['post_data']) => void;
  getStoredPost: (uniqueCode: string) => StoredPost['post_data'] | null;
}

export const useNegotiationStore = create<NegotiationStore>()(
  persist(
    (set, get) => ({
      inboxItems: [], // Start with empty inbox
      storedPosts: [], // Store posts by unique code
      
      addInboxItem: (item: InboxItem) => {
        set((state) => ({
          inboxItems: [...state.inboxItems, item]
        }));
      },
      
      updateInboxItem: (id: string, updates: Partial<InboxItem>) => {
        set((state) => ({
          inboxItems: state.inboxItems.map(item => 
            item.id === id ? { ...item, ...updates } : item
          )
        }));
      },
      
      getInboxItemsForUser: (userId: string) => {
        const { inboxItems } = get();
        console.log('🔍 Getting inbox items for user:', userId);
        console.log('🔍 All inbox items:', inboxItems);
        
        // Return all items - let the components filter as needed
        return inboxItems;
      },
      
      clearInbox: () => {
        set({ inboxItems: [] });
      },
      
      storePost: (uniqueCode: string, postData: StoredPost['post_data']) => {
        console.log('💾 Storing post data for code:', uniqueCode);
        console.log('💾 Post data:', postData);
        set((state) => ({
          storedPosts: [...state.storedPosts.filter(p => p.unique_code !== uniqueCode), {
            unique_code: uniqueCode,
            post_data: postData
          }]
        }));
        console.log('💾 Updated stored posts count:', get().storedPosts.length);
      },
      
      getStoredPost: (uniqueCode: string) => {
        const { storedPosts } = get();
        console.log('🔍 Looking for stored post with code:', uniqueCode);
        console.log('🔍 Available stored posts:', storedPosts.map(p => p.unique_code));
        const storedPost = storedPosts.find(p => p.unique_code === uniqueCode);
        console.log('🔍 Found stored post:', storedPost);
        return storedPost ? storedPost.post_data : null;
      }
    }),
    {
      name: 'negotiation-store', // unique name for localStorage key
      partialize: (state) => ({ 
        storedPosts: state.storedPosts,
        inboxItems: state.inboxItems 
      }),
    }
  )
); 