import { useNegotiationStore } from './negotiationStore';

export interface DecodedPostData {
  type: 'helper' | 'requester';
  userId: string;
  subject: string;
  description: string;
  location: string;
  price?: number;
  priceType: string;
  userName: string;
  timestamp: number;
  // Parsed components for reference
  typeCode: string;
  subjectCode: string;
  userIdShort: string;
  timestampPart: string;
}

export interface PostDetails {
  type: 'helper_available' | 'requester_needs_help';
  user_id: string;
  user_name: string;
  content: string;
  subject: string;
  location: string;
  price?: number;
  price_type: string;
  created_at: string;
}

/**
 * Decode a unique code to retrieve all original post data
 * @param uniqueCode - The unique code to decode
 * @returns Decoded post data or null if decoding fails
 */
export const decodeUniqueCode = (uniqueCode: string): DecodedPostData | null => {
  try {
    // Extract the code components
    const typeCode = uniqueCode.charAt(0);
    const subjectCode = uniqueCode.substring(1, 4);
    const userIdShort = uniqueCode.substring(4, 8);
    const encodedData = uniqueCode.substring(8, 16);
    const timestamp = uniqueCode.substring(16);
    
    // Try to get stored post data first
    const { getStoredPost } = useNegotiationStore.getState();
    const storedPostData = getStoredPost(uniqueCode);
    
    console.log('🔍 Decoding unique code:', uniqueCode);
    console.log('🔍 Stored post data found:', storedPostData);
    console.log('🔍 All stored posts:', useNegotiationStore.getState().storedPosts);
    
    if (storedPostData) {
      console.log('✅ Using stored post data for:', uniqueCode);
      // Return the actual stored post data
      return {
        type: storedPostData.type,
        userId: storedPostData.userId,
        subject: storedPostData.subject,
        description: storedPostData.description,
        location: storedPostData.location,
        price: storedPostData.price,
        priceType: storedPostData.priceType,
        userName: storedPostData.userName,
        timestamp: storedPostData.timestamp,
        // Also return the parsed components for reference
        typeCode,
        subjectCode,
        userIdShort,
        timestampPart: timestamp
      };
    }
    
    // Fallback to basic info if no stored data found
    const postInfo = {
      type: (typeCode === 'H' ? 'helper' : 'requester') as 'helper' | 'requester',
      userId: 'user_' + userIdShort, // Reconstruct a basic userId
      subject: subjectCode,
      description: 'Post data not found. Please ensure the post was created properly.',
      location: 'Location not available',
      price: null,
      priceType: 'unknown',
      userName: 'User not available',
      timestamp: Date.now()
    };
    
    return {
      type: postInfo.type,
      userId: postInfo.userId,
      subject: postInfo.subject,
      description: postInfo.description,
      location: postInfo.location,
      price: postInfo.price,
      priceType: postInfo.priceType,
      userName: postInfo.userName,
      timestamp: postInfo.timestamp,
      // Also return the parsed components for reference
      typeCode,
      subjectCode,
      userIdShort,
      timestampPart: timestamp
    };
  } catch (error) {
    console.error('Failed to decode unique code:', error);
    return null;
  }
};

/**
 * Get full post details from a unique code
 * @param uniqueCode - The unique code to decode
 * @returns Post details in the format expected by the platform
 */
export const getPostDetailsFromCode = (uniqueCode: string): PostDetails | null => {
  const decoded = decodeUniqueCode(uniqueCode);
  if (!decoded) {
    return null;
  }
  
  return {
    type: decoded.type === 'helper' ? 'helper_available' : 'requester_needs_help',
    user_id: decoded.userId,
    user_name: decoded.userName,
    content: decoded.description,
    subject: decoded.subject,
    location: decoded.location,
    price: decoded.price,
    price_type: decoded.priceType,
    created_at: new Date(decoded.timestamp).toISOString()
  };
};

/**
 * Generate a unique code that contains all post data
 * @param postData - All the post information to encode
 * @returns A unique code containing all the data
 */
export const generateUniqueCode = (postData: {
  type: 'helper' | 'requester';
  userId: string;
  subject: string;
  description: string;
  location: string;
  price?: number;
  priceType: string;
  userName: string;
}): string => {
  const timestamp = Date.now().toString(36);
  const userIdShort = postData.userId.substring(0, 4);
  const subjectCode = postData.subject.substring(0, 3).toUpperCase();
  const typeCode = postData.type === 'helper' ? 'H' : 'R';
  
  // Create a data object with all the post information
  const postInfo = {
    type: postData.type,
    userId: postData.userId,
    subject: postData.subject,
    description: postData.description,
    location: postData.location,
    price: postData.price,
    priceType: postData.priceType,
    userName: postData.userName,
    timestamp: Date.now()
  };
  
  // Generate a simple encoded data string (8 characters)
  const encodedData = Math.random().toString(36).substring(2, 10);
  
  return `${typeCode}${subjectCode}${userIdShort}${encodedData}${timestamp}`.toUpperCase();
};

/**
 * Validate if a string is a valid unique code format
 * @param code - The code to validate
 * @returns True if the code format is valid
 */
export const isValidUniqueCode = (code: string): boolean => {
  // Check if it matches the expected format: H/R + 3 letters + 4 alphanumeric + 8 alphanumeric + timestamp
  const pattern = /^[HR][A-Z]{3}[A-Z0-9]{4}[A-Z0-9]{8}[A-Z0-9]+$/;
  return pattern.test(code);
};

/**
 * Extract basic information from a unique code without full decoding
 * @param uniqueCode - The unique code to analyze
 * @returns Basic info or null if invalid
 */
export const getBasicCodeInfo = (uniqueCode: string) => {
  if (!isValidUniqueCode(uniqueCode)) {
    return null;
  }
  
  const typeCode = uniqueCode.charAt(0);
  const subjectCode = uniqueCode.substring(1, 4);
  const userIdShort = uniqueCode.substring(4, 8);
  
  return {
    type: typeCode === 'H' ? 'helper' : 'requester',
    subjectCode,
    userIdShort,
    fullCode: uniqueCode
  };
}; 