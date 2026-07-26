"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { UploadCloud, Image as ImageIcon, FileImage, Search, Filter, Folder, Copy, X, CheckCircle2, Loader2 } from "lucide-react";
import { useToast } from "@/components/ToastProvider";


interface UploadItem {
  id: string;
  file: File;
  preview: string;
  status: "pending" | "uploading" | "done" | "error";
  url?: string;
}

export default function MediaLibraryPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "name">("newest");
  const [filterFormat, setFilterFormat] = useState("all");
  const [isDragging, setIsDragging] = useState(false);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [media, setMedia] = useState<{ id: string; url: string; name: string; size: string; format: string; date: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const fetchMedia = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/admin/upload`, {
        credentials: "include"
      });
      if (!response.ok) throw new Error("Failed to fetch media");
      const data: { id: string; url: string; name: string; size: string; format: string; date: string }[] = await response.json();
      setMedia(data);
    } catch (err: any) {
      toast.error(err.message || "Failed to load media");
    } finally {
      setLoading(false);
    }
  }, [toast]);


  useEffect(() => {
    fetchMedia();
  }, [fetchMedia]);

  const handleCopyLink = (url: string) => {
    navigator.clipboard.writeText(url);
    toast.success("Link copied to clipboard");
  };

  const processFiles = useCallback(async (files: File[]) => {

    const newUploads: UploadItem[] = files.map((file) => ({
      id: Math.random().toString(36).substring(2),
      file,
      preview: URL.createObjectURL(file),
      status: "pending",
    }));

    setUploads((prev) => [...prev, ...newUploads]);

    for (const item of newUploads) {
      setUploads((prev) =>
        prev.map((u) => (u.id === item.id ? { ...u, status: "uploading" } : u))
      );

      try {
        const formData = new FormData();
        formData.append("file", item.file);

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/admin/upload`,
          {
            method: "POST",
            credentials: "include",
            body: formData,
          }
        );

        if (!response.ok) {
          const err = await response.json().catch(() => ({}));
          throw new Error(err.detail || "Upload failed");
        }

        const data = await response.json();

        setUploads((prev) =>
          prev.map((u) => (u.id === item.id ? { ...u, status: "done", url: data.url } : u))
        );

        const ext = item.file.name.split(".").pop()?.toUpperCase() || "IMG";
        const sizeKB = Math.round(item.file.size / 1024);
        setMedia((prev) => [
          {
            id: item.id,
            url: data.url,
            name: item.file.name,
            size: sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`,
            format: ext,
            date: new Date().toISOString().split("T")[0],
          },
          ...prev,
        ]);

        toast.success(`${item.file.name} uploaded!`);
      } catch (err: any) {
        setUploads((prev) =>
          prev.map((u) => (u.id === item.id ? { ...u, status: "error" } : u))
        );
        toast.error(err.message || "Upload failed.");
      }
    }
  }, [toast]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) {
      processFiles(Array.from(e.target.files));
      e.target.value = "";
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFiles = Array.from(e.dataTransfer.files).filter((f) =>
      f.type.startsWith("image/")
    );
    if (droppedFiles.length) processFiles(droppedFiles);
  };

  const filteredMedia = media
    .filter((m) => m.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .filter((m) => filterFormat === "all" || m.format === filterFormat)
    .sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "oldest") return new Date(a.date).getTime() - new Date(b.date).getTime();
      return new Date(b.date).getTime() - new Date(a.date).getTime(); // newest
    });

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Media Library</h1>
          <p className="text-slate-500">Manage all your product images and assets. Drag & drop or click Upload.</p>
        </div>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-indigo-700 transition-colors flex items-center gap-2 shadow-sm"
        >
          <UploadCloud className="w-4 h-4" /> Upload Files
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg"><FileImage className="w-6 h-6" /></div>
          <div>
            <p className="text-sm font-medium text-slate-500">Total Images</p>
            <p className="text-2xl font-bold text-slate-900">{media.length}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg"><Folder className="w-6 h-6" /></div>
          <div>
            <p className="text-sm font-medium text-slate-500">Storage Used</p>
            <p className="text-2xl font-bold text-slate-900">
              {media.length === 0 ? "0 MB" : `${(media.length * 1.2).toFixed(1)} MB`}
            </p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg"><ImageIcon className="w-6 h-6" /></div>
          <div>
            <p className="text-sm font-medium text-slate-500">Unused Images</p>
            <p className="text-2xl font-bold text-slate-900">0</p>
          </div>
        </div>
      </div>

      {/* Upload Progress Panel */}
      {uploads.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">Upload Progress</h3>
            {uploads.every((u) => u.status === "done" || u.status === "error") && (
              <button onClick={() => setUploads([])} className="text-xs text-slate-400 hover:text-slate-600">
                Clear all
              </button>
            )}
          </div>
          {uploads.map((item) => (
            <div key={item.id} className="flex items-center gap-3">
              <img src={item.preview} alt={item.file.name} className="w-10 h-10 rounded-lg object-cover border border-slate-200" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 truncate">{item.file.name}</p>
                <p className="text-xs text-slate-400">{Math.round(item.file.size / 1024)} KB</p>
              </div>
              <div className="shrink-0">
                {item.status === "uploading" && <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" />}
                {item.status === "done" && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                {item.status === "error" && <X className="w-5 h-5 text-red-500" />}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Drag & Drop + Grid */}
      <div
        className={`bg-white rounded-2xl border-2 border-dashed shadow-sm overflow-hidden flex flex-col transition-colors ${
          isDragging ? "border-indigo-400 bg-indigo-50" : "border-slate-200"
        }`}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-4 items-center justify-between bg-slate-50/50">
          <div className="relative w-full sm:w-96">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by filename..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 w-full rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              value={filterFormat}
              onChange={(e) => setFilterFormat(e.target.value)}
              className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Formats</option>
              {Array.from(new Set(media.map(m => m.format))).map(fmt => (
                <option key={fmt} value={fmt}>{fmt}</option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg bg-white text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="name">Name (A-Z)</option>
            </select>
          </div>
        </div>

        {isDragging ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <UploadCloud className="w-14 h-14 text-indigo-400 animate-bounce" />
            <p className="text-indigo-600 font-semibold text-lg">Drop your images here</p>
          </div>
        ) : (
          <div className="p-6">
            {loading ? (
              <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 text-indigo-500 animate-spin" /></div>
            ) : filteredMedia.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-400">
                <ImageIcon className="w-10 h-10" />
                <p className="font-medium">No media found</p>
                <button onClick={() => fileInputRef.current?.click()} className="text-indigo-500 text-sm hover:text-indigo-700 font-medium">
                  Upload your first image
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6">
                {filteredMedia.map((item) => (
                  <div key={item.id} className="group relative">
                    <div className="aspect-square bg-slate-100 rounded-xl overflow-hidden border border-slate-200 mb-2 relative">
                      <img src={item.url} alt={item.name} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                      <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <button
                          onClick={() => handleCopyLink(item.url)}
                          className="p-2 bg-white text-slate-900 rounded-lg shadow-lg hover:scale-105 transition-transform"
                          title="Copy URL"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="absolute top-2 right-2 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider backdrop-blur-sm">
                        {item.format}
                      </div>
                    </div>
                    <p className="text-sm font-medium text-slate-900 truncate" title={item.name}>{item.name}</p>
                    <div className="flex items-center justify-between mt-1 text-xs text-slate-500">
                      <span>{item.size}</span>
                      <span>{item.date}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
