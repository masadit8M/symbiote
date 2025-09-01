import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Plus, 
  User, 
  DollarSign, 
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle,
  ArrowRight,
  X
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface CreatePaymentSessionProps {
  onSessionCreated?: (sessionId: string) => void;
  helperId?: string;
  requesterId?: string;
  defaultTitle?: string;
  defaultDescription?: string;
}

export default function CreatePaymentSession({ 
  onSessionCreated, 
  helperId, 
  requesterId, 
  defaultTitle = '',
  defaultDescription = ''
}: CreatePaymentSessionProps) {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [helperSearch, setHelperSearch] = useState('');
  const [requesterSearch, setRequesterSearch] = useState('');
  const [helperSearchResults, setHelperSearchResults] = useState<any[]>([]);
  const [requesterSearchResults, setRequesterSearchResults] = useState<any[]>([]);
  const helperSearchRef = useRef<HTMLDivElement>(null);
  const requesterSearchRef = useRef<HTMLDivElement>(null);
  const [uniqueIdInput, setUniqueIdInput] = useState('');
  const [autoFilledData, setAutoFilledData] = useState<any>(null);
  const [isProcessingId, setIsProcessingId] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    helper_id: helperId || '',
    requester_id: requesterId || user?.id || '',
    helper_rate: 0,
    requester_rate: 0,
    session_title: defaultTitle,
    session_description: defaultDescription,
    session_date: new Date().toISOString().split('T')[0],
    duration_minutes: 60
  });

  // Validation state
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (showForm) {
      fetchUsers();
    }
  }, [showForm]);

  // Close search results when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (helperSearchRef.current && !helperSearchRef.current.contains(event.target as Node)) {
        setHelperSearchResults([]);
      }
      if (requesterSearchRef.current && !requesterSearchRef.current.contains(event.target as Node)) {
        setRequesterSearchResults([]);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const fetchUsers = async () => {
    try {
      // Fetch profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, full_name, avatar_url')
        .neq('user_id', user?.id)
        .order('full_name');

      if (profilesError) throw profilesError;

      // Fetch timeline posts for helper/requester search
      const { data: timelinePosts, error: postsError } = await supabase
        .from('timeline_posts')
        .select('*')
        .in('type', ['helper_available', 'requester_needs_help'])
        .order('created_at', { ascending: false });

      if (postsError) throw postsError;

      // Combine profiles with timeline posts
      const usersWithPosts = profiles?.map(profile => {
        const userPosts = timelinePosts?.filter(post => post.user_id === profile.user_id) || [];
        return {
          ...profile,
          posts: userPosts
        };
      }) || [];

      setUsers(usersWithPosts);
    } catch (error) {
      console.error('Error fetching users:', error);
    }
  };

  const searchHelper = (query: string) => {
    if (!query.trim()) {
      setHelperSearchResults([]);
      return;
    }

    const results = users.filter(user => {
      const searchLower = query.toLowerCase();
      const nameMatch = user.full_name?.toLowerCase().includes(searchLower);
      const uniqueIdMatch = user.posts?.some((post: any) => 
        post.unique_id?.toLowerCase().includes(searchLower)
      );
      const subjectMatch = user.posts?.some((post: any) => 
        post.subject?.toLowerCase().includes(searchLower)
      );
      const contentMatch = user.posts?.some((post: any) => 
        post.content?.toLowerCase().includes(searchLower)
      );
      
      return nameMatch || uniqueIdMatch || subjectMatch || contentMatch;
    });

    setHelperSearchResults(results);
  };

  const searchRequester = (query: string) => {
    if (!query.trim()) {
      setRequesterSearchResults([]);
      return;
    }

    const results = users.filter(user => {
      const searchLower = query.toLowerCase();
      const nameMatch = user.full_name?.toLowerCase().includes(searchLower);
      const uniqueIdMatch = user.posts?.some((post: any) => 
        post.unique_id?.toLowerCase().includes(searchLower)
      );
      const subjectMatch = user.posts?.some((post: any) => 
        post.subject?.toLowerCase().includes(searchLower)
      );
      const contentMatch = user.posts?.some((post: any) => 
        post.content?.toLowerCase().includes(searchLower)
      );
      
      return nameMatch || uniqueIdMatch || subjectMatch || contentMatch;
    });

    setRequesterSearchResults(results);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!uniqueIdInput.trim()) {
      newErrors.uniqueId = 'Please paste a unique ID to continue';
    } else if (!autoFilledData) {
      newErrors.uniqueId = 'Please wait for the unique ID to be processed';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast({
        title: "Validation Error",
        description: "Please fix the errors in the form",
        variant: "destructive"
      });
      return;
    }

    try {
      setLoading(true);

      const sessionData: any = {
        helper_id: autoFilledData.helper_id,
        requester_id: autoFilledData.requester_id,
        helper_rate: autoFilledData.helper_rate,
        requester_rate: autoFilledData.requester_rate,
        session_title: autoFilledData.session_title,
        session_description: autoFilledData.session_description,
        session_date: autoFilledData.session_date,
        status: 'pending',
        payment_status: 'pending'
      };

      // Add optional fields if they exist in the database
      if (autoFilledData.post_type === 'helper_available') {
        sessionData.helper_name = autoFilledData.timeline_post.user_name;
        sessionData.requester_name = user?.user_metadata?.full_name || 'Current User';
      } else {
        sessionData.helper_name = user?.user_metadata?.full_name || 'Current User';
        sessionData.requester_name = autoFilledData.timeline_post.user_name;
      }
      sessionData.timeline_unique_id = autoFilledData.timeline_post.unique_id;

      console.log('Creating payment session with data:', sessionData);

      const { data, error } = await supabase
        .from('payment_sessions')
        .insert([sessionData])
        .select()
        .single();

      if (error) {
        console.error('Supabase error details:', error);
        console.error('Error code:', error.code);
        console.error('Error message:', error.message);
        console.error('Error details:', error.details);
        throw error;
      }

      toast({
        title: "Session Created",
        description: "Payment session has been created successfully",
      });

      // Reset form
      setUniqueIdInput('');
      setAutoFilledData(null);
      setShowForm(false);
      setErrors({});

      // Callback
      if (onSessionCreated && data) {
        onSessionCreated(data.id);
      }

    } catch (error) {
      console.error('Error creating payment session:', error);
      toast({
        title: "Error",
        description: "Failed to create payment session",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateFinalAmount = () => {
    if (formData.helper_rate > 0 && formData.requester_rate > 0) {
      return Math.max(formData.helper_rate, formData.requester_rate);
    }
    return 0;
  };

  const calculatePlatformFee = (amount: number) => {
    return Math.floor(amount * 0.05); // 5% platform fee
  };

  const finalAmount = calculateFinalAmount();
  const platformFee = calculatePlatformFee(finalAmount);
  const totalAmount = finalAmount + platformFee;

  const formatRupiah = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const getSelectedUserName = (userId: string) => {
    const user = users.find(u => u.user_id === userId);
    return user?.full_name || '';
  };

  if (!showForm) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <Plus className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Create Payment Session</h3>
            <p className="text-muted-foreground mb-4">
              Set up a new payment session with helper and requester rates
            </p>
            <Button onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Session
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Plus className="h-5 w-5 mr-2" />
          Create Payment Session
        </CardTitle>
        <CardDescription>
          Set up a new payment session with escrow protection
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Quick Session Setup */}
          <div className="space-y-4">
            <h3 className="font-medium flex items-center">
              <Calendar className="h-4 w-4 mr-2" />
              Quick Session Setup
            </h3>
            
            <div className="text-center p-6 border-2 border-dashed border-gray-300 rounded-lg">
              <div className="mb-4">
                <User className="h-12 w-12 text-gray-400 mx-auto" />
              </div>
              <h4 className="text-lg font-medium mb-2">Paste Unique ID to Auto-Fill</h4>
              <p className="text-sm text-gray-600 mb-4">
                Copy a unique ID from the timeline and paste it here to automatically populate session details
              </p>
              
              <div className="max-w-md mx-auto">
                <div className="relative">
                  <Input
                    placeholder="Paste unique ID here (e.g., HPEM075EMDK7H98N)"
                    className={`text-center font-mono ${errors.uniqueId ? 'border-red-500' : ''} ${isProcessingId ? 'pr-10' : ''}`}
                    value={uniqueIdInput}
                    disabled={isProcessingId}
                    onChange={async (e) => {
                    const uniqueId = e.target.value.trim();
                    setUniqueIdInput(e.target.value);
                    
                    if (uniqueId) {
                      setIsProcessingId(true);
                      // Fetch the timeline post data using the unique ID
                      try {
                        const { data: timelinePost, error } = await supabase
                          .from('timeline_posts')
                          .select('*')
                          .eq('unique_id', uniqueId)
                          .single();

                        if (error) {
                          console.error('Error fetching timeline post:', error);
                          console.log('Unique ID being searched:', uniqueId);
                          console.log('Error details:', error);
                          setAutoFilledData(null);
                          return;
                        }

                        if (timelinePost) {
                          console.log('Found timeline post:', timelinePost);
                          console.log('Post type:', timelinePost.type);
                          console.log('Price:', timelinePost.price);
                          console.log('Content:', timelinePost.content);
                          
                          // Extract helper/requester ID based on post type
                          const helperId = timelinePost.type === 'helper_available' ? timelinePost.user_id : user?.id;
                          const requesterId = timelinePost.type === 'requester_needs_help' ? timelinePost.user_id : user?.id;
                          
                          // Parse price from content or use the price field from database
                          let baseRate = 50000;
                          if (timelinePost.price) {
                            baseRate = parseInt(timelinePost.price.toString());
                            console.log('Using database price:', timelinePost.price, '→', baseRate);
                          } else {
                            // Fallback: try to extract from content
                            const priceMatch = timelinePost.content.match(/Rp\s*([\d.,]+)/);
                            if (priceMatch) {
                              baseRate = parseInt(priceMatch[1].replace(/[.,]/g, ''));
                              console.log('Using parsed content price:', priceMatch[1], '→', baseRate);
                            } else {
                              console.log('Using default price:', baseRate);
                            }
                          }
                          
                          setAutoFilledData({
                            helper_id: helperId,
                            requester_id: requesterId,
                            helper_rate: baseRate, // Always set both rates to positive values
                            requester_rate: baseRate, // Always set both rates to positive values
                            session_title: timelinePost.subject || 'Session from Timeline Post',
                            session_description: timelinePost.content || 'Session created from timeline post',
                            session_date: new Date().toISOString().split('T')[0],
                            timeline_post: timelinePost,
                            post_type: timelinePost.type
                          });
                        } else {
                          setAutoFilledData(null);
                        }
                      } catch (error) {
                        console.error('Error processing unique ID:', error);
                        setAutoFilledData(null);
                      } finally {
                        setIsProcessingId(false);
                      }
                    } else {
                      setAutoFilledData(null);
                      setIsProcessingId(false);
                    }
                  }}
                />
                {isProcessingId && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                  </div>
                )}
                {errors.uniqueId && (
                  <p className="text-sm text-red-500 mt-1">{errors.uniqueId}</p>
                )}
              </div>
            </div>
            </div>
          </div>

          <Separator />

          {/* Auto-Filled Session Details */}
          <div className="space-y-4">
            <h3 className="font-medium flex items-center">
              <CheckCircle className="h-4 w-4 mr-2" />
              Session Details (Auto-Filled)
            </h3>
            
            {autoFilledData ? (
              <div className="space-y-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Session Title</Label>
                    <p className="text-sm font-medium text-blue-600">{autoFilledData.session_title}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Session Date</Label>
                    <Input
                      type="date"
                      value={autoFilledData.session_date}
                      onChange={(e) => {
                        setAutoFilledData({
                          ...autoFilledData,
                          session_date: e.target.value
                        });
                      }}
                      className="text-sm"
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium">Description</Label>
                  <p className="text-sm text-gray-700">{autoFilledData.session_description}</p>
                </div>
                {autoFilledData.timeline_post?.user_name && (
                  <div>
                    <Label className="text-sm font-medium">Posted By</Label>
                    <p className="text-sm font-medium">{autoFilledData.timeline_post.user_name}</p>
                  </div>
                )}
                                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {autoFilledData.post_type === 'helper_available' && (
                              <div>
                                <Label className="text-sm font-medium">Helper Rate</Label>
                                <p className="text-sm font-medium text-green-600">{formatRupiah(autoFilledData.helper_rate)}</p>
                              </div>
                            )}
                            {autoFilledData.post_type === 'requester_needs_help' && (
                              <div>
                                <Label className="text-sm font-medium">Requester Rate</Label>
                                <p className="text-sm font-medium text-green-600">{formatRupiah(autoFilledData.requester_rate)}</p>
                              </div>
                            )}
                          </div>
              </div>
            ) : (
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600">
                  Session details will be automatically populated when you paste a unique ID above
                </p>
              </div>
            )}
          </div>

            {/* Rate Preview */}
            {finalAmount > 0 && (
              <Card className="bg-gray-50">
                <CardContent className="p-4">
                  <h4 className="font-medium mb-3">Payment Preview</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Helper Rate:</span>
                      <span className="font-medium">{formatRupiah(formData.helper_rate)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Requester Rate:</span>
                      <span className="font-medium">{formatRupiah(formData.requester_rate)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Final Amount:</span>
                      <span className="font-medium text-green-600">{formatRupiah(finalAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Platform Fee (5%):</span>
                      <span className="font-medium text-red-600">{formatRupiah(platformFee)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-semibold">
                      <span>Total (Escrow):</span>
                      <span className="text-blue-600">{formatRupiah(totalAmount)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

          {/* Action Buttons */}
          <div className="flex space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowForm(false);
                setErrors({});
              }}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="flex-1"
            >
              {loading ? (
                <div className="flex items-center">
                  <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Creating...
                </div>
              ) : (
                <div className="flex items-center">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Create Payment Session
                </div>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
} 