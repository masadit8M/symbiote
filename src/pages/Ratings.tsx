import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// Ensure you have a 'ratings' table in your Supabase database with columns:
// id (uuid), from_user (uuid), to_user (uuid), session_id (uuid), value (int), comment (text)

interface Rating {
  id: string;
  from_user: string;
  to_user: string;
  session_id: string;
  value: number;
  comment: string | null;
}

const Ratings = () => {
  const { user } = useAuth();
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [average, setAverage] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchRatings();
    // eslint-disable-next-line
  }, [user]);

  const fetchRatings = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('ratings')
      .select('*')
      .eq('to_user', user.id);

    if (!error && Array.isArray(data)) {
      // Only keep rows that match the Rating interface
      const validRatings = data.filter(
        (r): r is Rating =>
          r &&
          typeof r.id === 'string' &&
          typeof r.from_user === 'string' &&
          typeof r.to_user === 'string' &&
          typeof r.session_id === 'string' &&
          typeof r.value === 'number'
      );
      setRatings(validRatings);
      if (validRatings.length > 0) {
        setAverage(validRatings.reduce((sum, r) => sum + r.value, 0) / validRatings.length);
      } else {
        setAverage(null);
      }
    }
    setLoading(false);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-4">My Ratings</h1>
      {loading ? (
        <div>Loading...</div>
      ) : (
        <>
          <div className="mb-4 text-lg">Average Rating: {average !== null ? average.toFixed(2) : 'No ratings yet'}</div>
          <div className="space-y-4">
            {ratings.map(rating => (
              <Card key={rating.id}>
                <CardHeader>
                  <CardTitle>Session: {rating.session_id}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div>From: {rating.from_user}</div>
                  <div>Rating: {rating.value}</div>
                  {rating.comment && <div>Comment: {rating.comment}</div>}
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-2">Give a Rating (after session)</h2>
        <div className="text-muted-foreground">(Feature coming soon)</div>
      </div>
    </div>
  );
};

export default Ratings; 