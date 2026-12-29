import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Loader2, Lock } from "lucide-react";
import DocPreview from "../components/docs/DocPreview";
import EmptyState from "../components/ui/EmptyState";
import { docService } from "../services/docService";
import { extractApiError } from "../services/api";

function PublicDocPage() {
  const { token } = useParams();
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    docService
      .getPublicByToken(token)
      .then((data) => setDoc(data))
      .catch((err) => setError(extractApiError(err, "Shared documentation unavailable.")))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-6 w-6 text-terracotta animate-spin" />
        <span className="font-mono text-xs uppercase tracking-widest text-muted">
          Loading documentation…
        </span>
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="py-12">
        <EmptyState
          icon={Lock}
          title="Documentation Unavailable"
          description={error || "This link may be invalid or revoked by its owner."}
        />
      </div>
    );
  }

  return <DocPreview doc={doc} />;
}

export default PublicDocPage;
