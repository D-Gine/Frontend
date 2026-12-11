"use client";

import { useContext, useState } from "react";
import { Sparkles } from "lucide-react";
import { useRulesetId } from "./ruleset_id";
import { ReadOnlyContext } from "./read_only";
import { useInsideGenerate } from "./generate_scope";
import "./setters.css";

interface GenerateButtonProps {
  typeId: string | undefined;
  components?: Record<string, unknown>;
  onGenerated: (value: unknown) => void;
}

export default function GenerateButton({
  typeId,
  components = {},
  onGenerated,
}: GenerateButtonProps) {
  const rulesetId = useRulesetId();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inside = useInsideGenerate();
  const readOnly = useContext(ReadOnlyContext);

  if (readOnly || inside || !rulesetId || !typeId) {
    return null;
  }

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/${rulesetId}/type/${typeId}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(components),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          data && typeof data === "object" && typeof data.error === "string"
            ? data.error
            : "Erreur lors de la génération";
        setError(msg);
        return;
      }
      const generatedValue =
        data && typeof data === "object" && typeId in data
          ? (data as Record<string, unknown>)[typeId]
          : data;
      onGenerated(generatedValue);
    } catch {
      setError("Erreur lors de la génération");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ts-generate">
      <button
        type="button"
        className="ts-generate-btn"
        onClick={handleGenerate}
        disabled={loading}
      >
        {/*<Sparkles size={15} aria-hidden />*/}
        {loading ? "Génération…" : "Générer"}
      </button>
      {error && (
        <p className="ts-note ts-note--error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
