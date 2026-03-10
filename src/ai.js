/**
 * AI Organizing Layer
 *
 * Processes notes through Claude API to create folders, tags, and organized items.
 * Runs in the background with debouncing (5s after typing stops).
 */

import useStore from './store'

const ORGANIZE_PROMPT = `You are an AI assistant that organizes messy notes into structured folders and items.

Given the user's notes, analyze the content and produce:
1. Folders categorized by PARA method:
   - "project" = active with deadlines (e.g., Apartment Search, Chrome Extension)
   - "area" = ongoing responsibilities (e.g., Health, Finance)
   - "resource" = reference material (e.g., Recipes, Bookmarks)
   - "archive" = completed/inactive

2. Organized items extracted from the notes, each assigned to a folder.

Rules:
- Don't create too many folders (3-8 is ideal)
- Each item should link back to its source note
- Items should be cleaned up / structured versions of messy input
- Detect priorities: "urgent", "asap", "p1" → high priority
- Detect todos (things to do) vs notes (reference info)
- If content doesn't fit any folder, leave it unorganized
- Be smart about connecting related content across different notes
- Keep item text concise but complete

Respond with JSON only:
{
  "folders": [
    { "name": "Folder Name", "type": "project|area|resource|archive" }
  ],
  "items": [
    {
      "content": "Organized version of the content",
      "folderName": "Folder Name",
      "sourceNoteIndex": 0,
      "tags": ["tag1"],
      "priority": "high|normal|low"
    }
  ]
}
`

let debounceTimer = null

export function scheduleOrganize() {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(runOrganize, 5000)
}

export async function runOrganize() {
  const { notes, apiKey, setIsOrganizing, aiFolders } = useStore.getState()

  if (!apiKey || notes.length === 0) return

  // Only process notes that have content
  const notesWithContent = notes.filter((n) => n.body && n.body.replace(/<[^>]*>/g, '').trim())
  if (notesWithContent.length === 0) return

  setIsOrganizing(true)

  try {
    const notesText = notesWithContent
      .map((n, i) => `--- Note ${i} (${n.title || 'Untitled'}) ---\n${n.body.replace(/<[^>]*>/g, '')}`)
      .join('\n\n')

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2048,
        messages: [
          {
            role: 'user',
            content: `${ORGANIZE_PROMPT}\n\nHere are the user's notes:\n\n${notesText}`,
          },
        ],
      }),
    })

    if (!response.ok) {
      const err = await response.text()
      console.error('AI organize error:', err)
      setIsOrganizing(false)
      return
    }

    const data = await response.json()
    const text = data.content?.[0]?.text || ''

    // Parse JSON from response (may be wrapped in markdown code blocks)
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      console.error('AI returned no valid JSON')
      setIsOrganizing(false)
      return
    }

    const result = JSON.parse(jsonMatch[0])
    const store = useStore.getState()

    // Create/merge folders
    const folderMap = {}
    for (const f of result.folders || []) {
      const existing = store.aiFolders.find(
        (ef) => ef.name.toLowerCase() === f.name.toLowerCase()
      )
      if (existing) {
        folderMap[f.name] = existing.id
      } else {
        store.addAIFolder({ name: f.name, type: f.type || 'project' })
        const updated = useStore.getState()
        const newFolder = updated.aiFolders[updated.aiFolders.length - 1]
        folderMap[f.name] = newFolder.id
      }
    }

    // Add organized items (avoid duplicates by checking content)
    for (const item of result.items || []) {
      const folderId = folderMap[item.folderName]
      if (!folderId) continue

      const noteId = notesWithContent[item.sourceNoteIndex]?.id
      if (!noteId) continue

      // Skip if similar item already exists
      const existingItems = useStore.getState().organizedItems
      const isDuplicate = existingItems.some(
        (ei) =>
          ei.folderId === folderId &&
          ei.noteId === noteId &&
          ei.organizedContent === item.content
      )
      if (isDuplicate) continue

      store.addOrganizedItem({
        folderId,
        noteId,
        organizedContent: item.content,
        tags: item.tags || [],
        priority: item.priority || 'normal',
        status: 'open',
      })
    }
  } catch (err) {
    console.error('AI organize failed:', err)
  }

  setIsOrganizing(false)
}
