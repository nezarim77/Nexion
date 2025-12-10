"use client";

import React, { useState, useMemo } from "react";
import { Search, Filter, X } from "lucide-react";
import clsx from "clsx";

interface BoardSearchFilterProps {
  boards: any[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  sortBy: "recent" | "name" | "oldest";
  onSortChange: (sort: "recent" | "name" | "oldest") => void;
}

export function BoardSearchFilter({
  boards,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
}: BoardSearchFilterProps) {
  // Filter and sort boards - now computed in parent
  const filteredBoards = useMemo(() => {
    let result = boards;

    // Filter by search query
    if (searchQuery.trim()) {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter((b) => {
        const titleMatch = b.title.toLowerCase().includes(lowerQuery);
        const descMatch = (b.description || "").toLowerCase().includes(lowerQuery);
        return titleMatch || descMatch;
      });
    }

    // Sort
    if (sortBy === "name") {
      result = [...result].sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === "oldest") {
      result = [...result].sort((a, b) => a.createdAt - b.createdAt);
    } else {
      result = [...result].sort((a, b) => b.createdAt - a.createdAt);
    }

    return result;
  }, [boards, searchQuery, sortBy]);

  const handleClearSearch = () => {
    onSearchChange("");
  };

  return (
    <div className="space-y-4 mb-6">
      {/* Search bar */}
      <div className="relative">
        <Search className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
        <input
          type="text"
          placeholder="Cari board berdasarkan nama atau deskripsi..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-10 pr-10 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {searchQuery && (
          <button
            onClick={handleClearSearch}
            className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Filter & Sort controls */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-600" />
          <span className="text-sm font-medium text-gray-700">Urutkan:</span>
        </div>

        <select
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value as any)}
          className="px-3 py-1 text-sm border rounded-lg bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="recent">Terbaru</option>
          <option value="name">Nama (A-Z)</option>
          <option value="oldest">Tertua</option>
        </select>
      </div>

      {/* Result info */}
      {searchQuery && (
        <p className="text-sm text-gray-600">
          Ditemukan {filteredBoards.length} board dari {boards.length}
        </p>
      )}
    </div>
  );
}
