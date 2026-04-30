export type Json =
    | string
    | number
    | boolean
    | null
    | { [key: string]: Json | undefined }
    | Json[]

export type Database = {
    public: {
        Tables: {
            profiles: {
                Row: {
                    id: string
                    user_id: string
                    email: string
                    full_name: string
                    avatar_url: string | null
                    bio: string | null
                    age: number | null
                    gender: 'male' | 'female' | 'non_binary' | 'prefer_not_to_say' | null
                    university: string
                    major: string
                    year_of_study: number | null
                    expertise_areas: string[]
                    available_hours: Json
                    preferred_meeting_type: 'in_person' | 'virtual' | 'both' | null
                    location_lat: number | null
                    location_lng: number | null
                    location_address: string | null
                    is_verified: boolean
                    pricing_type: string | null
                    pricing_amount: number | null
                    role: 'user' | 'admin' | 'moderator'
                    active_modes: string[]
                    skills: Json
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    email: string
                    full_name: string
                    avatar_url?: string | null
                    bio?: string | null
                    age?: number | null
                    gender?: 'male' | 'female' | 'non_binary' | 'prefer_not_to_say' | null
                    university?: string
                    major?: string
                    year_of_study?: number | null
                    expertise_areas?: string[]
                    available_hours?: Json
                    preferred_meeting_type?: 'in_person' | 'virtual' | 'both' | null
                    location_lat?: number | null
                    location_lng?: number | null
                    location_address?: string | null
                    is_verified?: boolean
                    pricing_type?: string | null
                    pricing_amount?: number | null
                    role?: 'user' | 'admin' | 'moderator'
                    active_modes?: string[]
                    skills?: Json
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    email?: string
                    full_name?: string
                    avatar_url?: string | null
                    bio?: string | null
                    age?: number | null
                    gender?: 'male' | 'female' | 'non_binary' | 'prefer_not_to_say' | null
                    university?: string
                    major?: string
                    year_of_study?: number | null
                    expertise_areas?: string[]
                    available_hours?: Json
                    preferred_meeting_type?: 'in_person' | 'virtual' | 'both' | null
                    location_lat?: number | null
                    location_lng?: number | null
                    location_address?: string | null
                    is_verified?: boolean
                    pricing_type?: string | null
                    pricing_amount?: number | null
                    role?: 'user' | 'admin' | 'moderator'
                    active_modes?: string[]
                    skills?: Json
                    created_at?: string
                    updated_at?: string
                }
            }
            study_sessions: {
                Row: {
                    id: string
                    requester_id: string
                    helper_id: string
                    subject: string
                    description: string | null
                    meeting_type: 'in_person' | 'virtual' | 'both'
                    scheduled_at: string | null
                    duration_minutes: number
                    location_address: string | null
                    location_lat: number | null
                    location_lng: number | null
                    virtual_meeting_url: string | null
                    status: 'pending' | 'accepted' | 'completed' | 'cancelled'
                    proposed_price: number | null
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    requester_id: string
                    helper_id: string
                    subject: string
                    description?: string | null
                    meeting_type: 'in_person' | 'virtual' | 'both'
                    scheduled_at?: string | null
                    duration_minutes?: number
                    location_address?: string | null
                    location_lat?: number | null
                    location_lng?: number | null
                    virtual_meeting_url?: string | null
                    status?: 'pending' | 'accepted' | 'completed' | 'cancelled'
                    proposed_price?: number | null
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    requester_id?: string
                    helper_id?: string
                    subject?: string
                    description?: string | null
                    meeting_type?: 'in_person' | 'virtual' | 'both'
                    scheduled_at?: string | null
                    duration_minutes?: number
                    location_address?: string | null
                    location_lat?: number | null
                    location_lng?: number | null
                    virtual_meeting_url?: string | null
                    status?: 'pending' | 'accepted' | 'completed' | 'cancelled'
                    proposed_price?: number | null
                    created_at?: string
                    updated_at?: string
                }
            }
            messages: {
                Row: {
                    id: string
                    session_id: string | null
                    sender_id: string
                    content: string
                    file_url: string | null
                    created_at: string
                }
                Insert: {
                    id?: string
                    session_id?: string | null
                    sender_id: string
                    content: string
                    file_url?: string | null
                    created_at?: string
                }
                Update: {
                    id?: string
                    session_id?: string | null
                    sender_id?: string
                    content?: string
                    file_url?: string | null
                    created_at?: string
                }
            }
            timeline_posts: {
                Row: {
                    id: string
                    user_id: string
                    user_name: string
                    user_avatar: string | null
                    type: string
                    content: string
                    subject: string | null
                    location: string | null
                    price: number | null
                    price_type: string | null
                    unique_id: string | null
                    source: string
                    likes: number
                    comments: number
                    bids: number
                    created_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    user_name: string
                    user_avatar?: string | null
                    type: string
                    content: string
                    subject?: string | null
                    location?: string | null
                    price?: number | null
                    price_type?: string | null
                    unique_id?: string | null
                    source?: string
                    likes?: number
                    comments?: number
                    bids?: number
                    created_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    user_name?: string
                    user_avatar?: string | null
                    type?: string
                    content?: string
                    subject?: string | null
                    location?: string | null
                    price?: number | null
                    price_type?: string | null
                    unique_id?: string | null
                    source?: string
                    likes?: number
                    comments?: number
                    bids?: number
                    created_at?: string
                }
            }
            assignment_posts: {
                Row: {
                    id: string
                    user_id: string
                    user_name: string
                    user_avatar: string | null
                    title: string
                    description: string
                    subject: string
                    difficulty: string
                    budget: number
                    deadline: string | null
                    location: string | null
                    type: string
                    status: string
                    bids_count: number
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    user_name: string
                    user_avatar?: string | null
                    title: string
                    description: string
                    subject: string
                    difficulty?: string
                    budget?: number
                    deadline?: string | null
                    location?: string | null
                    type: string
                    status?: string
                    bids_count?: number
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    user_name?: string
                    user_avatar?: string | null
                    title?: string
                    description?: string
                    subject?: string
                    difficulty?: string
                    budget?: number
                    deadline?: string | null
                    location?: string | null
                    type?: string
                    status?: string
                    bids_count?: number
                    created_at?: string
                    updated_at?: string
                }
            }
            group_activities: {
                Row: {
                    id: string
                    user_id: string
                    title: string
                    description: string | null
                    activity_type: string | null
                    activity_date: string | null
                    activity_time: string | null
                    location: string | null
                    max_participants: number
                    current_participants: number
                    status: string
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    title: string
                    description?: string | null
                    activity_type?: string | null
                    activity_date?: string | null
                    activity_time?: string | null
                    location?: string | null
                    max_participants?: number
                    current_participants?: number
                    status?: string
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    title?: string
                    description?: string | null
                    activity_type?: string | null
                    activity_date?: string | null
                    activity_time?: string | null
                    location?: string | null
                    max_participants?: number
                    current_participants?: number
                    status?: string
                    created_at?: string
                    updated_at?: string
                }
            }
            reviews: {
                Row: {
                    id: string
                    session_id: string
                    reviewer_id: string
                    reviewed_id: string
                    rating: number
                    comment: string | null
                    created_at: string
                }
                Insert: {
                    id?: string
                    session_id: string
                    reviewer_id: string
                    reviewed_id: string
                    rating: number
                    comment?: string | null
                    created_at?: string
                }
                Update: {
                    id?: string
                    session_id?: string
                    reviewer_id?: string
                    reviewed_id?: string
                    rating?: number
                    comment?: string | null
                    created_at?: string
                }
            }
            private_messages: {
                Row: {
                    id: string
                    sender_id: string
                    receiver_id: string
                    content: string
                    attachment_url: string | null
                    is_read: boolean
                    created_at: string
                }
                Insert: {
                    id?: string
                    sender_id: string
                    receiver_id: string
                    content: string
                    attachment_url?: string | null
                    is_read?: boolean
                    created_at?: string
                }
                Update: {
                    id?: string
                    sender_id?: string
                    receiver_id?: string
                    content?: string
                    attachment_url?: string | null
                    is_read?: boolean
                    created_at?: string
                }
            }
        }
            bids: {
                Row: {
                    id: string
                    post_id: string
                    post_type: 'assignment' | 'timeline'
                    bidder_id: string
                    amount: number
                    price_type: string | null
                    message: string | null
                    status: 'pending' | 'accepted' | 'rejected' | 'withdrawn'
                    created_at: string
                    updated_at: string
                }
                Insert: {
                    id?: string
                    post_id: string
                    post_type: 'assignment' | 'timeline'
                    bidder_id: string
                    amount: number
                    price_type?: string | null
                    message?: string | null
                    status?: 'pending' | 'accepted' | 'rejected' | 'withdrawn'
                    created_at?: string
                    updated_at?: string
                }
                Update: {
                    id?: string
                    post_id?: string
                    post_type?: 'assignment' | 'timeline'
                    bidder_id?: string
                    amount?: number
                    price_type?: string | null
                    message?: string | null
                    status?: 'pending' | 'accepted' | 'rejected' | 'withdrawn'
                    created_at?: string
                    updated_at?: string
                }
            }
            group_activity_participants: {
                Row: {
                    id: string
                    activity_id: string
                    user_id: string
                    payment_session_id: string | null
                    status: 'joined' | 'paid' | 'cancelled'
                    joined_at: string
                }
                Insert: {
                    id?: string
                    activity_id: string
                    user_id: string
                    payment_session_id?: string | null
                    status?: 'joined' | 'paid' | 'cancelled'
                    joined_at?: string
                }
                Update: {
                    id?: string
                    activity_id?: string
                    user_id?: string
                    payment_session_id?: string | null
                    status?: 'joined' | 'paid' | 'cancelled'
                    joined_at?: string
                }
            }
            payout_accounts: {
                Row: {
                    id: string
                    user_id: string
                    channel_code: string
                    account_number: string
                    account_holder_name: string
                    is_default: boolean
                    verified_at: string | null
                    created_at: string
                }
                Insert: {
                    id?: string
                    user_id: string
                    channel_code: string
                    account_number: string
                    account_holder_name: string
                    is_default?: boolean
                    verified_at?: string | null
                    created_at?: string
                }
                Update: {
                    id?: string
                    user_id?: string
                    channel_code?: string
                    account_number?: string
                    account_holder_name?: string
                    is_default?: boolean
                    verified_at?: string | null
                    created_at?: string
                }
            }
            group_chats: {
                Row: {
                    id: string
                    activity_id: string
                    created_at: string
                }
                Insert: {
                    id?: string
                    activity_id: string
                    created_at?: string
                }
                Update: {
                    id?: string
                    activity_id?: string
                    created_at?: string
                }
            }
            group_chat_messages: {
                Row: {
                    id: string
                    chat_id: string
                    sender_id: string
                    content: string
                    created_at: string
                }
                Insert: {
                    id?: string
                    chat_id: string
                    sender_id: string
                    content: string
                    created_at?: string
                }
                Update: {
                    id?: string
                    chat_id?: string
                    sender_id?: string
                    content?: string
                    created_at?: string
                }
            }
            admin_audit_log: {
                Row: {
                    id: string
                    admin_id: string
                    action: string
                    target_type: string | null
                    target_id: string | null
                    payload: Json | null
                    created_at: string
                }
                Insert: {
                    id?: string
                    admin_id: string
                    action: string
                    target_type?: string | null
                    target_id?: string | null
                    payload?: Json | null
                    created_at?: string
                }
                Update: {
                    id?: string
                    admin_id?: string
                    action?: string
                    target_type?: string | null
                    target_id?: string | null
                    payload?: Json | null
                    created_at?: string
                }
            }
        }
        Views: {
            [_ in never]: never
        }
        Functions: {
            log_admin_action: {
                Args: {
                    p_action: string
                    p_target_type?: string
                    p_target_id?: string
                    p_payload?: Json
                }
                Returns: void
            }
        }
        Enums: {
            gender_type: 'male' | 'female' | 'non_binary' | 'prefer_not_to_say'
            meeting_type: 'in_person' | 'virtual' | 'both'
            session_status: 'pending' | 'accepted' | 'completed' | 'cancelled'
            report_status: 'pending' | 'reviewed' | 'resolved'
        }
    }
}
