import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Send } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatRupiah } from '@/lib/utils';

interface Profile {
  id: string;
  full_name: string;
  university: string;
  major: string;
  user_id: string;
}

const CreateSession = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const helperId = searchParams.get('helper');
  
  const [loading, setLoading] = useState(false);
  const [helperProfile, setHelperProfile] = useState<Profile | null>(null);
  const [sessionData, setSessionData] = useState<{
    subject: string;
    description: string;
    meeting_type: 'in_person' | 'virtual' | 'both' | '';
    duration_minutes: number;
    location_address: string;
    virtual_meeting_url: string;
    price_type: 'free' | 'fixed' | 'custom';
    price_amount: number;
  }>({
    subject: "",
    description: "",
    meeting_type: "",
    duration_minutes: 60,
    location_address: "",
    virtual_meeting_url: "",
    price_type: "free",
    price_amount: 0,
  });

  useEffect(() => {
    if (helperId) {
      fetchHelperProfile();
    }
  }, [helperId]);

  const fetchHelperProfile = async () => {
    if (!helperId) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', helperId)
        .single();

      if (error) throw error;
      setHelperProfile(data);
    } catch (error) {
      console.error('Error fetching helper profile:', error);
      toast({
        title: "Error",
        description: "Failed to load helper profile",
        variant: "destructive",
      });
      navigate("/browse-students");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user || !helperProfile) return;

    if (!sessionData.subject || !sessionData.meeting_type) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('study_sessions')
        .insert({
          requester_id: user.id,
          helper_id: helperProfile.user_id,
          subject: sessionData.subject,
          description: sessionData.description || null,
          meeting_type: sessionData.meeting_type,
          duration_minutes: sessionData.duration_minutes,
          location_address: sessionData.location_address || null,
          virtual_meeting_url: sessionData.virtual_meeting_url || null,
          price_type: sessionData.price_type,
          price_amount: sessionData.price_type === 'free' ? 0 : sessionData.price_amount,
          proposed_by: user.id,
          negotiation_log: JSON.stringify([]),
          status: 'pending',
        });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Study session request sent successfully!",
      });
      
      navigate("/messages");
    } catch (error) {
      console.error('Error creating session:', error);
      toast({
        title: "Error",
        description: "Failed to send study session request",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!helperProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" onClick={() => navigate("/browse-students")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Browse
            </Button>
            <h1 className="text-2xl font-bold text-primary">Request Study Session</h1>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Study Session with {helperProfile.full_name}</CardTitle>
            <CardDescription>
              {helperProfile.major} at {helperProfile.university}
            </CardDescription>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Session Details</CardTitle>
            <CardDescription>
              Fill out the details for your study session request
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="subject">Subject *</Label>
                <Input
                  id="subject"
                  value={sessionData.subject}
                  onChange={(e) => setSessionData(prev => ({ ...prev, subject: e.target.value }))}
                  placeholder="What subject do you need help with?"
                  required
                />
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={sessionData.description}
                  onChange={(e) => setSessionData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe what specific topics you'd like to cover or any questions you have..."
                  rows={4}
                />
              </div>

              <div>
                <Label htmlFor="meeting_type">Meeting Type *</Label>
                <Select 
                  value={sessionData.meeting_type} 
                  onValueChange={(value: "" | "in_person" | "virtual" | "both") => 
                    setSessionData(prev => ({ ...prev, meeting_type: value }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select meeting type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="in_person">In Person</SelectItem>
                    <SelectItem value="virtual">Virtual</SelectItem>
                    <SelectItem value="both">Either (Let helper decide)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="duration_minutes">Expected Duration (minutes)</Label>
                <Select 
                  value={sessionData.duration_minutes.toString()} 
                  onValueChange={(value) => 
                    setSessionData(prev => ({ ...prev, duration_minutes: parseInt(value) }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">30 minutes</SelectItem>
                    <SelectItem value="60">1 hour</SelectItem>
                    <SelectItem value="90">1.5 hours</SelectItem>
                    <SelectItem value="120">2 hours</SelectItem>
                    <SelectItem value="180">3 hours</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {(sessionData.meeting_type === 'in_person' || sessionData.meeting_type === 'both') && (
                <div>
                  <Label htmlFor="location_address">Preferred Location</Label>
                  <Input
                    id="location_address"
                    value={sessionData.location_address}
                    onChange={(e) => setSessionData(prev => ({ ...prev, location_address: e.target.value }))}
                    placeholder="Suggest a location for the study session"
                  />
                </div>
              )}

              {(sessionData.meeting_type === 'virtual' || sessionData.meeting_type === 'both') && (
                <div>
                  <Label htmlFor="virtual_meeting_url">Virtual Meeting Link (Optional)</Label>
                  <Input
                    id="virtual_meeting_url"
                    value={sessionData.virtual_meeting_url}
                    onChange={(e) => setSessionData(prev => ({ ...prev, virtual_meeting_url: e.target.value }))}
                    placeholder="Zoom, Google Meet, or other video call link"
                  />
                </div>
              )}

              <div>
                <Label htmlFor="price_type">Pricing *</Label>
                <Select
                  value={sessionData.price_type}
                  onValueChange={(value: 'free' | 'fixed' | 'custom') => setSessionData(prev => ({ ...prev, price_type: value, price_amount: value === 'free' ? 0 : prev.price_amount }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select pricing option" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="free">Free</SelectItem>
                    <SelectItem value="fixed">10,000 Rupiah/hour (Standard)</SelectItem>
                    <SelectItem value="custom">Custom Price</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {sessionData.price_type !== "free" && (
                <div>
                  <Label htmlFor="price_amount">Price Amount (Rupiah/hour)</Label>
                  <Input
                    id="price_amount"
                    type="number"
                    min={1000}
                    value={sessionData.price_amount || ''}
                    onChange={e => setSessionData(prev => ({ ...prev, price_amount: parseInt(e.target.value) || 0 }))}
                    placeholder={sessionData.price_type === "fixed" ? "10000" : "Enter custom price"}
                    required={sessionData.price_type === "fixed" || sessionData.price_type === "custom"}
                  />
                </div>
              )}

              <div className="flex space-x-4">
                <Button type="submit" disabled={loading} className="flex-1">
                  <Send className="h-4 w-4 mr-2" />
                  {loading ? "Sending Request..." : "Send Request"}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => navigate("/browse-students")}
                  disabled={loading}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CreateSession;