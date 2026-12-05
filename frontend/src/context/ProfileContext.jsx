import { createContext, useContext, useEffect, useState } from "react";

// Backend nemá přihlašování – aplikační profil se posílá v hlavičce
// x-uu-profile. Na frontendu si ho uživatel volí přepínačem v hlavičce
// a pamatujeme si ho v localStorage.
export const PROFILES = {
  Authorities: "Správce",
  Readers: "Skladník"
};

const STORAGE_KEY = "biot.profile";
const DEFAULT_PROFILE = "Authorities";

const ProfileContext = createContext(null);

function readStoredProfile() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored && PROFILES[stored] ? stored : DEFAULT_PROFILE;
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function ProfileProvider({ children }) {
  const [profile, setProfile] = useState(readStoredProfile);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, profile);
    } catch {
      // localStorage nemusí být dostupný – profil pak platí jen do reloadu
    }
  }, [profile]);

  const value = {
    profile,
    setProfile,
    isAuthority: profile === "Authorities"
  };

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfile musí být uvnitř <ProfileProvider>");
  return ctx;
}
