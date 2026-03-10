import { useEffect, useRef, useState, useMemo } from 'react'
import { Panel, Group as PanelGroup, Separator as PanelResizeHandle } from 'react-resizable-panels'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import Highlight from '@tiptap/extension-highlight'
import Link from '@tiptap/extension-link'
import Typography from '@tiptap/extension-typography'
import { Command } from 'cmdk'
import { Toaster, toast } from 'sonner'
import { tinykeys } from 'tinykeys'
import { formatDistanceToNow } from 'date-fns'
import {
  FileText, Search, Plus, Settings, Inbox,
  FolderOpen, Star, Archive, Hash, Sun, Moon,
  Monitor, Sparkles, StickyNote, ChevronRight,
  Bold, Italic, Strikethrough, Code, List, ListOrdered,
  CheckSquare, Square, Quote, Heading1, Heading2, Link as LinkIcon,
  Highlighter, ListChecks, LayoutList, ArrowDownUp,
  Filter, MoreHorizontal, CircleDot, X, Check,
  Repeat, Trash2, ChevronDown, FileEdit,
} from 'lucide-react'
import useStore from './store'
import { scheduleOrganize } from './ai'

// ============================================
// Theme
// ============================================

function useTheme() {
  const themeMode = useStore((s) => s.themeMode)

  useEffect(() => {
    const apply = (mode) => {
      if (mode === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
        document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light')
      } else {
        document.documentElement.setAttribute('data-theme', mode)
      }
    }

    apply(themeMode)

    if (themeMode === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)')
      const handler = () => apply('system')
      mq.addEventListener('change', handler)
      return () => mq.removeEventListener('change', handler)
    }
  }, [themeMode])
}

// ============================================
// First Run — create empty note on first open
// ============================================

function useFirstRun() {
  const hasSeenFirstRun = useStore((s) => s.hasSeenFirstRun)
  const setHasSeenFirstRun = useStore((s) => s.setHasSeenFirstRun)
  const createNote = useStore((s) => s.createNote)
  const notes = useStore((s) => s.notes)

  useEffect(() => {
    if (!hasSeenFirstRun && notes.length === 0) {
      createNote()
      setHasSeenFirstRun()
    }
  }, [])
}

// ============================================
// Workspace Pills
// ============================================

function WorkspacePills() {
  const workspaces = useStore((s) => s.workspaces)
  const activeWorkspace = useStore((s) => s.activeWorkspace)
  const setActiveWorkspace = useStore((s) => s.setActiveWorkspace)

  return (
    <div className="workspace-pills">
      {workspaces.map((w) => (
        <button
          key={w}
          className={`workspace-pill${activeWorkspace === w ? ' active' : ''}`}
          onClick={() => setActiveWorkspace(w)}
        >
          {w === 'all' ? 'All' : w.charAt(0).toUpperCase() + w.slice(1)}
        </button>
      ))}
    </div>
  )
}

// ============================================
// View Toggle Pills
// ============================================

function ViewToggle() {
  const listViewMode = useStore((s) => s.listViewMode)
  const setListViewMode = useStore((s) => s.setListViewMode)

  return (
    <div className="view-toggle">
      {['organized', 'messy', 'both'].map((mode) => (
        <button
          key={mode}
          className={`view-toggle-btn${listViewMode === mode ? ' active' : ''}`}
          onClick={() => setListViewMode(mode)}
        >
          {mode.charAt(0).toUpperCase() + mode.slice(1)}
        </button>
      ))}
    </div>
  )
}

// ============================================
// Sidebar
// ============================================

