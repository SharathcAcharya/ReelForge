"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { auth } from "@/lib/auth/firebase";
import axios from "axios";

interface AuthContextType {
  user: User | null;
  dbUser: any | null; // Will type this better later or leave as any for now
  loading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  dbUser: null,
  loading: true,
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [dbUser, setDbUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          // Get the Firebase token
          const token = await firebaseUser.getIdToken();
          // Sync with our backend MongoDB to get/create user profile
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
    <AuthContext.Provider value={{ user, dbUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
