import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, MapPin } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import UniversityMapPicker from "@/components/UniversityMapPicker";

const Onboarding = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [selectedUniversity, setSelectedUniversity] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Redirect if not authenticated
  if (!user) {
    navigate("/auth");
    return null;
  }

  const handleContinue = async () => {
    if (!selectedUniversity.trim()) {
      toast({
        title: "University Required",
        description: "Please select your university from the map or enter it manually.",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      // Update the user's profile with selected university
      const { error } = await supabase
        .from('profiles')
        .update({ university: selectedUniversity })
        .eq('user_id', user.id);

      if (error) throw error;

      toast({
        title: "University Selected!",
        description: "Welcome to Symbiote. Let's complete your profile.",
      });

      navigate("/profile");
    } catch (error) {
      console.error('Error updating university:', error);
      toast({
        title: "Error",
        description: "Failed to save university selection. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = () => {
    navigate("/profile");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted p-4">
      <div className="container mx-auto max-w-4xl">
        {/* Header */}
        <div className="text-center pt-8 pb-6">
          <h1 className="text-3xl font-bold text-primary mb-2">Welcome to Symbiote!</h1>
          <p className="text-muted-foreground">
            Let's start by selecting your university to connect you with study partners nearby.
          </p>
        </div>

        {/* Main Content */}
        <Card className="w-full">
          <CardHeader>
            <div className="flex items-center gap-2">
              <MapPin className="h-6 w-6 text-primary" />
              <CardTitle>Select Your University</CardTitle>
            </div>
            <CardDescription>
              Choose your university from the map below or type it manually. This helps us connect you with students from your institution.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* University Map Picker */}
            <div className="space-y-4">
              <UniversityMapPicker
                selectedUniversity={selectedUniversity}
                onUniversitySelect={setSelectedUniversity}
              />
              
              {/* Manual Input */}
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Selected University:
                </label>
                <div className="p-3 border rounded-md bg-muted">
                  {selectedUniversity || "No university selected"}
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <Button 
                onClick={handleContinue}
                disabled={!selectedUniversity.trim() || isLoading}
                className="flex-1"
              >
                {isLoading ? "Saving..." : "Continue to Profile"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <Button 
                variant="outline" 
                onClick={handleSkip}
                disabled={isLoading}
                className="sm:w-auto"
              >
                Skip for Now
              </Button>
            </div>

            <p className="text-xs text-muted-foreground text-center">
              You can always change your university later in your profile settings.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Onboarding;