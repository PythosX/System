import { useMemo, useState } from 'react';
import { Pin, Plus, Search, Trash2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useSystemQueries } from '@/hooks/useSystemData';
import { useSystemStore } from '@/store/useSystemStore';
import { dataService } from '@/services/dataService';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent } from '@/components/ui/Dialog';

export function MemoryVaultPage() {
  const { userId, isDemo } = useAuth();
  const { notesQuery, invalidateAll } = useSystemQueries();
  const pushNotification = useSystemStore((s) => s.pushNotification);

  const notes = notesQuery.data || [];
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('General');
  const [saving, setSaving] = useState(false);

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(notes.map((n) => n.category)))],
    [notes]
  );

  const filtered = useMemo(() => {
    return notes.filter((n) => {
      const catOk = categoryFilter === 'All' || n.category === categoryFilter;
      const searchOk =
        !search.trim() ||
        n.title.toLowerCase().includes(search.toLowerCase()) ||
        n.content.toLowerCase().includes(search.toLowerCase());
      return catOk && searchOk;
    });
  }, [notes, categoryFilter, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !title.trim()) return;
    setSaving(true);
    try {
      await dataService.createNote(
        userId,
        {
          title: title.trim(),
          content: content.trim(),
          category: category.trim() || 'General',
        },
        isDemo
      );
      setTitle('');
      setContent('');
      setCategory('General');
      setOpen(false);
      invalidateAll();
      pushNotification({ kind: 'info', title: 'Saved to Memory Vault', message: title.trim() });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl text-[#F5F3FF]">MEMORY VAULT</h1>
          <p className="text-xs text-[#A5A0B8] mt-0.5">
            Explicitly saved notes and reference knowledge. Conversations are never silently persisted here.
          </p>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" /> Save Note
        </Button>
      </div>

      <div className="system-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategoryFilter(c)}
              className={`px-3 py-1 rounded-lg text-xs font-data cursor-pointer ${
                categoryFilter === c
                  ? 'bg-[#9B72FF] text-[#090914] font-semibold'
                  : 'bg-[#090914]/60 text-[#A5A0B8]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="h-3.5 w-3.5 text-[#716B86] absolute left-3 top-2.5" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vault..."
            aria-label="Search vault"
            className="h-8 rounded-lg border border-[#9B72FF]/25 bg-[#090914] pl-8 pr-3 text-xs text-[#F5F3FF]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="system-panel rounded-2xl p-10 text-center space-y-2">
          <p className="font-display text-sm text-[#F5F3FF]">Memory Vault Empty</p>
          <p className="text-xs text-[#A5A0B8]">Save notes, formulas, or important reference details.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((note) => (
            <article key={note.id} className="system-panel rounded-2xl p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-data text-[10px] uppercase tracking-wider text-[#35D9F5]">
                    {note.category}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                      onClick={() =>
                        userId &&
                        void dataService
                          .updateNote(userId, note.id, { pinned: !note.pinned }, isDemo)
                          .then(invalidateAll)
                      }
                      className={`cursor-pointer ${note.pinned ? 'text-[#F05BCB]' : 'text-[#716B86] hover:text-[#F5F3FF]'}`}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete note"
                      onClick={() =>
                        userId &&
                        void dataService.deleteNote(userId, note.id, isDemo).then(invalidateAll)
                      }
                      className="text-[#716B86] hover:text-[#F87171] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <h2 className="font-heading text-base font-semibold text-[#F5F3FF] mt-1">{note.title}</h2>
                <p className="text-xs text-[#A5A0B8] mt-2 whitespace-pre-wrap">{note.content}</p>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Save to Memory Vault">
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label htmlFor="n-title" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Title *
              </label>
              <input
                id="n-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
              />
            </div>
            <div>
              <label htmlFor="n-cat" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Category
              </label>
              <input
                id="n-cat"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#9B72FF]/25 bg-[#090914] px-3 text-sm text-[#F5F3FF]"
              />
            </div>
            <div>
              <label htmlFor="n-content" className="block text-xs font-data text-[#A5A0B8] mb-1">
                Content *
              </label>
              <textarea
                id="n-content"
                rows={5}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full rounded-xl border border-[#9B72FF]/25 bg-[#090914] p-3 text-sm text-[#F5F3FF]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                Save Note
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
