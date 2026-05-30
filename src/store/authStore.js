import { create } from 'zustand'
import { devtools } from 'zustand/middleware'

const useAuthStore = create(devtools(
  (set) => ({
    user:      null,
    isLoggedIn: false,

    setUser:  (user) => set({ user, isLoggedIn: !!user }, false, 'setUser'),
    logout:   ()     => set({ user: null, isLoggedIn: false }, false, 'logout'),
  }),
  { name: 'AuthStore' }
))

export default useAuthStore
