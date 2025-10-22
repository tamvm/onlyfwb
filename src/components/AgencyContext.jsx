import React, { createContext, useContext, useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";

const AgencyContext = createContext(null);

export function AgencyProvider({ children }) {
  const [agency, setAgency] = useState(null);
  const [membership, setMembership] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAgencyContext();
  }, []);

  const loadAgencyContext = async () => {
    try {
      const user = await base44.auth.me();
      
      // Get user's agency membership
      const memberships = await base44.entities.AgencyMembership.filter({ user_id: user.id });
      
      if (memberships.length > 0) {
        const userMembership = memberships[0];
        setMembership(userMembership);
        
        // Get agency details
        const agencies = await base44.entities.Agency.list();
        const userAgency = agencies.find(a => a.id === userMembership.agency_id);
        
        if (userAgency) {
          setAgency(userAgency);
        }
      }
    } catch (error) {
      console.error("Error loading agency context:", error);
    } finally {
      setLoading(false);
    }
  };

  const isAdmin = membership?.role === "owner" || membership?.role === "admin" || membership?.role === "staff";
  const isModel = membership?.role === "model";

  const value = {
    agency,
    membership,
    loading,
    isAdmin,
    isModel,
    refreshAgency: loadAgencyContext
  };

  return (
    <AgencyContext.Provider value={value}>
      {children}
    </AgencyContext.Provider>
  );
}

export function useAgency() {
  const context = useContext(AgencyContext);
  if (context === undefined) {
    throw new Error("useAgency must be used within AgencyProvider");
  }
  // Return safe defaults if context is null
  if (!context) {
    return {
      agency: null,
      membership: null,
      loading: true,
      isAdmin: false,
      isModel: false,
      refreshAgency: () => {}
    };
  }
  return context;
}