import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  DollarSign, 
  CheckCircle, 
  Clock, 
  AlertTriangle,
  User,
  Shield,
  CreditCard,
  ArrowRight,
  RefreshCw,
  XCircle,
  ThumbsUp,
  ThumbsDown,
  Calendar
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface PaymentSession {
  id: string;
  helper_id: string;
  requester_id: string;
  helper_rate: number;
  requester_rate: number;
  final_amount: number;
  status: string;
  helper_completed: boolean;
  requester_completed: boolean;
  helper_completed_at?: string;
  requester_completed_at?: string;
  payment_status: 'pending' | 'paid' | 'released' | 'refunded';
  created_at: string;
  updated_at: string;
  session_title: string;
  session_description: string;
  session_date: string;
  duration_minutes: number;
  helper_name?: string;
  requester_name?: string;
  timeline_unique_id?: string;
}

interface UserRole {
  isHelper: boolean;
  isRequester: boolean;
  canComplete: boolean;
  canRefund: boolean;
  canDispute: boolean;
}

export default function PaymentLogic() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [sessions, setSessions] = useState<PaymentSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<PaymentSession | null>(null);

  useEffect(() => {
    if (user) {
      fetchPaymentSessions();
    }
  }, [user]);

  const fetchPaymentSessions = async () => {
    try {
      setLoading(true);
      
      // Fetch sessions where user is either helper or requester
      const { data, error } = await supabase
        .from('payment_sessions')
        .select('*')
        .or(`helper_id.eq.${user?.id},requester_id.eq.${user?.id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSessions(data || []);
    } catch (error) {
      console.error('Error fetching payment sessions:', error);
      toast({
        title: "Error",
        description: "Failed to load payment sessions",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getUserRole = (session: PaymentSession): UserRole => {
    const isHelper = session.helper_id === user?.id;
    const isRequester = session.requester_id === user?.id;
    
    return {
      isHelper,
      isRequester,
      canComplete: (isHelper && !session.helper_completed) || (isRequester && !session.requester_completed),
      canRefund: session.status === 'in_progress' && (isHelper || isRequester),
      canDispute: session.status === 'completed' && (isHelper || isRequester)
    };
  };

  const handleCompleteSession = async (sessionId: string) => {
    try {
      setLoading(true);
      
      const session = sessions.find(s => s.id === sessionId);
      if (!session) return;

      const userRole = getUserRole(session);
      const updateField = userRole.isHelper ? 'helper_completed' : 'requester_completed';
      const updateTimeField = userRole.isHelper ? 'helper_completed_at' : 'requester_completed_at';

      // Update completion status
      const { error: updateError } = await supabase
        .from('payment_sessions')
        .update({
          [updateField]: true,
          [updateTimeField]: new Date().toISOString(),
          status: session.helper_completed || session.requester_completed ? 'completed' : 'in_progress'
        })
        .eq('id', sessionId);

      if (updateError) throw updateError;

      // Check if both parties completed
      const updatedSession = {
        ...session,
        [updateField]: true,
        [updateTimeField]: new Date().toISOString(),
        status: session.helper_completed || session.requester_completed ? 'completed' : 'in_progress'
      };

      // If both completed, process payment
      if (updatedSession.helper_completed && updatedSession.requester_completed) {
        await processPayment(updatedSession);
      }

      toast({
        title: "Session Completed",
        description: userRole.isHelper 
          ? "You've marked the session as complete. Waiting for requester confirmation."
          : "You've confirmed the session completion. Payment will be processed."
      });

      fetchPaymentSessions();
    } catch (error) {
      console.error('Error completing session:', error);
      toast({
        title: "Error",
        description: "Failed to complete session",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const processPayment = async (session: PaymentSession) => {
    try {
      // Calculate final amount (use the higher rate or average)
      const finalAmount = Math.max(session.helper_rate, session.requester_rate);
      
      // Create payment transaction
      const { error: paymentError } = await supabase
        .from('payment_transactions')
        .insert([{
          session_id: session.id,
          payer_id: session.requester_id,
          payee_id: session.helper_id,
          amount: finalAmount,
          platform_fee: Math.floor(finalAmount * 0.05), // 5% platform fee
          total_amount: finalAmount + Math.floor(finalAmount * 0.05),
          payment_status: 'paid',
          service_type: 'tutoring',
          midtrans_order_id: `session_${session.id}_${Date.now()}`,
          paid_at: new Date().toISOString()
        }]);

      if (paymentError) throw paymentError;

      // Update session payment status
      const { error: sessionError } = await supabase
        .from('payment_sessions')
        .update({
          payment_status: 'released',
          final_amount: finalAmount
        })
        .eq('id', session.id);

      if (sessionError) throw sessionError;

      toast({
        title: "Payment Released",
        description: `Payment of ${formatRupiah(finalAmount)} has been released to the helper.`
      });

    } catch (error) {
      console.error('Error processing payment:', error);
      toast({
        title: "Payment Error",
        description: "Failed to process payment",
        variant: "destructive"
      });
    }
  };

  const handleRefundRequest = async (sessionId: string) => {
    try {
      setLoading(true);
      
      const { error } = await supabase
        .from('payment_sessions')
        .update({
          status: 'refunded',
          payment_status: 'refunded'
        })
        .eq('id', sessionId);

      if (error) throw error;

      toast({
        title: "Refund Requested",
        description: "Refund request has been submitted. Platform will review and process."
      });

      fetchPaymentSessions();
    } catch (error) {
      console.error('Error requesting refund:', error);
      toast({
        title: "Error",
        description: "Failed to request refund",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDisputeSession = async (sessionId: string) => {
    try {
      setLoading(true);
      
      const { error } = await supabase
        .from('payment_sessions')
        .update({
          status: 'disputed'
        })
        .eq('id', sessionId);

      if (error) throw error;

      toast({
        title: "Dispute Filed",
        description: "Dispute has been filed. Platform support will review the case."
      });

      fetchPaymentSessions();
    } catch (error) {
      console.error('Error filing dispute:', error);
      toast({
        title: "Error",
        description: "Failed to file dispute",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      in_progress: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      disputed: 'bg-orange-100 text-orange-800',
      refunded: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const getPaymentStatusColor = (status: string) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      paid: 'bg-green-100 text-green-800',
      released: 'bg-blue-100 text-blue-800',
      refunded: 'bg-red-100 text-red-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const formatRupiah = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getCompletionProgress = (session: PaymentSession) => {
    let completed = 0;
    if (session.helper_completed) completed++;
    if (session.requester_completed) completed++;
    return (completed / 2) * 100;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center">
            <Shield className="h-6 w-6 mr-2 text-blue-600" />
            Payment Logic & Escrow System
          </h2>
          <p className="text-muted-foreground">
            Secure payment processing with escrow protection
          </p>
        </div>
        <Badge className="bg-green-100 text-green-800">
          <Shield className="h-4 w-4 mr-1" />
          Escrow Protected
        </Badge>
      </div>

      {/* Payment Flow Explanation */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <ArrowRight className="h-5 w-5 mr-2" />
            How the Payment System Works
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <User className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="font-semibold mb-2">1. Set Rates</h3>
              <p className="text-sm text-muted-foreground">
                Helper and requester set their rates for the service
              </p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
              <h3 className="font-semibold mb-2">2. Service Delivery</h3>
              <p className="text-sm text-muted-foreground">
                Helper provides service, both parties mark as complete
              </p>
            </div>
            <div className="text-center p-4 border rounded-lg">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="font-semibold mb-2">3. Payment Release</h3>
              <p className="text-sm text-muted-foreground">
                Platform releases payment to helper after both confirm
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Sessions */}
      <Card>
        <CardHeader>
          <CardTitle>Payment Sessions</CardTitle>
          <CardDescription>
            Manage your payment sessions and track completion status
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
              <p>Loading payment sessions...</p>
            </div>
          ) : sessions.length > 0 ? (
            <div className="space-y-4">
              {sessions.map((session) => {
                const userRole = getUserRole(session);
                const progress = getCompletionProgress(session);
                
                return (
                  <Card key={session.id} className="border-l-4 border-l-blue-500">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <h3 className="font-semibold">{session.session_title}</h3>
                            <Badge className={getStatusColor(session.status)}>
                              {session.status.replace('_', ' ')}
                            </Badge>
                            <Badge className={getPaymentStatusColor(session.payment_status)}>
                              {session.payment_status}
                            </Badge>
                          </div>
                          
                          <p className="text-sm text-muted-foreground mb-3">
                            {session.session_description}
                          </p>

                          {/* Helper/Requester Names and Unique ID */}
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                            {session.helper_name && (
                              <div>
                                <p className="text-sm text-muted-foreground">Helper</p>
                                <p className="font-medium text-blue-600">{session.helper_name}</p>
                              </div>
                            )}
                            {session.requester_name && (
                              <div>
                                <p className="text-sm text-muted-foreground">Requester</p>
                                <p className="font-medium text-green-600">{session.requester_name}</p>
                              </div>
                            )}
                            {session.timeline_unique_id && (
                              <div>
                                <p className="text-sm text-muted-foreground">Unique ID</p>
                                <p className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                                  {session.timeline_unique_id}
                                </p>
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                            {/* Show only the relevant rate based on session type */}
                            {session.helper_name && session.helper_name !== 'Current User' && (
                              <div>
                                <p className="text-sm text-muted-foreground">Helper Rate</p>
                                <p className="font-medium">{formatRupiah(session.helper_rate)}</p>
                              </div>
                            )}
                            <div>
                              <p className="text-sm text-muted-foreground">Final Amount</p>
                              <p className="font-medium text-green-600">
                                {session.final_amount ? formatRupiah(session.final_amount) : 'Pending'}
                              </p>
                            </div>
                          </div>

                          <div className="mb-4">
                            <div className="flex justify-between text-sm mb-1">
                              <span>Completion Progress</span>
                              <span>{Math.round(progress)}%</span>
                            </div>
                            <Progress value={progress} className="h-2" />
                            <div className="flex justify-between text-xs text-muted-foreground mt-1">
                              <span>
                                Helper: {session.helper_completed ? '✓' : '⏳'}
                              </span>
                              <span>
                                Requester: {session.requester_completed ? '✓' : '⏳'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            <span>{formatDate(session.session_date)}</span>
                          </div>
                        </div>

                        <div className="flex flex-col space-y-2 ml-4">
                          {userRole.canComplete && (
                            <Button
                              size="sm"
                              onClick={() => handleCompleteSession(session.id)}
                              disabled={loading}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Mark Complete
                            </Button>
                          )}

                          {userRole.canRefund && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleRefundRequest(session.id)}
                              disabled={loading}
                            >
                              <XCircle className="h-4 w-4 mr-1" />
                              Request Refund
                            </Button>
                          )}

                          {userRole.canDispute && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDisputeSession(session.id)}
                              disabled={loading}
                            >
                              <AlertTriangle className="h-4 w-4 mr-1" />
                              File Dispute
                            </Button>
                          )}


                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-muted-foreground">No payment sessions found</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Session Details Modal */}
      {selectedSession && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">Session Details</h2>
                <Button 
                  variant="ghost" 
                  onClick={() => setSelectedSession(null)}
                >
                  ✕
                </Button>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">{selectedSession.session_title}</h3>
                  <p className="text-muted-foreground">{selectedSession.session_description}</p>
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Helper Rate</p>
                    <p className="font-medium">{formatRupiah(selectedSession.helper_rate)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Requester Rate</p>
                    <p className="font-medium">{formatRupiah(selectedSession.requester_rate)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Final Amount</p>
                    <p className="font-medium text-green-600">
                      {selectedSession.final_amount ? formatRupiah(selectedSession.final_amount) : 'Pending'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Platform Fee</p>
                    <p className="font-medium text-red-600">
                      {selectedSession.final_amount ? formatRupiah(Math.floor(selectedSession.final_amount * 0.05)) : 'Pending'}
                    </p>
                  </div>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium mb-2">Completion Status</h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Helper Completion</span>
                      <div className="flex items-center space-x-2">
                        {selectedSession.helper_completed ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : (
                          <Clock className="h-4 w-4 text-yellow-600" />
                        )}
                        <span className="text-sm">
                          {selectedSession.helper_completed ? 'Completed' : 'Pending'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Requester Completion</span>
                      <div className="flex items-center space-x-2">
                        {selectedSession.requester_completed ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : (
                          <Clock className="h-4 w-4 text-yellow-600" />
                        )}
                        <span className="text-sm">
                          {selectedSession.requester_completed ? 'Completed' : 'Pending'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium mb-2">Timeline</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Session Created</span>
                      <span>{formatDate(selectedSession.created_at)}</span>
                    </div>
                    {selectedSession.helper_completed_at && (
                      <div className="flex justify-between">
                        <span>Helper Completed</span>
                        <span>{formatDate(selectedSession.helper_completed_at)}</span>
                      </div>
                    )}
                    {selectedSession.requester_completed_at && (
                      <div className="flex justify-between">
                        <span>Requester Completed</span>
                        <span>{formatDate(selectedSession.requester_completed_at)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 