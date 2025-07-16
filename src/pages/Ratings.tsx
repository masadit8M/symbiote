import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface Review {
  id: string;
  reviewer_id: string;
  reviewed_id: string;
  session_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

const Ratings = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [average, setAverage] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchReviews();
    // eslint-disable-next-line
  }, [user]);

  const fetchReviews = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .eq('reviewed_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        setReviews(data);
        if (data.length > 0) {
          const avgRating = data.reduce((sum, review) => sum + review.rating, 0) / data.length;
          setAverage(avgRating);
        } else {
          setAverage(null);
        }
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" onClick={() => navigate("/dashboard")}>
              ← Back to Dashboard
            </Button>
            <h1 className="text-2xl font-bold text-primary">My Ratings</h1>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {loading ? (
          <div className="flex items-center justify-center min-h-[200px]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <Card>
                <CardHeader>
                  <CardTitle>Your Average Rating</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-primary">
                    {average !== null ? `${average.toFixed(1)} / 5` : 'No ratings yet'}
                  </div>
                  <div className="text-sm text-muted-foreground mt-2">
                    Based on {reviews.length} review{reviews.length !== 1 ? 's' : ''}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4">
              {reviews.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-8">
                    <p className="text-muted-foreground mb-4">No reviews yet.</p>
                    <p className="text-sm text-muted-foreground">
                      Complete study sessions to receive reviews from other students.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                reviews.map(review => (
                  <Card key={review.id}>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span>Session Review</span>
                        <span className="text-2xl font-bold text-primary">
                          {review.rating}/5
                        </span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="text-sm text-muted-foreground">
                          {new Date(review.created_at).toLocaleDateString()}
                        </div>
                        {review.comment && (
                          <div className="text-sm">
                            <strong>Comment:</strong> {review.comment}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Ratings;