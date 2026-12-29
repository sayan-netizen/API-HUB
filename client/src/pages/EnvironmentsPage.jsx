import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import SectionHeader from "../components/ui/SectionHeader";
import EmptyState from "../components/ui/EmptyState";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import { useEnvironments } from "../context/EnvironmentContext";
import { extractApiError } from "../services/api";

function EnvironmentsPage() {
  const {
    environments,
    activeEnvironmentId,
    setActiveEnvironmentId,
    getSecretMap,
    setSecretValue,
    isLoading,
    createEnvironment,
    updateEnvironment,
    duplicateEnvironment,
    deleteEnvironment,
  } = useEnvironments();

  const [selectedId, setSelectedId] = useState(activeEnvironmentId || null);
  const [draftVars, setDraftVars] = useState([]);
  const [varSearch, setVarSearch] = useState("");
  const [revealedKeys, setRevealedKeys] = useState({});
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);

  // Create / Rename environment form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [renameValue, setRenameValue] = useState("");

  // Confirm delete dialog
  const [confirmDeleteEnv, setConfirmDeleteEnv] = useState(null);

  useEffect(() => {
    if (!selectedId && environments.length > 0) {
      setSelectedId(activeEnvironmentId || environments[0]._id);
    } else if (selectedId && !environments.some((e) => e._id === selectedId)) {
      setSelectedId(environments[0]?._id || null);
    }
  }, [environments, activeEnvironmentId, selectedId]);

  const selectedEnv = environments.find((e) => e._id === selectedId) || null;
  const secretMap = selectedEnv ? getSecretMap(selectedEnv._id) : {};

  useEffect(() => {
    if (selectedEnv) {
      setDraftVars(
        (selectedEnv.variables || []).map((v, idx) => ({
          _rowId: `v-${idx}-${v.key}`,
          key: v.key || "",
          value: v.isSecret ? secretMap[v.key] || "" : v.value || "",
          enabled: v.enabled !== undefined ? Boolean(v.enabled) : true,
          isSecret: Boolean(v.isSecret),
        }))
      );
      setRenameValue(selectedEnv.name);
      setEditingName(false);
    } else {
      setDraftVars([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEnv?._id, selectedEnv?.updatedAt]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setBusy(true);
    try {
      const created = await createEnvironment({
        name: newName.trim(),
        variables: [],
      });
      setSelectedId(created._id);
      setNewName("");
      setShowCreateForm(false);
      setFeedback({ type: "success", message: `Created "${created.name}".` });
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleRename = async (e) => {
    e.preventDefault();
    if (!selectedEnv || !renameValue.trim()) return;
    setBusy(true);
    try {
      await updateEnvironment(selectedEnv._id, { name: renameValue.trim() });
      setEditingName(false);
      setFeedback({ type: "success", message: "Environment renamed." });
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicate = async (env) => {
    setBusy(true);
    try {
      const copy = await duplicateEnvironment(env._id);
      setSelectedId(copy._id);
      setFeedback({ type: "success", message: `Duplicated "${env.name}".` });
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDeleteEnv) return;
    setBusy(true);
    try {
      await deleteEnvironment(confirmDeleteEnv._id);
      setFeedback({
        type: "success",
        message: `Deleted "${confirmDeleteEnv.name}".`,
      });
      setConfirmDeleteEnv(null);
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleAddVar = () => {
    setDraftVars((prev) => [
      ...prev,
      {
        _rowId: `v-new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        key: "",
        value: "",
        enabled: true,
        isSecret: false,
      },
    ]);
  };

  const handleUpdateVar = (rowId, field, value) => {
    const existing = draftVars.find((row) => row._rowId === rowId);
    const updatedRow = existing ? { ...existing, [field]: value } : null;

    setDraftVars((prev) =>
      prev.map((row) => (row._rowId === rowId ? { ...row, [field]: value } : row))
    );

    // Keep secret values in memory immediately inside EnvironmentContext (outside state updater)
    if (
      selectedEnv &&
      updatedRow &&
      updatedRow.isSecret &&
      updatedRow.key.trim() &&
      (field === "value" || field === "isSecret")
    ) {
      setSecretValue(selectedEnv._id, updatedRow.key.trim(), updatedRow.value);
    }
  };

  const handleRemoveVar = (rowId) => {
    setDraftVars((prev) => prev.filter((row) => row._rowId !== rowId));
  };

  const handleSaveVariables = async () => {
    if (!selectedEnv) return;
    setBusy(true);
    try {
      // Persist secret values only in memory before syncing non-secret metadata to MongoDB
      draftVars.forEach((v) => {
        if (v.isSecret && v.key.trim()) {
          setSecretValue(selectedEnv._id, v.key.trim(), v.value);
        }
      });

      await updateEnvironment(selectedEnv._id, {
        variables: draftVars
          .filter((v) => v.key.trim())
          .map((v) => ({
            key: v.key.trim(),
            value: v.isSecret ? "" : v.value,
            enabled: v.enabled,
            isSecret: v.isSecret,
          })),
      });

      setFeedback({
        type: "success",
        message: "Variables saved. Secret values remain strictly in memory.",
      });
    } catch (err) {
      setFeedback({ type: "error", message: extractApiError(err) });
    } finally {
      setBusy(false);
    }
  };

  const filteredVars = varSearch.trim()
    ? draftVars.filter((v) =>
        v.key.toLowerCase().includes(varSearch.trim().toLowerCase())
      )
    : draftVars;

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        index="CONFIG"
        title="Environments"
        meta={`${environments.length} total`}
        action={
          <Button
            variant={showCreateForm ? "surface" : "primary"}
            size="sm"
            pill
            onClick={() => setShowCreateForm((v) => !v)}
          >
            {showCreateForm ? (
              <>
                <X className="h-3.5 w-3.5" />
                Close
              </>
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                New Environment
              </>
            )}
          </Button>
        }
      />

      {feedback && (
        <div
          className={`px-4 py-2.5 border rounded-[6px] text-xs font-mono flex items-center justify-between gap-2 ${
            feedback.type === "error"
              ? "bg-terracotta-soft/70 border-terracotta text-ink"
              : "bg-slate-soft/60 border-slate text-ink"
          }`}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-muted hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Create Environment Form */}
      {showCreateForm && (
        <Card tone="surface" className="p-5">
          <form onSubmit={handleCreate} className="flex flex-col sm:flex-row gap-3 items-end">
            <div className="flex-1 w-full flex flex-col gap-1.5">
              <label
                htmlFor="env-new-name"
                className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
              >
                Environment Name
              </label>
              <input
                id="env-new-name"
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Development, Testing, Production"
                autoFocus
                className="h-9 px-3 bg-paper border border-line rounded-[4px] text-sm text-ink focus:outline-none focus:border-ink/45"
              />
            </div>
            <Button type="submit" variant="primary" size="sm" pill disabled={busy} className="h-9 px-5">
              Create
            </Button>
          </form>
        </Card>
      )}

      {isLoading ? (
        <div className="p-10 text-center font-mono text-xs uppercase tracking-widest text-muted border border-line rounded-[6px] bg-surface">
          Loading environments…
        </div>
      ) : environments.length === 0 ? (
        <EmptyState
          icon={SlidersHorizontal}
          title="No environments yet"
          description="Create Development, Testing, or Production environments to manage reusable {{variables}} across requests."
          action={
            <Button variant="primary" size="sm" pill onClick={() => setShowCreateForm(true)}>
              <Plus className="h-3.5 w-3.5" />
              Create Environment
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-6 items-start">
          {/* Environment List */}
          <Card tone="surface" className="p-3 flex flex-col gap-2">
            <span className="px-2 pt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
              Available Environments
            </span>
            {environments.map((env) => {
              const isSelected = env._id === selectedEnv?._id;
              const isActive = env._id === activeEnvironmentId;
              return (
                <button
                  key={env._id}
                  type="button"
                  onClick={() => setSelectedId(env._id)}
                  className={`w-full text-left p-3 rounded-[4px] border transition-colors cursor-pointer flex flex-col gap-1 ${
                    isSelected
                      ? "bg-terracotta-soft/70 border-terracotta/70"
                      : "bg-paper/60 border-line hover:bg-paper"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-ink truncate">
                      {env.name}
                    </span>
                    {isActive && (
                      <Badge tone="solidTerracotta" className="text-[9px] px-1.5 py-0">
                        Active
                      </Badge>
                    )}
                  </div>
                  <span className="font-mono text-[10px] text-muted">
                    {env.variables?.length || 0} variables
                  </span>
                </button>
              );
            })}
          </Card>

          {/* Variable Editor */}
          {selectedEnv && (
            <Card tone="surface" className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-paper/70 border-b border-line">
                {editingName ? (
                  <form onSubmit={handleRename} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      autoFocus
                      className="h-8 px-2.5 bg-surface border border-line rounded-[4px] text-sm font-display font-semibold text-ink focus:outline-none"
                    />
                    <Button type="submit" variant="primary" size="sm" pill disabled={busy}>
                      Save
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingName(false)}
                    >
                      Cancel
                    </Button>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-display text-lg font-bold uppercase tracking-tight text-ink">
                      {selectedEnv.name}
                    </h2>
                    {selectedEnv._id === activeEnvironmentId ? (
                      <Badge tone="terracotta">
                        <Check className="h-3 w-3" />
                        Active in Workspace
                      </Badge>
                    ) : (
                      <Button
                        variant="surface"
                        size="sm"
                        pill
                        onClick={() => setActiveEnvironmentId(selectedEnv._id)}
                      >
                        Set Active
                      </Button>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingName(true)}
                    title="Rename environment"
                    className="p-1.5 rounded-[4px] text-muted hover:text-ink hover:bg-surface cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicate(selectedEnv)}
                    title="Duplicate environment"
                    className="p-1.5 rounded-[4px] text-muted hover:text-ink hover:bg-surface cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteEnv(selectedEnv)}
                    title="Delete environment"
                    className="p-1.5 rounded-[4px] text-muted hover:text-ink hover:bg-terracotta-soft cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-5 flex flex-col gap-4">
                {/* Search + Add + Save */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="relative flex-1 max-w-xs">
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted" />
                    <input
                      type="text"
                      value={varSearch}
                      onChange={(e) => setVarSearch(e.target.value)}
                      placeholder="Search variables…"
                      className="w-full h-8 pl-8 pr-3 bg-paper border border-line rounded-full text-xs font-mono text-ink focus:outline-none focus:border-ink/40"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="surface" size="sm" pill onClick={handleAddVar}>
                      <Plus className="h-3.5 w-3.5" />
                      Add Variable
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      pill
                      onClick={handleSaveVariables}
                      disabled={busy}
                    >
                      {busy ? "Saving…" : "Save Variables"}
                    </Button>
                  </div>
                </div>

                {/* Variable Table */}
                {filteredVars.length === 0 ? (
                  <div className="p-6 bg-paper/60 border border-dashed border-ink/20 rounded-[4px] text-center text-xs text-muted">
                    No variables found. Add variables like <code>baseUrl</code>, <code>apiVersion</code>, or <code>authToken</code> and reference them with <code>{"{{baseUrl}}"}</code>.
                  </div>
                ) : (
                  <div className="w-full overflow-x-auto border border-line rounded-[4px]">
                    <table className="w-full min-w-[540px] text-left border-collapse">
                      <thead>
                        <tr className="bg-paper/70 border-b border-line font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                          <th className="w-10 px-2.5 py-2 border-r border-line text-center">On</th>
                          <th className="px-2.5 py-2 border-r border-line">Variable</th>
                          <th className="px-2.5 py-2 border-r border-line">Value</th>
                          <th className="w-20 px-2 py-2 border-r border-line text-center">Secret</th>
                          <th className="w-11 px-2 py-2 text-center">Del</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredVars.map((row) => {
                          const isRevealed = Boolean(revealedKeys[row._rowId]);
                          return (
                            <tr
                              key={row._rowId}
                              className="border-b border-line/70 last:border-b-0 bg-surface"
                            >
                              <td className="px-2.5 py-2 border-r border-line/70 text-center">
                                <input
                                  type="checkbox"
                                  checked={row.enabled}
                                  onChange={(e) =>
                                    handleUpdateVar(row._rowId, "enabled", e.target.checked)
                                  }
                                  className="h-3.5 w-3.5 accent-terracotta cursor-pointer"
                                />
                              </td>
                              <td className="px-2 py-1.5 border-r border-line/70">
                                <input
                                  type="text"
                                  value={row.key}
                                  onChange={(e) =>
                                    handleUpdateVar(row._rowId, "key", e.target.value)
                                  }
                                  placeholder="e.g. baseUrl"
                                  className="w-full px-2 py-1 bg-transparent font-mono text-xs text-ink focus:outline-none focus:bg-paper rounded-[2px]"
                                />
                              </td>
                              <td className="px-2 py-1.5 border-r border-line/70">
                                <div className="relative flex items-center">
                                  <input
                                    type={row.isSecret && !isRevealed ? "password" : "text"}
                                    value={row.value}
                                    onChange={(e) =>
                                      handleUpdateVar(row._rowId, "value", e.target.value)
                                    }
                                    placeholder={
                                      row.isSecret ? "Session-only secret" : "value"
                                    }
                                    className="w-full px-2 py-1 pr-7 bg-transparent font-mono text-xs text-ink focus:outline-none focus:bg-paper rounded-[2px]"
                                  />
                                  {row.isSecret && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRevealedKeys((prev) => ({
                                          ...prev,
                                          [row._rowId]: !prev[row._rowId],
                                        }))
                                      }
                                      aria-label={isRevealed ? "Hide value" : "Show value"}
                                      className="absolute right-1.5 text-muted hover:text-ink cursor-pointer"
                                    >
                                      {isRevealed ? (
                                        <EyeOff className="h-3.5 w-3.5" />
                                      ) : (
                                        <Eye className="h-3.5 w-3.5" />
                                      )}
                                    </button>
                                  )}
                                </div>
                              </td>
                              <td className="px-2 py-1.5 border-r border-line/70 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateVar(row._rowId, "isSecret", !row.isSecret)
                                  }
                                  title="Toggle secret (session-only)"
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-mono text-[9px] uppercase cursor-pointer ${
                                    row.isSecret
                                      ? "bg-terracotta text-ink border-terracotta"
                                      : "bg-paper text-muted border-line hover:text-ink"
                                  }`}
                                >
                                  <Lock className="h-2.5 w-2.5" />
                                  {row.isSecret ? "On" : "Off"}
                                </button>
                              </td>
                              <td className="px-2 py-1.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveVar(row._rowId)}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded-[3px] text-muted hover:text-ink hover:bg-terracotta-soft cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-muted">
                  <Lock className="h-3.5 w-3.5 text-terracotta shrink-0" />
                  <span>
                    Secret variables are masked and kept strictly in memory for the current session — they are never persisted in plaintext to MongoDB, localStorage, or request history.
                  </span>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDeleteEnv)}
        title="Delete Environment"
        description={`Permanently delete "${confirmDeleteEnv?.name}" and its variable configuration?`}
        confirmLabel="Delete Environment"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDeleteEnv(null)}
      />
    </div>
  );
}

export default EnvironmentsPage;
