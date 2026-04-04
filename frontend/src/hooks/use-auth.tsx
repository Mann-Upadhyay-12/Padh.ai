import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const API_BASE_URL = '/api/auth';

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  emailVerified: boolean;
  collegeId?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  googleLogin: (idToken: string) => Promise<{ success: boolean; error?: string }>;
  signup: (firstName: string, lastName: string, email: string, password: string, role?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  authorizedFetch: (url: string, options?: RequestInit) => Promise<Response>;
  verifyEmail: (token: string) => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.FC | React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_details');
  }, []);

  const refreshTokens = useCallback(async () => {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
      logout();
      return null;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (!response.ok) {
        logout();
        return null;
      }

      const data = await response.json();
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);
      return data.access_token;
    } catch (error) {
      logout();
      return null;
    }
  }, [logout]);

  const authorizedFetch = useCallback(async (url: string, options: RequestInit = {}) => {
    let token = localStorage.getItem('access_token');
    
    const headers = new Headers(options.headers || {});
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    
    let response = await fetch(url, { ...options, headers });
    
    if (response.status === 401) {
      // Try refresh
      const newToken = await refreshTokens();
      if (newToken) {
        headers.set('Authorization', `Bearer ${newToken}`);
        response = await fetch(url, { ...options, headers });
      }
    }
    
    return response;
  }, [refreshTokens]);

  useEffect(() => {
    const storedUser = localStorage.getItem('user_details');
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
      } catch (e) {
        logout();
      }
    }
    setLoading(false);
  }, [logout]);

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    // Hardcoded test user bypass
    if (email === "user") {
      const testUser: User = {
        id: "00000000-0000-0000-0000-000000000000",
        email: "test@padh.ai",
        firstName: "Test",
        lastName: "User",
        role: "student",
        emailVerified: true,
      };
      setUser(testUser);
      localStorage.setItem('access_token', 'mock-token');
      localStorage.setItem('refresh_token', 'mock-refresh-token');
      localStorage.setItem('user_details', JSON.stringify(testUser));
      return { success: true };
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `username=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`,
      });

      if (!response.ok) {
        const errorData = await response.json();
        setLoading(false);
        return { success: false, error: errorData.detail || 'Login failed' };
      }

      const data = await response.json();
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);

      const loggedInUser: User = {
        id: data.user.user_id,
        email: data.user.email,
        firstName: data.user.first_name,
        lastName: data.user.last_name,
        role: data.user.role,
        emailVerified: data.user.email_verified,
        collegeId: data.user.college_id,
      };
      
      setUser(loggedInUser);
      localStorage.setItem('user_details', JSON.stringify(loggedInUser));

      setLoading(false);
      return { success: true };
    } catch (error) {
      setLoading(false);
      return { success: false, error: 'Network error' };
    }
  };

  const googleLogin = async (idToken: string): Promise<{ success: boolean; error?: string }> => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/google-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id_token: idToken }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        setLoading(false);
        return { success: false, error: errorData.detail || 'Google login failed' };
      }

      const data = await response.json();
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);

      const loggedInUser: User = {
        id: data.user.user_id,
        email: data.user.email,
        firstName: data.user.first_name,
        lastName: data.user.last_name,
        role: data.user.role,
        emailVerified: data.user.email_verified,
        collegeId: data.user.college_id,
      };
      
      setUser(loggedInUser);
      localStorage.setItem('user_details', JSON.stringify(loggedInUser));

      setLoading(false);
      return { success: true };
    } catch (error) {
      setLoading(false);
      return { success: false, error: 'Network error' };
    }
  };

  const signup = async (firstName: string, lastName: string, email: string, password: string, role: string = 'student'): Promise<{ success: boolean; error?: string }> => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ first_name: firstName, last_name: lastName, email, password, role }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        setLoading(false);
        return { success: false, error: errorData.detail || 'Registration failed' };
      }

      return await login(email, password);
    } catch (error) {
      setLoading(false);
      return { success: false, error: 'Network error' };
    }
  };

  const verifyEmail = async (token: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await fetch(`${API_BASE_URL}/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        return { success: false, error: errorData.detail || 'Verification failed' };
      }

      // Update local user state if needed
      if (user) {
        const updatedUser = { ...user, emailVerified: true };
        setUser(updatedUser);
        localStorage.setItem('user_details', JSON.stringify(updatedUser));
      }

      return { success: true };
    } catch (error) {
      return { success: false, error: 'Network error' };
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, googleLogin, signup, logout, authorizedFetch, verifyEmail }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

