import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { immer } from 'zustand/middleware/immer'
import { nanoid } from 'nanoid'

const useStore = create(
  persist(
    immer((set, get) => ({
      // --- Notes ---
      notes: [],
      activeNoteId: null,
      searchQuery: '',

      createNote: () => {
        const id = nanoid()
        const now = Date.now()
        set((s) => {
          s.notes.unshift({
            id,
            title: '',
            body: '',
            workspace: s.activeWorkspace === 'all' ? 'personal' : s.activeWorkspace,
            createdAt: now,
            updatedAt: now,
          })
          s.activeNoteId = id
          s.activeView = 'notes'
        })
        return id
      },

      updateNote: (id, updates) => {
        set((s) => {
          const note = s.notes.find((n) => n.id === id)
          if (note) {
            Object.assign(note, updates, { updatedAt: Date.now() })
          }
        })
      },

      deleteNote: (id) => {
        set((s) => {
          s.notes = s.notes.filter((n) => n.id !== id)
          if (s.activeNoteId === id) {
            s.activeNoteId = s.notes[0]?.id || null
          }
          // Also remove organized items sourced from this note
          s.organizedItems = s.organizedItems.filter((i) => i.noteId !== id)
        })
      },

      setActiveNote: (id) => set((s) => { s.activeNoteId = id }),
      setSearchQuery: (q) => set((s) => { s.searchQuery = q }),

      // --- Workspaces ---
      workspaces: ['all', 'personal', 'work', 'side project'],
      activeWorkspace: 'all',

      setActiveWorkspace: (w) => set((s) => { s.activeWorkspace = w }),

      addWorkspace: (name) => {
        set((s) => {
          if (!s.workspaces.includes(name.toLowerCase())) {
            s.workspaces.push(name.toLowerCase())
          }
        })
      },

      // --- AI Folders ---
      aiFolders: [],
      organizedItems: [],
      activeFolderId: null,

      setActiveFolder: (id) => set((s) => {
        s.activeFolderId = id
        s.activeView = 'folder'
      }),

      addAIFolder: (folder) => {
        const id = nanoid()
        set((s) => {
          s.aiFolders.push({ id, ...folder })
        })
        return id
      },

      addFolder: (name, type) => {
        const id = nanoid()
        set((s) => {
          s.aiFolders.push({ id, name, type, icon: null, manual: true })
        })
        return id
      },

      renameFolder: (id, name) => {
        set((s) => {
          const folder = s.aiFolders.find((f) => f.id === id)
          if (folder) folder.name = name
        })
      },

      deleteFolder: (id) => {
        set((s) => {
          s.aiFolders = s.aiFolders.filter((f) => f.id !== id)
          s.organizedItems = s.organizedItems.filter((i) => i.folderId !== id)
          if (s.activeFolderId === id) {
            s.activeFolderId = null
            s.activeView = 'notes'
          }
        })
      },

      addOrganizedItem: (item) => {
        const id = nanoid()
        set((s) => {
          s.organizedItems.push({
            id,
            userEdited: false,
            type: 'todo', // 'todo' | 'note'
            subtasks: [],
            ...item,
          })
        })
        return id
      },

      createItemInFolder: (folderId, content, type = 'todo') => {
        const id = nanoid()
        set((s) => {
          s.organizedItems.push({
            id,
            folderId,
            noteId: null,
            sourceRange: null,
            organizedContent: content,
            userEdited: true,
            type,
            status: 'open',
            priority: 'normal',
            tags: [],
            subtasks: [],
          })
        })
        return id
      },

      updateOrganizedItem: (id, updates) => {
        set((s) => {
          const item = s.organizedItems.find((i) => i.id === id)
          if (item) {
            Object.assign(item, updates)
            if (updates.organizedContent !== undefined) {
              item.userEdited = true
            }
          }
        })
      },

      toggleItemType: (id) => {
        set((s) => {
          const item = s.organizedItems.find((i) => i.id === id)
          if (item) {
            item.type = item.type === 'todo' ? 'note' : 'todo'
          }
        })
      },

      toggleItemDone: (id) => {
        set((s) => {
          const item = s.organizedItems.find((i) => i.id === id)
          if (item) {
            item.status = item.status === 'done' ? 'open' : 'done'
          }
        })
      },

      deleteItem: (id) => {
        set((s) => {
          s.organizedItems = s.organizedItems.filter((i) => i.id !== id)
        })
      },

      // --- Subtasks ---
      addSubtask: (itemId, content) => {
        set((s) => {
          const item = s.organizedItems.find((i) => i.id === itemId)
          if (item) {
            if (!item.subtasks) item.subtasks = []
            item.subtasks.push({ id: nanoid(), content, done: false })
          }
        })
      },

      toggleSubtask: (itemId, subtaskId) => {
        set((s) => {
          const item = s.organizedItems.find((i) => i.id === itemId)
          if (item) {
            const st = item.subtasks?.find((s) => s.id === subtaskId)
            if (st) st.done = !st.done
          }
        })
      },

      removeSubtask: (itemId, subtaskId) => {
        set((s) => {
          const item = s.organizedItems.find((i) => i.id === itemId)
          if (item) {
            item.subtasks = item.subtasks?.filter((s) => s.id !== subtaskId) || []
          }
        })
      },

      // --- Navigation ---
      activeView: 'notes', // 'notes' | 'allItems' | 'allTodos' | 'folder' | 'settings' | 'today' | 'unorganized'
      listViewMode: 'messy', // 'organized' | 'messy' | 'both'
      sidebarCollapsed: false,

      setActiveView: (view) => set((s) => { s.activeView = view }),
      setListViewMode: (mode) => set((s) => { s.listViewMode = mode }),
      toggleSidebar: () => set((s) => { s.sidebarCollapsed = !s.sidebarCollapsed }),

      // --- Folder view ---
      folderSortBy: 'date', // 'date' | 'priority' | 'alpha'
      folderGroupBy: 'none', // 'none' | 'type' | 'status'

      setFolderSortBy: (v) => set((s) => { s.folderSortBy = v }),
      setFolderGroupBy: (v) => set((s) => { s.folderGroupBy = v }),

      // --- Settings ---
      apiKey: '',
      themeMode: 'system', // 'system' | 'light' | 'dark'

      setApiKey: (key) => set((s) => { s.apiKey = key }),
      setThemeMode: (mode) => set((s) => { s.themeMode = mode }),

      // --- AI Status ---
      isOrganizing: false,
      setIsOrganizing: (v) => set((s) => { s.isOrganizing = v }),

      // --- First run ---
      hasSeenFirstRun: false,
      setHasSeenFirstRun: () => set((s) => { s.hasSeenFirstRun = true }),
    })),
    {
      name: 'canvas-store',
      partialize: (state) => ({
        notes: state.notes,
        aiFolders: state.aiFolders,
        organizedItems: state.organizedItems,
        apiKey: state.apiKey,
        themeMode: state.themeMode,
        activeNoteId: state.activeNoteId,
        activeView: state.activeView,
        activeFolderId: state.activeFolderId,
        sidebarCollapsed: state.sidebarCollapsed,
        activeWorkspace: state.activeWorkspace,
        workspaces: state.workspaces,
        listViewMode: state.listViewMode,
        hasSeenFirstRun: state.hasSeenFirstRun,
      }),
    }
  )
)

export default useStore