function Sidebar() {
  const notes = useStore((s) => s.notes)
  const aiFolders = useStore((s) => s.aiFolders)
  const organizedItems = useStore((s) => s.organizedItems)
  const activeView = useStore((s) => s.activeView)
  const activeFolderId = useStore((s) => s.activeFolderId)
  const activeWorkspace = useStore((s) => s.activeWorkspace)
  const setActiveView = useStore((s) => s.setActiveView)
  const setActiveFolder = useStore((s) => s.setActiveFolder)
  const createNote = useStore((s) => s.createNote)
  const addFolder = useStore((s) => s.addFolder)

  // Inline folder creation state
  const [addingFolderType, setAddingFolderType] = useState(null) // 'project' | 'area' | 'resource' | null
  const [newFolderName, setNewFolderName] = useState('')
  const newFolderInputRef = useRef(null)

  useEffect(() => {
    if (addingFolderType && newFolderInputRef.current) {
      newFolderInputRef.current.focus()
    }
  }, [addingFolderType])

  const handleAddFolder = () => {
    if (newFolderName.trim() && addingFolderType) {
      const id = addFolder(newFolderName.trim(), addingFolderType)
      setNewFolderName('')
      setAddingFolderType(null)
      setActiveFolder(id)
    }
  }

  const cancelAddFolder = () => {
    setNewFolderName('')
    setAddingFolderType(null)
  }

  // Filter by workspace
  const wsNotes = activeWorkspace === 'all'
    ? notes
    : notes.filter((n) => n.workspace === activeWorkspace)

  const todoCount = organizedItems.filter((i) => i.type !== 'note' && i.status !== 'done').length

  // Group AI folders by PARA type
  const projects = aiFolders.filter((f) => f.type === 'project')
  const areas = aiFolders.filter((f) => f.type === 'area')
  const resources = aiFolders.filter((f) => f.type === 'resource')
  const archived = aiFolders.filter((f) => f.type === 'archive')
  const [archiveOpen, setArchiveOpen] = useState(false)

  const renderInlineFolderInput = (type) => {
    if (addingFolderType !== type) return null
    return (
      <div className="sidebar-inline-input">
        <input
          ref={newFolderInputRef}
          type="text"
          value={newFolderName}
          onChange={(e) => setNewFolderName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAddFolder()
            if (e.key === 'Escape') cancelAddFolder()
          }}
          placeholder={`New ${type}...`}
        />
        <button className="icon-btn" onClick={handleAddFolder} style={{ width: 20, height: 20 }}>
          <Check style={{ width: 12, height: 12 }} />
        </button>
        <button className="icon-btn" onClick={cancelAddFolder} style={{ width: 20, height: 20 }}>
          <X style={{ width: 12, height: 12 }} />
        </button>
      </div>
    )
  }

  return (
    <div className="sidebar">
      <div className="sidebar-top">
        <span className="sidebar-logo">Canvas</span>
        <button className="icon-btn" onClick={createNote} title="New note">
          <Plus className="icon" />
        </button>
      </div>

      <div className="sidebar-scroll">
        {/* Main nav */}
        <div className="sidebar-section">
          <SidebarItem
            icon={<StickyNote className="icon" />}
            label="Messy Notes"
            count={wsNotes.length}
            active={activeView === 'notes'}
            onClick={() => setActiveView('notes')}
          />
          <SidebarItem
            icon={<LayoutList className="icon" />}
            label="All Items"
            count={organizedItems.length}
            active={activeView === 'allItems'}
            onClick={() => setActiveView('allItems')}
          />
          <SidebarItem
            icon={<ListChecks className="icon" />}
            label="All Todos"
            count={todoCount}
            active={activeView === 'allTodos'}
            onClick={() => setActiveView('allTodos')}
          />
          <SidebarItem
            icon={<Star className="icon" />}
            label="Today's Focus"
            active={activeView === 'today'}
            onClick={() => setActiveView('today')}
          />
          <SidebarItem
            icon={<Inbox className="icon" />}
            label="Unorganized"
            active={activeView === 'unorganized'}
            onClick={() => setActiveView('unorganized')}
          />
        </div>

        {/* PARA: Projects */}
        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <div className="sidebar-section-label">Projects</div>
            <button
              className="icon-btn sidebar-section-add"
              onClick={() => setAddingFolderType(addingFolderType === 'project' ? null : 'project')}
              title="Add project"
            >
              <Plus style={{ width: 12, height: 12 }} />
            </button>
          </div>
          {renderInlineFolderInput('project')}
          {projects.map((f) => (
            <SidebarItem
              key={f.id}
              icon={<CircleDot className="icon" />}
              label={f.name}
              aiFolder={!f.manual}
              count={organizedItems.filter((i) => i.folderId === f.id).length}
              active={activeView === 'folder' && activeFolderId === f.id}
              onClick={() => setActiveFolder(f.id)}
            />
          ))}
          {projects.length === 0 && addingFolderType !== 'project' && (
            <div className="sidebar-empty-hint" onClick={() => setAddingFolderType('project')}>
              + Add project
            </div>
          )}
        </div>

        {/* PARA: Areas */}
        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <div className="sidebar-section-label">Areas</div>
            <button
              className="icon-btn sidebar-section-add"
              onClick={() => setAddingFolderType(addingFolderType === 'area' ? null : 'area')}
              title="Add area"
            >
              <Plus style={{ width: 12, height: 12 }} />
            </button>
          </div>
          {renderInlineFolderInput('area')}
          {areas.map((f) => (
            <SidebarItem
              key={f.id}
              icon={<Hash className="icon" />}
              label={f.name}
              aiFolder={!f.manual}
              count={organizedItems.filter((i) => i.folderId === f.id).length}
              active={activeView === 'folder' && activeFolderId === f.id}
              onClick={() => setActiveFolder(f.id)}
            />
          ))}
          {areas.length === 0 && addingFolderType !== 'area' && (
            <div className="sidebar-empty-hint" onClick={() => setAddingFolderType('area')}>
              + Add area
            </div>
          )}
        </div>

        {/* PARA: Resources */}
        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <div className="sidebar-section-label">Resources</div>
            <button
              className="icon-btn sidebar-section-add"
              onClick={() => setAddingFolderType(addingFolderType === 'resource' ? null : 'resource')}
              title="Add resource"
            >
              <Plus style={{ width: 12, height: 12 }} />
            </button>
          </div>
          {renderInlineFolderInput('resource')}
          {resources.map((f) => (
            <SidebarItem
              key={f.id}
              icon={<FolderOpen className="icon" />}
              label={f.name}
              aiFolder={!f.manual}
              count={organizedItems.filter((i) => i.folderId === f.id).length}
              active={activeView === 'folder' && activeFolderId === f.id}
              onClick={() => setActiveFolder(f.id)}
            />
          ))}
          {resources.length === 0 && addingFolderType !== 'resource' && (
            <div className="sidebar-empty-hint" onClick={() => setAddingFolderType('resource')}>
              + Add resource
            </div>
          )}
        </div>

        {/* PARA: Archive — collapsed by default */}
        <div className="sidebar-section">
          <button
            className="sidebar-section-label sidebar-section-toggle"
            onClick={() => setArchiveOpen(!archiveOpen)}
          >
            <ChevronRight
              className="icon"
              style={{
                width: 10, height: 10,
                transform: archiveOpen ? 'rotate(90deg)' : 'none',
                transition: 'transform 0.15s ease',
              }}
            />
            Archive
          </button>
          {archiveOpen && archived.map((f) => (
            <SidebarItem
              key={f.id}
              icon={<Archive className="icon" />}
              label={f.name}
              aiFolder={!f.manual}
              active={activeView === 'folder' && activeFolderId === f.id}
              onClick={() => setActiveFolder(f.id)}
            />
          ))}
        </div>
      </div>

      <div className="sidebar-footer">
        <SidebarItem
          icon={<Settings className="icon" />}
          label="Settings"
          active={activeView === 'settings'}
          onClick={() => setActiveView('settings')}
        />
      </div>
    </div>
  )
}

function SidebarItem({ icon, label, count, active, onClick, aiFolder }) {
  return (
    <button className={`sidebar-item${active ? ' active' : ''}`} onClick={onClick}>
      {icon}
      <span className="label">{label}</span>
      {aiFolder && <span className="ai-dot" />}
      {count !== undefined && count > 0 && <span className="count">{count}</span>}
    </button>
  )
}

