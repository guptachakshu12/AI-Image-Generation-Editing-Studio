"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  FolderHeart,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Image as ImageIcon,
  CalendarDays,
  RefreshCw,
  Sparkles,
  FolderOpen,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  collectionsAPI,
  getApiErrorMessage,
} from "@/lib/api";

import type { Collection } from "@/lib/api";

export default function CollectionsPage() {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCollection, setEditingCollection] =
    useState<Collection | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadCollections = useCallback(async () => {
    setLoading(true);

    try {
      const response = await collectionsAPI.getCollections();
      setCollections(response.data.collections || []);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Unable to load collections.")
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCollections();
  }, [loadCollections]);

  const openCreateModal = () => {
    setEditingCollection(null);
    setName("");
    setDescription("");
    setModalOpen(true);
  };

  const openEditModal = (collection: Collection) => {
    setEditingCollection(collection);
    setName(collection.name);
    setDescription(collection.description || "");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingCollection(null);
    setName("");
    setDescription("");
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) {
      toast.error("Please enter a collection name.");
      return;
    }

    if (trimmedName.length > 150) {
      toast.error("Collection name cannot exceed 150 characters.");
      return;
    }

    setSaving(true);

    try {
      if (editingCollection) {
        await collectionsAPI.updateCollection(editingCollection.id, {
          name: trimmedName,
          description: description.trim() || null,
        });

        toast.success("Collection updated successfully.");
      } else {
        await collectionsAPI.createCollection({
          name: trimmedName,
          description: description.trim() || undefined,
        });

        toast.success("Collection created successfully.");
      }

      setModalOpen(false);
      setEditingCollection(null);
      setName("");
      setDescription("");

      await loadCollections();
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Unable to save collection.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (collection: Collection) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${collection.name}"?`
    );

    if (!confirmed) return;

    setDeletingId(collection.id);

    try {
      await collectionsAPI.deleteCollection(collection.id);

      toast.success("Collection deleted successfully.");

      setCollections((previous) =>
        previous.filter((item) => item.id !== collection.id)
      );
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, "Unable to delete collection.")
      );
    } finally {
      setDeletingId(null);
    }
  };

  const filteredCollections = collections.filter((collection) => {
    const query = search.toLowerCase();

    return (
      collection.name.toLowerCase().includes(query) ||
      (collection.description || "").toLowerCase().includes(query)
    );
  });

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  return (
    <div className="mx-auto max-w-7xl space-y-8 pb-12">
      {/* Header */}
      <section className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-wide text-cyan-300">
            <FolderHeart size={17} />
            YOUR CREATIVE ORGANIZER
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            My Collections
          </h1>

          <p className="mt-2 max-w-xl text-sm text-slate-400">
            Organize your AI creations into collections and keep your
            creative projects together.
          </p>
        </div>

        <div className="flex gap-3">
          <button
            onClick={loadCollections}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-cyan-400/20 bg-slate-900/70 px-4 py-3 text-sm text-cyan-200 transition hover:bg-cyan-400/10 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={openCreateModal}
            className="glow-button flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
          >
            <Plus size={18} />
            New Collection
          </button>
        </div>
      </section>

      {/* Statistics */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="glass-panel flex items-center gap-4 p-5">
          <div className="rounded-xl bg-cyan-400/10 p-3 text-cyan-300">
            <FolderHeart size={24} />
          </div>

          <div>
            <p className="text-2xl font-bold text-white">
              {collections.length}
            </p>
            <p className="text-xs text-slate-400">
              Total collections
            </p>
          </div>
        </div>

        <div className="glass-panel flex items-center gap-4 p-5">
          <div className="rounded-xl bg-blue-400/10 p-3 text-blue-300">
            <ImageIcon size={24} />
          </div>

          <div>
            <p className="text-2xl font-bold text-white">
              {collections.reduce(
                (total, collection) =>
                  total + collection.image_count,
                0
              )}
            </p>
            <p className="text-xs text-slate-400">
              Images organized
            </p>
          </div>
        </div>
      </section>

      {/* Search */}
      <section className="glass-panel p-5">
        <div className="relative max-w-xl">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search your collections..."
            className="w-full rounded-xl border border-white/10 bg-slate-950/70 py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
          />
        </div>
      </section>

      {/* Collection cards */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="glass-panel h-52 animate-pulse"
            />
          ))}
        </div>
      ) : filteredCollections.length === 0 ? (
        <div className="glass-panel flex min-h-72 flex-col items-center justify-center px-6 text-center">
          <div className="mb-4 rounded-2xl bg-cyan-400/10 p-5 text-cyan-300">
            {collections.length === 0 ? (
              <FolderOpen size={36} />
            ) : (
              <Search size={36} />
            )}
          </div>

          <h2 className="text-lg font-semibold text-white">
            {collections.length === 0
              ? "No collections yet"
              : "No matching collections"}
          </h2>

          <p className="mt-2 max-w-md text-sm text-slate-400">
            {collections.length === 0
              ? "Create your first collection to organize your AI-generated images and editing projects."
              : "Try searching with another collection name or description."}
          </p>

          {collections.length === 0 && (
            <button
              onClick={openCreateModal}
              className="glow-button mt-5 flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
            >
              <Plus size={17} />
              Create Collection
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCollections.map((collection) => (
            <article
              key={collection.id}
              className="glass-panel group relative overflow-hidden p-5 transition duration-300 hover:-translate-y-1 hover:border-cyan-400/40"
            >
              <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-cyan-400/5 blur-2xl transition group-hover:bg-cyan-400/10" />

              <div className="relative">
                <div className="mb-5 flex items-start justify-between">
                  <div className="rounded-2xl border border-cyan-400/15 bg-cyan-400/10 p-4 text-cyan-300">
                    <FolderHeart size={27} />
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => openEditModal(collection)}
                      title="Edit collection"
                      className="rounded-lg border border-white/10 bg-white/[0.04] p-2.5 text-slate-400 transition hover:border-cyan-400/30 hover:text-cyan-300"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      onClick={() => handleDelete(collection)}
                      disabled={deletingId === collection.id}
                      title="Delete collection"
                      className="rounded-lg border border-white/10 bg-white/[0.04] p-2.5 text-slate-400 transition hover:border-red-400/30 hover:text-red-400 disabled:opacity-50"
                    >
                      <Trash2
                        size={16}
                        className={
                          deletingId === collection.id
                            ? "animate-pulse"
                            : ""
                        }
                      />
                    </button>
                  </div>
                </div>

                <h2 className="break-words text-xl font-semibold text-white">
                  {collection.name}
                </h2>

                <p className="mt-2 min-h-10 text-sm leading-6 text-slate-400">
                  {collection.description || "No description added."}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                  <span className="flex items-center gap-2 text-xs text-slate-400">
                    <ImageIcon size={15} className="text-cyan-300" />
                    {collection.image_count}{" "}
                    {collection.image_count === 1 ? "image" : "images"}
                  </span>

                  <span className="flex items-center gap-1.5 text-xs text-slate-500">
                    <CalendarDays size={14} />
                    {formatDate(collection.created_at)}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={closeModal}
        >
          <div
            className="glass-panel w-full max-w-lg p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-cyan-300">
                  <Sparkles size={15} />
                  CREATIVE ORGANIZATION
                </div>

                <h2 className="text-xl font-bold text-white">
                  {editingCollection
                    ? "Edit Collection"
                    : "Create Collection"}
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                  Give your collection a name and description.
                </p>
              </div>

              <button
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">
                  Collection name *
                </label>

                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Nature Photography"
                  maxLength={150}
                  required
                  autoFocus
                  className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
                />

                <p className="mt-1 text-right text-[11px] text-slate-500">
                  {name.length}/150
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-200">
                  Description
                </label>

                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Describe what this collection contains..."
                  rows={4}
                  className="w-full resize-none rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/50"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-white/10 px-5 py-3 text-sm text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || !name.trim()}
                  className="glow-button flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Plus size={16} />
                      {editingCollection
                        ? "Save Changes"
                        : "Create Collection"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}