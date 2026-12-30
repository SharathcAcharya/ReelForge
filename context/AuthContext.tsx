"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth } from "@/lib/auth/firebase";
import axios from "axios";

interface AuthContextType {
  user: User | null;
  dbUser: {
    id: string;
    firebaseUID: string;
    email: string;
    name?: string;
    avatar?: string;
    plan: "FREE" | "PRO" | "CREATOR" | "AGENCY";
    credits: number;
    lifetimeFreeReelsUsed: number;
    monthlyReelsUsed: number;
  } | null;
  loading: boolean;
  refreshDbUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  dbUser: null,
  loading: true,
  refreshDbUser: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [dbUser, setDbUser] = useState<AuthContextType["dbUser"]>(null);
  const [loading, setLoading] = useState(true);

  const refreshDbUser = async () => {
    if (!user) return;
    const token = await user.getIdToken();
    const response = await axios.post("/api/auth/sync", {}, { headers: { Authorization: `Bearer ${token}` } });
    setDbUser(response.data.user);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const token = await firebaseUser.getIdToken();
          const res = await axios.post("/api/auth/sync", {}, {
            headers: {
              Authorization: `Bearer ${token}`
            }
          });
          setDbUser(res.data.user);
        } catch (error) {
          console.error("Failed to sync user with database:", error);
        }
      } else {
        setDbUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, dbUser, loading, refreshDbUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
