// Zustand Global State Store
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User, Document, Concept, GalaxyData } from '../types'
import { supabase } from '../lib/supabase'

interface AuthState {
  user: User | null
  session: any | null
  loading: boolean
  setUser: (user: User | null) => void
  setSession: (session: any) => void
  setLoading: (loading: boolean) => void
  signOut: () => Promise<void>
}

interface GalaxyState {
  selectedConcept: Concept | null
  hoveredConcept: Concept | null
  galaxyData: GalaxyData | null
  activeDocumentId: string | null
  cameraTarget: [number, number, number] | null
  isPanelOpen: boolean
  activePanel: 'concept' | 'resources' | 'path' | null
  setSelectedConcept: (concept: Concept | null) => void
  setHoveredConcept: (concept: Concept | null) => void
  setGalaxyData: (data: GalaxyData) => void
  setActiveDocument: (docId: string) => void
  setCameraTarget: (target: [number, number, number] | null) => void
  setIsPanelOpen: (open: boolean) => void
  setActivePanel: (panel: 'concept' | 'resources' | 'path' | null) => void
}

interface AppState {
  documents: Document[]
  setDocuments: (docs: Document[]) => void
  addDocument: (doc: Document) => void
  removeDocument: (docId: string) => void
  isUploading: boolean
  setIsUploading: (v: boolean) => void
  uploadProgress: number
  setUploadProgress: (v: number) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      session: null,
      loading: true,
      setUser: (user) => set({ user }),
      setSession: (session) => set({ session }),
      setLoading: (loading) => set({ loading }),
      signOut: async () => {
        await supabase.auth.signOut()
        set({ user: null, session: null })
      },
    }),
    { name: 'auth-store', partialize: (state) => ({ user: state.user }) }
  )
)

export const useGalaxyStore = create<GalaxyState>()((set) => ({
  selectedConcept: null,
  hoveredConcept: null,
  galaxyData: null,
  activeDocumentId: null,
  cameraTarget: null,
  isPanelOpen: false,
  activePanel: null,
  setSelectedConcept: (concept) => set({ selectedConcept: concept, isPanelOpen: !!concept }),
  setHoveredConcept: (concept) => set({ hoveredConcept: concept }),
  setGalaxyData: (data) => set({ galaxyData: data }),
  setActiveDocument: (docId) => set({ activeDocumentId: docId }),
  setCameraTarget: (target) => set({ cameraTarget: target }),
  setIsPanelOpen: (open) => set({ isPanelOpen: open }),
  setActivePanel: (panel) => set({ activePanel: panel }),
}))

export const useAppStore = create<AppState>()((set) => ({
  documents: [],
  setDocuments: (docs) => set({ documents: docs }),
  addDocument: (doc) => set((state) => ({ documents: [doc, ...state.documents] })),
  removeDocument: (docId) => set((state) => ({
    documents: state.documents.filter((d) => d.id !== docId)
  })),
  isUploading: false,
  setIsUploading: (v) => set({ isUploading: v }),
  uploadProgress: 0,
  setUploadProgress: (v) => set({ uploadProgress: v }),
}))
