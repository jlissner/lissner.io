import { LoginPage } from "@/features/auth/components/login-page";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { AppProvider } from "./provider";
import { AuthenticatedApp } from "./authenticated-app";

export default function App() {
  const { loading, user, error, refresh } = useAuth();

  if (loading) {
    return <div className="app app--loading">Loading…</div>;
  }

  if (error) {
    return (
      <div className="app app--loading">
        <p>Could not check your session.</p>
        <Button type="button" onClick={refresh}>
          Retry
        </Button>
      </div>
    );
  }

  if (!user) {
    return <LoginPage onSent={refresh} />;
  }

  return (
    <AppProvider>
      <AuthenticatedApp />
    </AppProvider>
  );
}
