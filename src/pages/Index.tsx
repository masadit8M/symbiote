import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, MessageSquare, Calendar, Shield, Star, ArrowRight } from "lucide-react";
import UniversityMapPicker from "@/components/UniversityMapPicker";

const Index = () => {
  const { user, loading } = useAuth();

  // Test state for map picker
  const [selectedUniversity, setSelectedUniversity] = useState("");

  // Redirect to dashboard if already logged in
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const features = [
    {
      icon: Users,
      title: "Find Study Partners",
      description: "Connect with students who share your academic interests and goals"
    },
    {
      icon: MessageSquare,
      title: "Secure Messaging",
      description: "Communicate safely with built-in chat and file sharing"
    },
    {
      icon: Calendar,
      title: "Smart Scheduling",
      description: "Coordinate study sessions with integrated calendar tools"
    },
    {
      icon: Shield,
      title: "Safety First",
      description: "Verified profiles, reviews, and reporting ensure a safe environment"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted">
      {/* Header */}
      <header className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-primary">Symbiote</h1>
            <Badge variant="secondary">Beta</Badge>
          </div>
          <Button asChild>
            <a href="/auth">Get Started</a>
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 text-center">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Study Together,
            <br />
            Succeed Together
          </h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Connect with fellow students for collaborative learning. Share knowledge, 
            find study partners, and excel in your academic journey.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="text-lg px-8" asChild>
              <a href="/auth">
                Join Symbiote
                <ArrowRight className="ml-2 h-5 w-5" />
              </a>
            </Button>
            <Button size="lg" variant="outline" className="text-lg px-8">
              Learn More
            </Button>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-4">Why Choose Symbiote?</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Built specifically for students, by students. Our platform makes finding 
            and connecting with study partners safe, easy, and effective.
          </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <Card key={index} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <feature.icon className="h-10 w-10 text-primary mb-4" />
                <CardTitle className="text-xl">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-base">
                  {feature.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Stats Section */}
      <section className="bg-card border-y">
        <div className="container mx-auto px-4 py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div>
              <h3 className="text-4xl font-bold text-primary mb-2">1000+</h3>
              <p className="text-muted-foreground">Active Students</p>
            </div>
            <div>
              <h3 className="text-4xl font-bold text-primary mb-2">50+</h3>
              <p className="text-muted-foreground">Universities</p>
            </div>
            <div>
              <h3 className="text-4xl font-bold text-primary mb-2">5000+</h3>
              <p className="text-muted-foreground">Study Sessions</p>
            </div>
          </div>
        </div>
      </section>

      {/* Test Map Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-4">Test University Map</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Testing the Google Maps integration for university selection.
          </p>
        </div>
        
        <div className="max-w-2xl mx-auto">
          <UniversityMapPicker
            selectedUniversity={selectedUniversity}
            onUniversitySelect={setSelectedUniversity}
          />
          {selectedUniversity && (
            <div className="mt-4 p-4 border rounded-md bg-muted">
              <p className="font-medium">Selected: {selectedUniversity}</p>
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-16 text-center">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold mb-4">Ready to Transform Your Learning?</h2>
          <p className="text-muted-foreground mb-8">
            Join thousands of students who are already using Symbiote to enhance 
            their academic experience and build lasting study partnerships.
          </p>
          
          <div className="flex items-center justify-center space-x-1 mb-8">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="h-5 w-5 fill-yellow-400 text-yellow-400" />
            ))}
            <span className="ml-2 text-muted-foreground">
              Rated 4.9/5 by students
            </span>
          </div>
          
          <Button size="lg" className="text-lg px-8" asChild>
            <a href="/auth">
              Start Learning Together
              <ArrowRight className="ml-2 h-5 w-5" />
            </a>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-card">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center text-muted-foreground">
            <p>&copy; 2024 Symbiote. All rights reserved.</p>
            <p className="mt-2 text-sm">
              Empowering students through collaborative learning
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
