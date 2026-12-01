import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useAuth = create(
  persist(
    (set) => ({
      access: null,
      refresh: null,
      user: null,
      // Super admin only: the school they have "opened" ({ id, name, code }),
      // or null while they are on the platform-wide "All schools" view.
      school: null,
      setTokens: (access, refresh) => set({ access, refresh }),
      setUser: (user) => set({ user }),
      openSchool: (school) =>
        set({ school: school ? { id: school.id, name: school.name, code: school.code } : null }),
      closeSchool: () => set({ school: null }),
      logout: () => set({ access: null, refresh: null, user: null, school: null }),
    }),
    { name: "cbc-auth" }
  )
);
