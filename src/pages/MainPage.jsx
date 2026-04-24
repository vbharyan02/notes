import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import supabase from '../lib/supabase'

function fmt(ts) {
  return new Date(ts).toLocaleString()
}

export default function MainPage() {
  const navigate = useNavigate()
  const [notes, setNotes] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [formTitle, setFormTitle] = useState('')
  const [formContent, setFormContent] = useState('')
  const [formError, setFormError] = useState(null)
  const [editId, setEditId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editContent, setEditContent] = useState('')

  useEffect(() => { fetchNotes() }, [])

  async function fetchNotes() {
    setIsLoading(true)
    setError(null)
    try {
      const { data, error } = await supabase.from('notes').select('*').order('created_at', { ascending: false })
      if (error) throw error
      setNotes(data)
    } catch (err) {
      if (err.message.includes('does not exist') || err.message.includes('relation') || err.message.includes('schema cache')) {
        setError('Something went wrong. Please try again later.')
      } else {
        setError(err.message)
      }
    } finally {
      setIsLoading(false)
    }
  }

  async function handleCreate(e) {
    e.preventDefault()
    if (!formTitle.trim()) { setFormError('Title is required'); return }
    setFormError(null)
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('notes').insert({ title: formTitle.trim(), content: formContent, user_id: user.id }).select().single()
    if (error) { setFormError(error.message); return }
    setFormTitle('')
    setFormContent('')
    fetchNotes()
  }

  async function handleDelete(id) {
    await supabase.from('notes').delete().eq('id', id)
    setNotes(prev => prev.filter(n => n.id !== id))
  }

  function startEdit(note) {
    setEditId(note.id)
    setEditTitle(note.title)
    setEditContent(note.content || '')
  }

  async function handleEdit(e) {
    e.preventDefault()
    if (!editTitle.trim()) return
    const { error } = await supabase.from('notes').update({ title: editTitle.trim(), content: editContent, updated_at: new Date().toISOString() }).eq('id', editId)
    if (error) { alert(error.message); return }
    setEditId(null)
    fetchNotes()
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  if (isLoading) return <div className="text-center py-8">Loading...</div>
  if (error) return <div className="text-red-500 text-center py-8">{error}</div>

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">My Notes</h1>
        <button onClick={handleLogout} className="text-sm text-gray-500 hover:text-gray-800 underline">Logout</button>
      </div>

      <form onSubmit={handleCreate} className="mb-8 space-y-2">
        <input
          type="text"
          placeholder="Note title"
          value={formTitle}
          onChange={e => setFormTitle(e.target.value)}
          className="border rounded px-3 py-2 w-full"
        />
        <textarea
          placeholder="Content (optional)"
          value={formContent}
          onChange={e => setFormContent(e.target.value)}
          className="border rounded px-3 py-2 w-full h-20 resize-none"
        />
        {formError && <p className="text-red-500 text-sm">{formError}</p>}
        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">Add Note</button>
      </form>

      {notes.length === 0 ? (
        <div className="text-center py-12 text-gray-500">No notes yet. Create your first one above.</div>
      ) : (
        <ul className="space-y-3">
          {notes.map(note => (
            <li key={note.id} className="border rounded p-4">
              {editId === note.id ? (
                <form onSubmit={handleEdit} className="space-y-2">
                  <input
                    value={editTitle}
                    onChange={e => setEditTitle(e.target.value)}
                    className="border rounded px-3 py-2 w-full font-semibold"
                    required
                  />
                  <textarea
                    value={editContent}
                    onChange={e => setEditContent(e.target.value)}
                    className="border rounded px-3 py-2 w-full h-20 resize-none"
                  />
                  <div className="flex gap-2">
                    <button type="submit" className="bg-blue-600 text-white px-3 py-1 rounded text-sm">Save</button>
                    <button type="button" onClick={() => setEditId(null)} className="text-gray-500 text-sm underline">Cancel</button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex justify-between items-start">
                    <p className="font-semibold">{note.title}</p>
                    <div className="flex gap-2 ml-4 shrink-0">
                      <button onClick={() => startEdit(note)} className="text-sm text-blue-600 underline">Edit</button>
                      <button onClick={() => handleDelete(note.id)} className="text-sm text-red-500 underline">Delete</button>
                    </div>
                  </div>
                  {note.content && <p className="text-gray-600 mt-1 text-sm whitespace-pre-wrap">{note.content}</p>}
                  <p className="text-xs text-gray-400 mt-2">
                    Created {fmt(note.created_at)} · Updated {fmt(note.updated_at)}
                  </p>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
