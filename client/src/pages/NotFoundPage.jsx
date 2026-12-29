import { Link } from "react-router-dom";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";

function NotFoundPage() {
  return (
    <div className="flex items-center justify-center py-20">
      <Card
        tone="surface"
        className="max-w-md w-full p-10 text-center flex flex-col items-center gap-4"
      >
        <Badge tone="terracotta">404</Badge>
        <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-ink">
          Page not found
        </h1>
        <p className="text-sm text-muted">
          The requested route does not exist in this workspace.
        </p>
        <Link to="/">
          <Button variant="primary" size="md" pill>
            Return to Overview
          </Button>
        </Link>
      </Card>
    </div>
  );
}

export default NotFoundPage;