// ============================================
// Note List
// ============================================

function NoteList() {
  const notes = useStore((s) => s.notes)
  const activeNoteId = useStore((s) => s.activeNoteId)
  const searchQuery = useStore((s) => s.searchQuery)
  const activeWorkspace = useStore((s) => s.activeWorkspace)
  const organizedItems = useStore((s) => s.organizedItems)
  const listViewMode = useStore((s) => s.listViewMode)
  const setActiveNote = useStore((s) => s.setActiveNote)
  const setSearchQuery = useStore((s) => s.setSearchQuery)
  const createNote = useStore((s) => s.createNote)

  // Filter by workspace
  const wsNotes = useMemo(() => {
    const base = activeWorkspace === 'all' ? notes : notes.filter((n) => n.workspace === activeWorkspace)
    if (!searchQuery.trim()) return base
    const q = searchQuery.toLowerCase()
    return base.filter(
      (n) => n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q)
    )
  }, [notes, searchQuery, activeWorkspace])

  // Get organized items for a note (used in "both" view)
  const getItemsForNote = (noteId) =>
    organizedItems.filter((i) => i.noteId === noteId)

  return (
    <div className="note-list">
      <div className="note-list-header">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="note-list-title">Notes</div>
          <button className="icon-btn" onClick={createNote} title="New note">
            <Plus className="icon" />
          </button>
        </div>
        <div className="note-list-search">
          <Search className="icon" />
          <input
            type="text"
            placeholder="Search notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <ViewToggle />
      </div>

      <div className="note-list-scroll">
        {wsNotes.length === 0 ? (
          <div className="empty-state" style={{ padding: '40px 20px' }}>
            <FileText className="icon" />
            <h3>{searchQuery ? 'No matches' : 'No notes yet'}</h3>
            <p>{searchQuery ? 'Try a different search' : 'Press Cmd+N to create one'}</p>
          </div>
        ) : (
          <>
            {/* Messy view — raw notes */}
            {(listViewMode === 'messy' || listViewMode === 'both') && wsNotes.map((note) => (
              <div key={note.id}>
                <div
                  className={`note-item${note.id === activeNoteId ? ' active' : ''}`}
                  onClick={() => setActiveNote(note.id)}
                >
                  <div className="note-item-title">
                    {note.title || 'Untitled'}
                  </div>
                  <div className="note-item-preview">
                    {note.body
                      ? note.body.replace(/<[^>]*>/g, '').slice(0, 80)
                      : 'Empty note'}
                  </div>
                  <div className="note-item-meta">
                    {formatDistanceToNow(note.updatedAt, { addSuffix: true })}
                  </div>
                </div>

                {/* "Both" view — show organized items nested under note */}
                {listViewMode === 'both' && getItemsForNote(note.id).length > 0 && (
                  <div className="note-item-children">
                    {getItemsForNote(note.id).map((item) => (
                      <div key={item.id} className="note-item-child">
                        <Sparkles style={{ width: 10, height: 10, color: 'var(--accent)', flexShrink: 0 }} />
                        <span>{item.organizedContent}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {/* Organized view — items grouped by folder */}
            {listViewMode === 'organized' && (
              <OrganizedListView />
            )}
          </>
        )}
      </div>
    </div>
  )
}

function OrganizedListView() {
  const aiFolders = useStore((s) => s.aiFolders)
  const organizedItems = useStore((s) => s.organizedItems)
  const setActiveFolder = useStore((s) => s.setActiveFolder)

  if (organizedItems.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '40px 20px' }}>
        <Sparkles className="icon" />
        <h3>Nothing organized yet</h3>
        <p>Write some notes and AI will organize them</p>
      </div>
    )
  }

  return (
    <>
      {aiFolders.map((folder) => {
        const items = organizedItems.filter((i) => i.folderId === folder.id)
        if (items.length === 0) return null
        return (
          <div key={folder.id} className="organized-group">
            <button
              className="organized-group-header"
              onClick={() => setActiveFolder(folder.id)}
            >
              <span className="ai-dot" />
              <span>{folder.name}</span>
              <span className="count">{items.length}</span>
              <ChevronRight style={{ width: 12, height: 12, marginLeft: 'auto', color: 'var(--text-tertiary)' }} />
            </button>
            {items.slice(0, 3).map((item) => (
              <div key={item.id} className="organized-group-item">
                {item.organizedContent}
              </div>
            ))}
            {items.length > 3 && (
              <div className="organized-group-more" onClick={() => setActiveFolder(folder.id)}>
                +{items.length - 3} more
              </div>
            )}
          </div>
        )
      })}
    </>
  )
}

// ============================================
// Floating Toolbar (appears on text selection)
// ============================================

function FloatingToolbar({ editor }) {
  const [pos, setPos] = useState(null)

  useEffect(() => {
    if (!editor) return

    const updateToolbar = () => {
      const { from, to, empty } = editor.state.selection
      if (empty) {
        setPos(null)
        return
      }

      // Get position from the editor DOM
      const view = editor.view
      const start = view.coordsAtPos(from)
      const end = view.coordsAtPos(to)
      const editorRect = view.dom.closest('.editor-body')?.getBoundingClientRect()
      if (!editorRect) return

      setPos({
        top: start.top - editorRect.top - 44,
        left: (start.left + end.left) / 2 - editorRect.left,
      })
    }

    editor.on('selectionUpdate', updateToolbar)
    editor.on('blur', () => setPos(null))
    return () => {
      editor.off('selectionUpdate', updateToolbar)
      editor.off('blur', () => setPos(null))
    }
  }, [editor])

  if (!pos) return null

  const sz = { width: 14, height: 14 }

  const actions = [
    { icon: Bold, cmd: () => editor.chain().focus().toggleBold().run(), active: editor.isActive('bold') },
    { icon: Italic, cmd: () => editor.chain().focus().toggleItalic().run(), active: editor.isActive('italic') },
    { icon: Strikethrough, cmd: () => editor.chain().focus().toggleStrike().run(), active: editor.isActive('strike') },
    { icon: Code, cmd: () => editor.chain().focus().toggleCode().run(), active: editor.isActive('code') },
    { icon: Highlighter, cmd: () => editor.chain().focus().toggleHighlight().run(), active: editor.isActive('highlight') },
    'divider',
    { icon: Heading1, cmd: () => editor.chain().focus().toggleHeading({ level: 1 }).run(), active: editor.isActive('heading', { level: 1 }) },
    { icon: Heading2, cmd: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), active: editor.isActive('heading', { level: 2 }) },
    'divider',
    { icon: List, cmd: () => editor.chain().focus().toggleBulletList().run(), active: editor.isActive('bulletList') },
    { icon: ListOrdered, cmd: () => editor.chain().focus().toggleOrderedList().run(), active: editor.isActive('orderedList') },
    { icon: CheckSquare, cmd: () => editor.chain().focus().toggleTaskList().run(), active: editor.isActive('taskList') },
    { icon: Quote, cmd: () => editor.chain().focus().toggleBlockquote().run(), active: editor.isActive('blockquote') },
  ]

  return (
    <div
      className="bubble-menu"
      style={{
        position: 'absolute',
        top: pos.top,
        left: pos.left,
        transform: 'translateX(-50%)',
        zIndex: 50,
      }}
    >
      {actions.map((a, i) =>
        a === 'divider' ? (
          <div key={i} className="bubble-divider" />
        ) : (
          <button
            key={i}
            onMouseDown={(e) => { e.preventDefault(); a.cmd() }}
            className={a.active ? 'active' : ''}
          >
            <a.icon style={sz} />
          </button>
        )
      )}
    </div>
  )
}

// ============================================
// Editor with Floating Toolbar
// ============================================

function Editor() {
  const activeNoteId = useStore((s) => s.activeNoteId)
  const notes = useStore((s) => s.notes)
  const updateNote = useStore((s) => s.updateNote)
  const organizedItems = useStore((s) => s.organizedItems)
  const aiFolders = useStore((s) => s.aiFolders)
  const isOrganizing = useStore((s) => s.isOrganizing)
  const setActiveFolder = useStore((s) => s.setActiveFolder)
  const activeNote = notes.find((n) => n.id === activeNoteId)

  const titleRef = useRef(null)
  const skipNextUpdate = useRef(false)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Placeholder.configure({
        placeholder: 'Start writing...',
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Highlight,
      Link.configure({ openOnClick: true }),
      Typography,
    ],
    content: activeNote?.body || '',
    onUpdate: ({ editor }) => {
      if (skipNextUpdate.current) {
        skipNextUpdate.current = false
        return
      }
      if (activeNoteId) {
        updateNote(activeNoteId, { body: editor.getHTML() })
        scheduleOrganize()
      }
    },
    editorProps: {
      attributes: {
        class: 'tiptap',
      },
    },
  })

  // Sync editor content when switching notes
  useEffect(() => {
    if (editor && activeNote) {
      const currentContent = editor.getHTML()
      if (currentContent !== activeNote.body) {
        skipNextUpdate.current = true
        editor.commands.setContent(activeNote.body || '', false)
      }
    }
  }, [activeNoteId, editor])

  // Focus title on new empty note
  useEffect(() => {
    if (activeNote && !activeNote.title && !activeNote.body && titleRef.current) {
      titleRef.current.focus()
    }
  }, [activeNoteId])

  // Get organized items from this note
  const noteItems = useMemo(() =>
    organizedItems.filter((i) => i.noteId === activeNoteId),
    [organizedItems, activeNoteId]
  )

  if (!activeNote) {
    return (
      <div className="editor-pane">
        <div className="empty-state">
          <StickyNote className="icon" />
          <h3>No note selected</h3>
          <p>Select a note or create a new one</p>
        </div>
      </div>
    )
  }

  const handleTitleChange = (e) => {
    updateNote(activeNoteId, { title: e.target.value })
  }

  const handleTitleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      editor?.commands.focus('start')
    }
  }

  return (
    <div className="editor-pane">
      <div className="editor-header">
        <input
          ref={titleRef}
          className="editor-title"
          type="text"
          value={activeNote.title}
          onChange={handleTitleChange}
          onKeyDown={handleTitleKeyDown}
          placeholder="Untitled"
        />
        <div className="editor-meta">
          <span>{formatDistanceToNow(activeNote.updatedAt, { addSuffix: true })}</span>
          <span>&middot;</span>
          <span>{activeNote.body ? activeNote.body.replace(/<[^>]*>/g, '').split(/\s+/).filter(Boolean).length : 0} words</span>
        </div>
      </div>

      <div className="editor-body">
        <EditorContent editor={editor} />

        {/* Floating toolbar on text selection (Medium/Notion style) */}
        {editor && <FloatingToolbar editor={editor} />}

        {/* Organized items from this note */}
        {noteItems.length > 0 && (
          <div className="editor-organized-items">
            <div className="editor-organized-header">
              <Sparkles style={{ width: 12, height: 12, color: 'var(--accent)' }} />
              <span>Organized from this note</span>
            </div>
            {noteItems.map((item) => {
              const folder = aiFolders.find((f) => f.id === item.folderId)
              return (
                <div
                  key={item.id}
                  className="editor-organized-item"
                  onClick={() => setActiveFolder(item.folderId)}
                >
                  <div className="editor-organized-item-content">{item.organizedContent}</div>
                  {folder && (
                    <div className="editor-organized-item-folder">
                      <FolderOpen style={{ width: 10, height: 10 }} />
                      {folder.name}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Organizing indicator at bottom of editor */}
      {isOrganizing && (
        <div className="organizing-bar">
          <span className="dot" />
          organizing...
        </div>
      )}
    </div>
  )
}

// ============================================
// Folder View (AI organized items)
// ============================================

function FolderView() {
  const activeFolderId = useStore((s) => s.activeFolderId)
  const aiFolders = useStore((s) => s.aiFolders)
  const organizedItems = useStore((s) => s.organizedItems)
  const notes = useStore((s) => s.notes)
  const setActiveView = useStore((s) => s.setActiveView)
  const setActiveNote = useStore((s) => s.setActiveNote)
  const toggleItemDone = useStore((s) => s.toggleItemDone)
  const toggleItemType = useStore((s) => s.toggleItemType)
  const deleteItem = useStore((s) => s.deleteItem)
  const createItemInFolder = useStore((s) => s.createItemInFolder)
  const addSubtask = useStore((s) => s.addSubtask)
  const toggleSubtask = useStore((s) => s.toggleSubtask)
  const removeSubtask = useStore((s) => s.removeSubtask)
  const folderSortBy = useStore((s) => s.folderSortBy)
  const setFolderSortBy = useStore((s) => s.setFolderSortBy)

  const [addingItem, setAddingItem] = useState(false)
  const [newItemContent, setNewItemContent] = useState('')
  const [newItemType, setNewItemType] = useState('todo')
  const [expandedItemId, setExpandedItemId] = useState(null)
  const [addingSubtaskId, setAddingSubtaskId] = useState(null)
  const [newSubtaskContent, setNewSubtaskContent] = useState('')
  const newItemRef = useRef(null)
  const newSubtaskRef = useRef(null)

  const folder = aiFolders.find((f) => f.id === activeFolderId)
  const items = useMemo(() => {
    let list = organizedItems.filter((i) => i.folderId === activeFolderId)
    if (folderSortBy === 'priority') {
      const order = { high: 0, p1: 0, normal: 1, low: 2 }
      list = [...list].sort((a, b) => (order[a.priority] ?? 1) - (order[b.priority] ?? 1))
    } else if (folderSortBy === 'alpha') {
      list = [...list].sort((a, b) => a.organizedContent.localeCompare(b.organizedContent))
    }
    return list
  }, [organizedItems, activeFolderId, folderSortBy])

  useEffect(() => {
    if (addingItem && newItemRef.current) newItemRef.current.focus()
  }, [addingItem])

  useEffect(() => {
    if (addingSubtaskId && newSubtaskRef.current) newSubtaskRef.current.focus()
  }, [addingSubtaskId])

  if (!folder) {
    return (
      <div className="editor-pane">
        <div className="empty-state">
          <FolderOpen className="icon" />
          <h3>Folder not found</h3>
        </div>
      </div>
    )
  }

  const goToSource = (noteId) => {
    if (!noteId) return
    setActiveNote(noteId)
    setActiveView('notes')
  }

  const handleCreateItem = () => {
    if (newItemContent.trim()) {
      createItemInFolder(activeFolderId, newItemContent.trim(), newItemType)
      setNewItemContent('')
      setNewItemType('todo')
      // Keep input open for quick add
    }
  }

  const handleAddSubtask = (itemId) => {
    if (newSubtaskContent.trim()) {
      addSubtask(itemId, newSubtaskContent.trim())
      setNewSubtaskContent('')
      // Keep input open
    }
  }

  return (
    <div className="editor-pane">
      <div className="folder-header">
        <h2 className="folder-title">{folder.name}</h2>
        <p className="folder-meta">
          {items.length} item{items.length !== 1 ? 's' : ''} &middot; {folder.type}
          {folder.manual && ' · manual'}
        </p>
        {/* Folder toolbar */}
        <div className="folder-toolbar">
          <button
            className="icon-btn"
            title="Add item"
            onClick={() => setAddingItem(!addingItem)}
          >
            <Plus className="icon" />
          </button>
          <select
            className="folder-sort-select"
            value={folderSortBy}
            onChange={(e) => setFolderSortBy(e.target.value)}
          >
            <option value="date">Date</option>
            <option value="priority">Priority</option>
            <option value="alpha">A-Z</option>
          </select>
        </div>
      </div>

      <div className="folder-items">
        {/* Inline item creation */}
        {addingItem && (
          <div className="folder-add-item">
            <div className="folder-add-item-row">
              <button
                className="folder-add-type-btn"
                onClick={() => setNewItemType(newItemType === 'todo' ? 'note' : 'todo')}
                title={`Type: ${newItemType}. Click to switch.`}
              >
                {newItemType === 'todo'
                  ? <Square style={{ width: 14, height: 14, color: 'var(--text-tertiary)' }} />
                  : <FileEdit style={{ width: 14, height: 14, color: 'var(--text-tertiary)' }} />
                }
              </button>
              <input
                ref={newItemRef}
                type="text"
                className="folder-add-item-input"
                placeholder={newItemType === 'todo' ? 'New todo...' : 'New note...'}
                value={newItemContent}
                onChange={(e) => setNewItemContent(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateItem()
                  if (e.key === 'Escape') { setAddingItem(false); setNewItemContent('') }
                }}
              />
              <button className="icon-btn" onClick={() => { setAddingItem(false); setNewItemContent('') }} style={{ width: 20, height: 20 }}>
                <X style={{ width: 12, height: 12 }} />
              </button>
            </div>
            <div className="folder-add-item-hint">
              Press Enter to add · {newItemType === 'todo' ? 'Todo' : 'Note'}
            </div>
          </div>
        )}

        {items.length === 0 && !addingItem ? (
          <div className="empty-state" style={{ height: 'auto', paddingTop: 60 }}>
            <Sparkles className="icon" />
            <h3>No items yet</h3>
            <p>Click + to add items, or write messy notes and AI will organize them here</p>
          </div>
        ) : (
          items.map((item) => {
            const sourceNote = notes.find((n) => n.id === item.noteId)
            const isExpanded = expandedItemId === item.id
            const isTodo = item.type !== 'note'
            const subtasks = item.subtasks || []
            const doneSubtasks = subtasks.filter((s) => s.done).length

            return (
              <div
                key={item.id}
                className={`folder-item-wrapper${isExpanded ? ' expanded' : ''}`}
              >
                <div className={`folder-item${item.status === 'done' ? ' done' : ''}`}>
                  {/* Checkbox or note icon */}
                  {isTodo ? (
                    <button
                      className="folder-item-check"
                      onClick={() => toggleItemDone(item.id)}
                    >
                      {item.status === 'done'
                        ? <CheckSquare style={{ width: 14, height: 14, color: 'var(--accent)' }} />
                        : <Square style={{ width: 14, height: 14, color: 'var(--text-tertiary)' }} />
                      }
                    </button>
                  ) : (
                    <span className="folder-item-type-icon">
                      <FileEdit style={{ width: 14, height: 14, color: 'var(--text-tertiary)' }} />
                    </span>
                  )}

                  <div className="folder-item-body" onClick={() => setExpandedItemId(isExpanded ? null : item.id)}>
                    <div className="folder-item-content">{item.organizedContent}</div>
                    <div className="folder-item-meta">
                      <span className="item-type-badge">{isTodo ? 'todo' : 'note'}</span>
                      {item.priority === 'high' && <span className="priority-tag high">P1</span>}
                      {item.tags?.map((t) => (
                        <span key={t} className="item-tag">{t}</span>
                      ))}
                      {subtasks.length > 0 && (
                        <span className="subtask-count">{doneSubtasks}/{subtasks.length}</span>
                      )}
                      {sourceNote && (
                        <span className="source-link" onClick={(e) => { e.stopPropagation(); goToSource(item.noteId) }}>
                          <FileText style={{ width: 10, height: 10 }} />
                          {sourceNote.title || 'Untitled'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Expand chevron */}
                  <button
                    className="icon-btn"
                    onClick={() => setExpandedItemId(isExpanded ? null : item.id)}
                    style={{ width: 24, height: 24 }}
                  >
                    <ChevronDown style={{
                      width: 12, height: 12,
                      transform: isExpanded ? 'rotate(180deg)' : 'none',
                      transition: 'transform 0.15s ease',
                    }} />
                  </button>
                </div>

                {/* Expanded: actions + subtasks */}
                {isExpanded && (
                  <div className="folder-item-expanded">
                    {/* Actions row */}
                    <div className="folder-item-actions">
                      <button
                        className="folder-item-action"
                        onClick={() => toggleItemType(item.id)}
                        title={`Convert to ${isTodo ? 'note' : 'todo'}`}
                      >
                        <Repeat style={{ width: 12, height: 12 }} />
                        Convert to {isTodo ? 'note' : 'todo'}
                      </button>
                      <button
                        className="folder-item-action"
                        onClick={() => { setAddingSubtaskId(item.id); setNewSubtaskContent('') }}
                      >
                        <Plus style={{ width: 12, height: 12 }} />
                        Add subtask
                      </button>
                      <button
                        className="folder-item-action danger"
                        onClick={() => { deleteItem(item.id); setExpandedItemId(null) }}
                      >
                        <Trash2 style={{ width: 12, height: 12 }} />
                        Delete
                      </button>
                    </div>

                    {/* Subtasks */}
                    {subtasks.length > 0 && (
                      <div className="subtask-list">
                        {subtasks.map((st) => (
                          <div key={st.id} className={`subtask-item${st.done ? ' done' : ''}`}>
                            <button
                              className="subtask-check"
                              onClick={() => toggleSubtask(item.id, st.id)}
                            >
                              {st.done
                                ? <CheckSquare style={{ width: 12, height: 12, color: 'var(--accent)' }} />
                                : <Square style={{ width: 12, height: 12, color: 'var(--text-tertiary)' }} />
                              }
                            </button>
                            <span className="subtask-text">{st.content}</span>
                            <button
                              className="icon-btn subtask-remove"
                              onClick={() => removeSubtask(item.id, st.id)}
                              style={{ width: 18, height: 18 }}
                            >
                              <X style={{ width: 10, height: 10 }} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add subtask input */}
                    {addingSubtaskId === item.id && (
                      <div className="subtask-add">
                        <input
                          ref={newSubtaskRef}
                          type="text"
                          className="subtask-add-input"
                          placeholder="Subtask..."
                          value={newSubtaskContent}
                          onChange={(e) => setNewSubtaskContent(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleAddSubtask(item.id)
                            if (e.key === 'Escape') setAddingSubtaskId(null)
                          }}
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

// ============================================
// All Items View
// ============================================

function AllItemsView() {
  const organizedItems = useStore((s) => s.organizedItems)
  const aiFolders = useStore((s) => s.aiFolders)
  const setActiveFolder = useStore((s) => s.setActiveFolder)

  return (
    <div className="editor-pane" style={{ padding: '24px 40px', overflowY: 'auto' }}>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 4 }}>All Items</h2>
      <p style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 24 }}>
        {organizedItems.length} total items across {aiFolders.length} folders
      </p>
      {organizedItems.length === 0 ? (
        <div className="empty-state" style={{ height: 'auto', paddingTop: 60 }}>
          <LayoutList className="icon" />
          <h3>No items yet</h3>
          <p>Write some notes and AI will create organized items</p>
        </div>
      ) : (
        aiFolders.map((folder) => {
          const items = organizedItems.filter((i) => i.folderId === folder.id)
          if (items.length === 0) return null
          return (
            <div key={folder.id} style={{ marginBottom: 24 }}>
              <button
                className="organized-group-header"
                onClick={() => setActiveFolder(folder.id)}
                style={{ marginBottom: 8 }}
              >
                <span className="ai-dot" />
                <span style={{ fontWeight: 500 }}>{folder.name}</span>
                <span className="count">{items.length}</span>
                <ChevronRight style={{ width: 12, height: 12, marginLeft: 'auto', color: 'var(--text-tertiary)' }} />
              </button>
              {items.map((item) => (
                <div key={item.id} className="organized-group-item">
                  {item.organizedContent}
                </div>
              ))}
            </div>
          )
        })
      )}
    </div>
  )
}

// ============================================
// All Todos View
// ============================================

function AllTodosView() {
  const organizedItems = useStore((s) => s.organizedItems)
  const toggleItemDone = useStore((s) => s.toggleItemDone)
  const [groupBy, setGroupBy] = useState('status') // 'status' | 'priority' | 'flat'

  const todos = organizedItems.filter((i) => i.type !== 'note')
  const open = todos.filter((t) => t.status !== 'done')
  const done = todos.filter((t) => t.status === 'done')

  return (
    <div className="editor-pane" style={{ padding: '24px 40px', overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 4 }}>All Todos</h2>
          <p style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
            {open.length} open &middot; {done.length} done
          </p>
        </div>
        <div className="view-toggle" style={{ marginTop: 0 }}>
          {['status', 'priority', 'flat'].map((v) => (
            <button
              key={v}
              className={`view-toggle-btn${groupBy === v ? ' active' : ''}`}
              onClick={() => setGroupBy(v)}
            >
              {v.charAt(0).toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {todos.length === 0 ? (
        <div className="empty-state" style={{ height: 'auto', paddingTop: 60 }}>
          <ListChecks className="icon" />
          <h3>No todos yet</h3>
          <p>AI will extract todos from your notes</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {open.map((item) => (
            <TodoItem key={item.id} item={item} onToggle={toggleItemDone} />
          ))}
          {done.length > 0 && (
            <>
              <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 16, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>
                Done
              </div>
              {done.map((item) => (
                <TodoItem key={item.id} item={item} onToggle={toggleItemDone} />
              ))}
            </>
          )}
        </div>
      )}
    </div>
  )
}

function TodoItem({ item, onToggle }) {
  return (
    <div className={`todo-item${item.status === 'done' ? ' done' : ''}`}>
      <button className="todo-check" onClick={() => onToggle(item.id)}>
        <CheckSquare style={{
          width: 14, height: 14,
          color: item.status === 'done' ? 'var(--accent)' : 'var(--text-tertiary)',
        }} />
      </button>
      <span className="todo-text">{item.organizedContent}</span>
      {item.priority === 'high' && <span className="priority-tag high">P1</span>}
    </div>
  )
}

// ============================================
// Today's Focus
// ============================================

function TodayFocus() {
  const organizedItems = useStore((s) => s.organizedItems)
  // Top 3 items by priority
  const focusItems = organizedItems
    .filter((i) => i.status !== 'done' && (i.priority === 'high' || i.priority === 'p1'))
    .slice(0, 3)

  // Fallback: if no high-priority, show most recent 3
  const displayItems = focusItems.length > 0
    ? focusItems
    : organizedItems.filter((i) => i.status !== 'done').slice(0, 3)

  return (
    <div className="editor-pane" style={{ padding: '24px 40px' }}>
      <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 4 }}>Today's Focus</h2>
      <p style={{ fontSize: 12, color: 'var(--text-tertiary)', marginBottom: 24 }}>
        {focusItems.length > 0 ? 'Your top priorities' : 'Your most recent items'}
      </p>
      {displayItems.length === 0 ? (
        <div className="empty-state" style={{ height: 'auto', paddingTop: 60 }}>
          <Star className="icon" />
          <h3>Nothing urgent</h3>
          <p>Write some notes and AI will surface what matters</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {displayItems.map((item, i) => (
            <div key={item.id} className="focus-card">
              <span className="focus-num">{i + 1}</span>
              <div>
                <div style={{ fontSize: 14, fontWeight: 500 }}>{item.organizedContent}</div>
                {item.tags?.length > 0 && (
                  <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
                    {item.tags.map((t) => (
                      <span key={t} className="item-tag">{t}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ============================================
// Settings
// ============================================

function SettingsPage() {
  const apiKey = useStore((s) => s.apiKey)
  const setApiKey = useStore((s) => s.setApiKey)
  const themeMode = useStore((s) => s.themeMode)
  const setThemeMode = useStore((s) => s.setThemeMode)

  return (
    <div className="settings-page">
      <h2>Settings</h2>

      <div className="settings-section">
        <h3>Appearance</h3>
        <div className="settings-row">
          <div className="settings-row-info">
            <span className="settings-row-label">Theme</span>
          </div>
          <div className="theme-selector">
            {[
              { mode: 'system', icon: Monitor, label: 'System' },
              { mode: 'light', icon: Sun, label: 'Light' },
              { mode: 'dark', icon: Moon, label: 'Dark' },
            ].map(({ mode, icon: Icon, label }) => (
              <button
                key={mode}
                className={`theme-option${themeMode === mode ? ' active' : ''}`}
                onClick={() => setThemeMode(mode)}
              >
                <Icon style={{ width: 12, height: 12, marginRight: 4, verticalAlign: -1 }} />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="settings-section">
        <h3>AI Integration</h3>
        <p className="hint">
          Your API key is stored locally and never sent to any server except Anthropic's API.
        </p>
        <input
          className="settings-input"
          type="password"
          placeholder="sk-ant-..."
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
        />
      </div>

      <div className="settings-section">
        <h3>Keyboard Shortcuts</h3>
        {[
          ['New note', 'Cmd+N'],
          ['Search / Command palette', 'Cmd+K'],
          ['Toggle sidebar', 'Cmd+/'],
          ['Toggle theme', 'Cmd+Shift+L'],
          ['Delete note', 'Cmd+Backspace'],
        ].map(([label, key]) => (
          <div key={label} className="settings-row">
            <span className="settings-row-label">{label}</span>
            <span style={{ fontSize: 12, color: 'var(--text-tertiary)', fontFamily: 'var(--font-mono)' }}>{key}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ============================================
// Command Palette
// ============================================

function CommandPalette({ open, onClose }) {
  const notes = useStore((s) => s.notes)
  const aiFolders = useStore((s) => s.aiFolders)
  const setActiveNote = useStore((s) => s.setActiveNote)
  const setActiveView = useStore((s) => s.setActiveView)
  const setActiveFolder = useStore((s) => s.setActiveFolder)
  const createNote = useStore((s) => s.createNote)
  const themeMode = useStore((s) => s.themeMode)
  const setThemeMode = useStore((s) => s.setThemeMode)

  if (!open) return null

  const goToNote = (id) => { setActiveNote(id); setActiveView('notes'); onClose() }
  const goToFolder = (id) => { setActiveFolder(id); onClose() }

  return (
    <div className="command-backdrop" onClick={onClose}>
      <div className="command-dialog" onClick={(e) => e.stopPropagation()}>
        <Command>
          <Command.Input placeholder="Search notes, commands..." autoFocus />
          <Command.List>
            <Command.Empty>Nothing found.</Command.Empty>

            <Command.Group heading="Actions">
              <Command.Item onSelect={() => { createNote(); onClose() }}>
                <Plus className="icon" />
                New note
                <span className="shortcut"><kbd>Cmd</kbd><kbd>N</kbd></span>
              </Command.Item>
              <Command.Item onSelect={() => {
                const modes = ['system', 'light', 'dark']
                const next = modes[(modes.indexOf(themeMode) + 1) % modes.length]
                setThemeMode(next); toast(`Theme: ${next}`); onClose()
              }}>
                <Sun className="icon" />
                Toggle theme
                <span className="shortcut"><kbd>Cmd</kbd><kbd>Shift</kbd><kbd>L</kbd></span>
              </Command.Item>
              <Command.Item onSelect={() => { setActiveView('settings'); onClose() }}>
                <Settings className="icon" />
                Settings
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Views">
              <Command.Item onSelect={() => { setActiveView('notes'); onClose() }}>
                <StickyNote className="icon" /> Messy Notes
              </Command.Item>
              <Command.Item onSelect={() => { setActiveView('allItems'); onClose() }}>
                <LayoutList className="icon" /> All Items
              </Command.Item>
              <Command.Item onSelect={() => { setActiveView('allTodos'); onClose() }}>
                <ListChecks className="icon" /> All Todos
              </Command.Item>
              <Command.Item onSelect={() => { setActiveView('today'); onClose() }}>
                <Star className="icon" /> Today's Focus
              </Command.Item>
            </Command.Group>

            {notes.length > 0 && (
              <Command.Group heading="Notes">
                {notes.slice(0, 10).map((note) => (
                  <Command.Item key={note.id} onSelect={() => goToNote(note.id)}>
                    <FileText className="icon" />
                    {note.title || 'Untitled'}
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {aiFolders.length > 0 && (
              <Command.Group heading="Folders">
                {aiFolders.map((f) => (
                  <Command.Item key={f.id} onSelect={() => goToFolder(f.id)}>
                    <FolderOpen className="icon" />
                    {f.name}
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  )
}

// ============================================
// App
// ============================================

export default function App() {
  useTheme()
  useFirstRun()

  const [cmdOpen, setCmdOpen] = useState(false)

  const activeView = useStore((s) => s.activeView)
  const sidebarCollapsed = useStore((s) => s.sidebarCollapsed)
  const toggleSidebar = useStore((s) => s.toggleSidebar)
  const createNote = useStore((s) => s.createNote)
  const activeNoteId = useStore((s) => s.activeNoteId)
  const deleteNote = useStore((s) => s.deleteNote)
  const setThemeMode = useStore((s) => s.setThemeMode)

  // Keyboard shortcuts
  useEffect(() => {
    const unsub = tinykeys(window, {
      '$mod+n': (e) => {
        e.preventDefault()
        createNote()
        toast('New note created')
      },
      '$mod+k': (e) => {
        e.preventDefault()
        setCmdOpen((v) => !v)
      },
      '$mod+/': (e) => {
        e.preventDefault()
        toggleSidebar()
      },
      '$mod+Shift+l': (e) => {
        e.preventDefault()
        const modes = ['system', 'light', 'dark']
        const current = useStore.getState().themeMode
        const next = modes[(modes.indexOf(current) + 1) % modes.length]
        setThemeMode(next)
        toast(`Theme: ${next}`)
      },
      '$mod+Backspace': (e) => {
        if (activeNoteId && activeView === 'notes') {
          e.preventDefault()
          deleteNote(activeNoteId)
          toast('Note deleted')
        }
      },
      'Escape': () => {
        setCmdOpen(false)
      },
    })
    return unsub
  }, [activeNoteId, activeView])

  // Which views show the note list pane
  const showNoteList = activeView === 'notes' || activeView === 'unorganized'

  // Detail pane content
  const renderDetail = () => {
    switch (activeView) {
      case 'settings': return <SettingsPage />
      case 'folder': return <FolderView />
      case 'today': return <TodayFocus />
      case 'allItems': return <AllItemsView />
      case 'allTodos': return <AllTodosView />
      case 'unorganized':
        return (
          <div className="editor-pane">
            <div className="empty-state">
              <Inbox className="icon" />
              <h3>Unorganized</h3>
              <p>Items AI hasn't filed yet will appear here</p>
            </div>
          </div>
        )
      default: return <Editor />
    }
  }

  return (
    <div className="app">
      {/* Workspace pills bar */}
      <div className="topbar">
        <WorkspacePills />
      </div>

      <PanelGroup id="canvas-layout">
        {/* Sidebar */}
        {!sidebarCollapsed && (
          <>
            <Panel defaultSize={220} minSize={180} maxSize={320}>
              <Sidebar />
            </Panel>
            <PanelResizeHandle />
          </>
        )}

        {/* Note list */}
        {showNoteList && (
          <>
            <Panel defaultSize={280} minSize={220} maxSize={400}>
              <NoteList />
            </Panel>
            <PanelResizeHandle />
          </>
        )}

        {/* Detail / Editor */}
        <Panel minSize={300}>
          {renderDetail()}
        </Panel>
      </PanelGroup>

      {/* Command Palette */}
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />

      {/* Toast */}
      <Toaster
        position="bottom-center"
        toastOptions={{
          style: {
            background: 'var(--bg-secondary)',
            color: 'var(--text-primary)',
            border: 'none',
            boxShadow: 'var(--shadow-md)',
            fontSize: 13,
            fontFamily: 'var(--font-sans)',
          },
        }}
      />
    </div>
  )
}
