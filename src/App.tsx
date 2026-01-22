import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import ProtectedRoute from "@/components/ProtectedRoute";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Onboarding from "./pages/Onboarding";
import Dashboard from "./pages/Dashboard";
import BrowseStudents from "./pages/BrowseStudents";
import Profile from "./pages/Profile";
import Messages from "./pages/Messages";
import Schedule from "./pages/Schedule";
import CreateSession from "./pages/CreateSession";
import NotFound from "./pages/NotFound";
import StudySessions from "./pages/StudySessions";
import StudyPartners from "./pages/StudyPartners";
import AssignmentAuctions from "./pages/AssignmentAuctions";
import HelperMarketplace from "./pages/HelperMarketplace";
import PaymentSettings from "./pages/PaymentSettings";
import ActivityDetails from "./pages/ActivityDetails";
import SimpleNegotiation from "./pages/SimpleNegotiation";
import NegotiationPage from "./pages/NegotiationPage";
import MultiBidderTest from "./pages/MultiBidderTest";
import AgentDashboard from "./pages/AgentDashboard";

import UniqueCodeDebugger from "./components/UniqueCodeDebugger";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/onboarding" element={
              <ProtectedRoute>
                <Onboarding />
              </ProtectedRoute>
            } />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/browse-students" element={
              <ProtectedRoute>
                <BrowseStudents />
              </ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />

            <Route path="/activity/:id" element={
              <ProtectedRoute>
                <ActivityDetails />
              </ProtectedRoute>
            } />
            <Route path="/messages" element={
              <ProtectedRoute>
                <Messages />
              </ProtectedRoute>
            } />
            <Route path="/schedule" element={
              <ProtectedRoute>
                <Schedule />
              </ProtectedRoute>
            } />
            <Route path="/create-session" element={
              <ProtectedRoute>
                <CreateSession />
              </ProtectedRoute>
            } />
            <Route path="/sessions" element={
              <ProtectedRoute>
                <StudySessions />
              </ProtectedRoute>
            } />
            <Route path="/partners" element={
              <ProtectedRoute>
                <StudyPartners />
              </ProtectedRoute>
            } />
            <Route path="/auctions" element={
              <ProtectedRoute>
                <AssignmentAuctions />
              </ProtectedRoute>
            } />
            <Route path="/marketplace" element={
              <ProtectedRoute>
                <HelperMarketplace />
              </ProtectedRoute>
            } />
            <Route path="/simple-negotiation" element={
              <ProtectedRoute>
                <SimpleNegotiation />
              </ProtectedRoute>
            } />
            <Route path="/negotiation" element={
              <ProtectedRoute>
                <NegotiationPage />
              </ProtectedRoute>
            } />
            <Route path="/multi-bidder-test" element={
              <ProtectedRoute>
                <MultiBidderTest />
              </ProtectedRoute>
            } />
            <Route path="/payment-settings" element={
              <ProtectedRoute>
                <PaymentSettings />
              </ProtectedRoute>
            } />
            <Route path="/debug" element={
              <ProtectedRoute>
                <UniqueCodeDebugger />
              </ProtectedRoute>
            } />
            <Route path="/agent" element={<AgentDashboard />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
