import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { decodeUniqueCode, isValidUniqueCode } from "@/lib/uniqueCodeUtils";
import { useNegotiationStore } from "@/lib/negotiationStore";

export default function UniqueCodeDebugger() {
  const [uniqueCode, setUniqueCode] = useState("");
  const [decodedData, setDecodedData] = useState<any>(null);
  const { storedPosts, getStoredPost } = useNegotiationStore();

  const handleDecode = () => {
    if (!uniqueCode.trim()) return;
    
    console.log('🔍 Debug - Input unique code:', uniqueCode.trim());
    console.log('🔍 Debug - Is valid format:', isValidUniqueCode(uniqueCode.trim()));
    
    const decoded = decodeUniqueCode(uniqueCode.trim());
    setDecodedData(decoded);
    
    // Also check what's in the store
    const storedData = getStoredPost(uniqueCode.trim());
    console.log('🔍 Debug - Stored data for code:', uniqueCode.trim(), storedData);
    
    // Show all stored posts
    console.log('🔍 Debug - All stored posts:', storedPosts);
  };

  const handleTestWithKnownCode = () => {
    // Test with a known code from the demo data
    const testCode = "HEC0075EL16V95G2MDLAWM48";
    setUniqueCode(testCode);
    
    console.log('🔍 Debug - Testing with known code:', testCode);
    console.log('🔍 Debug - Is valid format:', isValidUniqueCode(testCode));
    
    const decoded = decodeUniqueCode(testCode);
    setDecodedData(decoded);
    
    const storedData = getStoredPost(testCode);
    console.log('🔍 Debug - Stored data for test code:', storedData);
  };

  const handleAddTestData = () => {
    // Add test data for the specific code you're trying to use
    const { storePost } = useNegotiationStore.getState();
    
    const testPostData = {
      type: 'helper' as const,
      userId: 'user1',
      subject: 'ekonomi pancasila',
      description: 'I am available as a helper for ekonomi pancasila',
      location: 'Malang',
      price: 200000,
      priceType: 'hourly',
      userName: 'atya parker',
      timestamp: Date.now(),
    };
    
    storePost("HEC0075EL16V95G2MDLAWM48", testPostData);
    console.log('🔍 Debug - Added test data for HEC0075EL16V95G2MDLAWM48');
    
    // Refresh the component to show the new data
    window.location.reload();
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Unique Code Debugger</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex space-x-2">
            <Input
              placeholder="Enter unique code..."
              value={uniqueCode}
              onChange={(e) => setUniqueCode(e.target.value.toUpperCase())}
              className="flex-1"
            />
            <Button onClick={handleDecode}>Decode</Button>
            <Button onClick={handleTestWithKnownCode} variant="outline">Test Known Code</Button>
            <Button onClick={handleAddTestData} variant="outline">Add Test Data</Button>
          </div>
          
          {decodedData && (
            <div className="space-y-2">
              <h3 className="font-semibold">Decoded Data:</h3>
              <pre className="bg-gray-100 p-2 rounded text-sm overflow-auto">
                {JSON.stringify(decodedData, null, 2)}
              </pre>
            </div>
          )}
          
          <div className="space-y-2">
            <h3 className="font-semibold">Stored Posts ({storedPosts.length}):</h3>
            {storedPosts.map((post, index) => (
              <div key={index} className="bg-gray-50 p-2 rounded text-sm">
                <div><strong>Code:</strong> {post.unique_code}</div>
                <div><strong>User:</strong> {post.post_data.userName}</div>
                <div><strong>Subject:</strong> {post.post_data.subject}</div>
                <div><strong>Location:</strong> {post.post_data.location}</div>
                <div><strong>Price:</strong> {post.post_data.price}</div>
                <div><strong>Price Type:</strong> {post.post_data.priceType}</div>
              </div>
            ))}
          </div>
          
          <div className="space-y-2">
            <h3 className="font-semibold">Debug Info:</h3>
            <div className="text-sm">
              <p><strong>Total stored posts:</strong> {storedPosts.length}</p>
              <p><strong>Input code:</strong> {uniqueCode || 'None'}</p>
              <p><strong>Is valid format:</strong> {uniqueCode ? isValidUniqueCode(uniqueCode) : 'N/A'}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 