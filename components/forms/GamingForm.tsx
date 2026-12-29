"use client";

import React, { useState, useEffect } from "react";
import { CopyField } from "@/components/ui/CopyField";
import { Button } from "@/components/ui/Button";
import { Plus, Edit3, Trash2, Check, Loader2, Gamepad2, RefreshCw } from "lucide-react";

export interface GameAccount {
  id?: string;
  game_name: string;
  character_id: string;
  in_game_name: string;
  server_region: string;
  notes: string;
}

export function GamingForm() {
  const [games, setGames] = useState<GameAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Edit / Add form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

  const [gameName, setGameName] = useState("");
  const [characterId, setCharacterId] = useState("");
  const [inGameName, setInGameName] = useState("");
  const [serverRegion, setServerRegion] = useState("");
  const [notes, setNotes] = useState("");

  const fetchGames = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/gaming");
      if (!res.ok) throw new Error("Failed to fetch");
      const json = await res.json();
      setError("");
      if (json.data && json.data.length > 0) {
        setGames(json.data);
      } else {
        // Fallback default placeholder list if empty
        setGames([
          {
            id: "default-pubg",
            game_name: "PUBG Mobile",
            character_id: "5129847302",
            in_game_name: "DeskSideRider",
            server_region: "Asia / Pakistan",
            notes: "Main gaming account",
          },
        ]);
      }
    } catch {
      setError("Unable to load gaming accounts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    void fetch("/api/gaming")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to fetch");
        return res.json();
      })
      .then((json) => {
        if (!active) return;

        setError("");
        setGames(
          json.data && json.data.length > 0
            ? json.data
            : [
                {
                  id: "default-pubg",
                  game_name: "PUBG Mobile",
                  character_id: "5129847302",
                  in_game_name: "DeskSideRider",
                  server_region: "Asia / Pakistan",
                  notes: "Main gaming account",
                },
              ]
        );
      })
      .catch(() => {
        if (active) setError("Unable to load gaming accounts.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleStartAdd = () => {
    setEditingId(null);
    setGameName("");
    setCharacterId("");
    setInGameName("");
    setServerRegion("");
    setNotes("");
    setIsAddingNew(true);
  };

  const handleStartEdit = (game: GameAccount) => {
    setIsAddingNew(false);
    setEditingId(game.id || null);
    setGameName(game.game_name || "");
    setCharacterId(game.character_id || "");
    setInGameName(game.in_game_name || "");
    setServerRegion(game.server_region || "");
    setNotes(game.notes || "");
  };

  const handleCancelForm = () => {
    setIsAddingNew(false);
    setEditingId(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameName.trim()) return;

    setSaving(true);
    setError("");

    try {
      const isUpdating = !!editingId && !editingId.startsWith("default-");
      const url = "/api/gaming";
      const method = isUpdating ? "PUT" : "POST";

      const payload = {
        id: isUpdating ? editingId : undefined,
        game_name: gameName,
        character_id: characterId,
        in_game_name: inGameName,
        server_region: serverRegion,
        notes,
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error("Failed to save");

      await fetchGames();
      handleCancelForm();
    } catch {
      setError("Failed to save game account. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (id.startsWith("default-")) {
      setGames((prev) => prev.filter((g) => g.id !== id));
      return;
    }

    if (!confirm("Are you sure you want to delete this game account?")) return;

    setError("");
    try {
      const res = await fetch(`/api/gaming?id=${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      await fetchGames();
    } catch {
      setError("Failed to delete game entry.");
    }
  };

  if (loading) {
    return (
      <div className="py-8 flex flex-col items-center justify-center space-y-2 text-[#B7B2A6]">
        <Loader2 className="w-6 h-6 animate-spin text-[#3FD1E0]" />
        <span className="text-xs">Loading Game Shelf…</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#B7B2A6] uppercase tracking-wider flex items-center gap-1.5">
          <Gamepad2 className="w-4 h-4 text-[#F2B84B]" /> Game Shelf Accounts
        </span>
        {!isAddingNew && !editingId && (
          <Button
            variant="primary"
            size="sm"
            onClick={handleStartAdd}
            className="text-xs min-h-[38px] px-3"
          >
            <Plus className="w-3.5 h-3.5 mr-1" /> Add Game
          </Button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-950/40 border border-red-800/50 text-red-200 text-xs flex items-center justify-between">
          <span>{error}</span>
          <button onClick={fetchGames} className="p-1 hover:text-white">
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Add / Edit Form Overlay */}
      {(isAddingNew || editingId) && (
        <form onSubmit={handleSave} className="p-4 rounded-xl bg-[#0F1A28] border border-[#3A4656] space-y-3">
          <h3 className="text-xs font-semibold text-[#F2B84B] uppercase tracking-wider">
            {isAddingNew ? "Add New Game Account" : `Edit ${gameName}`}
          </h3>

          <div>
            <label htmlFor="gameName" className="block text-xs font-medium text-[#B7B2A6] mb-1">
              Game Title *
            </label>
            <input
              id="gameName"
              type="text"
              value={gameName}
              onChange={(e) => setGameName(e.target.value)}
              placeholder="e.g. PUBG Mobile, Valorant, Call of Duty"
              required
              className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#1B2A3D] border border-[#3A4656] rounded-xl text-[#EDEAE2] focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="characterId" className="block text-xs font-medium text-[#B7B2A6] mb-1">
                Character / Player ID
              </label>
              <input
                id="characterId"
                type="text"
                value={characterId}
                onChange={(e) => setCharacterId(e.target.value)}
                placeholder="5129847302"
                className="w-full min-h-[42px] px-3.5 py-2 text-sm font-mono bg-[#1B2A3D] border border-[#3A4656] rounded-xl text-amber-200 focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50"
              />
            </div>

            <div>
              <label htmlFor="inGameName" className="block text-xs font-medium text-[#B7B2A6] mb-1">
                In-Game Name
              </label>
              <input
                id="inGameName"
                type="text"
                value={inGameName}
                onChange={(e) => setInGameName(e.target.value)}
                placeholder="YourInGameNick"
                className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#1B2A3D] border border-[#3A4656] rounded-xl text-[#EDEAE2] focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="serverRegion" className="block text-xs font-medium text-[#B7B2A6] mb-1">
                Server / Region
              </label>
              <input
                id="serverRegion"
                type="text"
                value={serverRegion}
                onChange={(e) => setServerRegion(e.target.value)}
                placeholder="Asia / Pakistan"
                className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#1B2A3D] border border-[#3A4656] rounded-xl text-[#EDEAE2] focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50"
              />
            </div>

            <div>
              <label htmlFor="notes" className="block text-xs font-medium text-[#B7B2A6] mb-1">
                Notes (optional)
              </label>
              <input
                id="notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Rank, login type, notes"
                className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[#1B2A3D] border border-[#3A4656] rounded-xl text-[#EDEAE2] focus:outline-none focus:ring-2 focus:ring-[#3FD1E0]/50"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end space-x-2">
            <Button type="button" variant="ghost" size="sm" onClick={handleCancelForm}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={saving} className="min-h-[42px] px-5">
              {saving ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Check className="w-4 h-4 mr-1.5" />}
              {editingId ? "Update Game" : "Save Game"}
            </Button>
          </div>
        </form>
      )}

      {/* Game Entries List */}
      <div className="space-y-4">
        {games.map((game) => (
          <div
            key={game.id || game.game_name}
            className="p-3.5 rounded-xl bg-[#0F1A28]/60 border border-[#3A4656]/60 space-y-2.5"
          >
            <div className="flex items-center justify-between border-b border-[#3A4656]/40 pb-2">
              <div>
                <h4 className="text-sm font-bold text-[#EDEAE2]">{game.game_name}</h4>
                {game.server_region && (
                  <span className="text-[11px] text-[#B7B2A6]">{game.server_region}</span>
                )}
              </div>
              <div className="flex items-center space-x-1">
                <button
                  onClick={() => handleStartEdit(game)}
                  aria-label={`Edit ${game.game_name}`}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#B7B2A6] hover:text-[#F2B84B] rounded-lg transition-colors"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(game.id)}
                  aria-label={`Delete ${game.game_name}`}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#B7B2A6] hover:text-red-400 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {game.character_id && (
              <CopyField
                label={`${game.game_name} Character ID`}
                value={game.character_id}
                isMonospace
              />
            )}

            {game.in_game_name && (
              <CopyField
                label="In-Game Name"
                value={game.in_game_name}
              />
            )}

            {game.notes && (
              <p className="text-xs text-[#B7B2A6] bg-[#1B2A3D]/40 p-2 rounded-md">
                <span className="font-semibold text-amber-200/80">Notes:</span> {game.notes}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
