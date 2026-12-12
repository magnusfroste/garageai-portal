import { buyerNeedsFirstAnswer } from "@/models/services/buyerFirstAnswer";
import { creditsText, needsCreditWarning } from "@/models/services/credits";
import { defaultKeyDisplayAvailable, defaultKeyTimingAllowed } from "@/models/services/defaultKeyTiming";
import { useStarterCredit } from "@/hooks/useStarterCredit";
import { cn } from "@/lib/utils";
import { useEffect } from "react";
import { Navigate, Outlet, useNavigate, useLocation } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useSession } from "@/hooks/useSession";
import { useAuth } from "@/hooks/useAuth";
import { useLitellmUser } from "@/hooks/useLitellmUser";
import { useProfile } from "@/hooks/useProfile";
import { useDefaultKey } from "@/hooks/useDefaultKey";
import { useBuyerFirstRequest } from "@/hooks/useBuyerFirstRequest";
import { ShowKeyOnceDialog } from "@/views/Dashboard/components/ShowKeyOnceDialog";
import { StarterCreditCard } from "@/views/Dashboard/components/StarterCreditCard";
import { useUserBudget } from "@/hooks/useUserBudget";
import { AppSidebar } from "./AppSidebar";
import { GlobalSearch } from "./GlobalSearch";
import { HELP_URL } from "@/models/services/navigation";
import { CreditCard, HelpCircle, LogOut, User, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { t } from "@/i18n";
import { AnnouncementBar } from "@/views/Announcements/AnnouncementBar";
import { SupportProvider, SupportHeaderButton } from "@/views/Support/SupportProvider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { AccountTermsBanner } from "@/views/Account/components/AccountTermsBanner";
import { TermsAcceptDialog } from "@/views/Account/components/TermsAcceptDialog";
import { ACCOUNT_TERMS_URL, ACCOUNT_PRIVACY_URL } from "@/models/services/accountTermsService";
const formatBalance = (n: number) => `${creditsText(n.toFixed(2))}`;

export const AppLayout = () => {
  const { session, loading } = useSession();
  const location = useLocation();
  if (loading) return <p className="p-6 text-sm text-muted-foreground">{t("Checking your session…")}</p>;
  if (!session) return <Navigate to={`/auth?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return <SignedInLayout />;
};

const SignedInLayout = () => {
  const { checkAuth, signOut } = useAuth();
  const navigate = useNavigate();
  const { profile } = useProfile();
  const { budget, refetch: refreshBudget } = useUserBudget();
  const starterCredit = useStarterCredit();
  useLitellmUser();
  const location = useLocation();
  const firstRequest = useBuyerFirstRequest(profile?.signup_intent === "buyer");
  const inlineTerms = (location.pathname === "/dashboard/keys" && new URLSearchParams(location.search).has("setup")) || (buyerNeedsFirstAnswer(profile?.signup_intent, firstRequest.data ?? null, profile?.first_goal) && (location.pathname === "/dashboard" || (location.pathname === "/dashboard/keys" && !location.search.includes("manage=1"))));
  const defaultKey = useDefaultKey(profile, defaultKeyDisplayAvailable(location.pathname, inlineTerms) && defaultKeyTimingAllowed({
    settingsLoaded: !starterCredit.settingsLoading,
    starterAmount: starterCredit.amount,
    refused: starterCredit.refused,
    budgetRemaining: budget?.budget_remaining,
  }));
  const inlineKey = location.pathname === "/dashboard/chat" || inlineTerms;

  useEffect(() => {
    checkAuth();
  }, []);

  const initials = profile?.full_name
    ? profile.full_name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
    : profile?.email?.[0]?.toUpperCase() || "?";

  return (
    <SupportProvider>
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-12 flex items-center gap-3 border-b border-border/50 px-4 sticky top-0 z-40 bg-background/80 backdrop-blur-sm">
            <SidebarTrigger />
            <div className="flex-1 flex justify-center min-w-0">
              <GlobalSearch />
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <SupportHeaderButton />
              {budget && (
                <Button variant="outline" size="sm" className={cn("h-8 gap-1.5", needsCreditWarning(budget.budget_remaining) && "border-warning-border bg-warning-surface text-warning-foreground hover:bg-warning-surface/80")} onClick={() => navigate("/dashboard/credits")} title={t("Remaining balance")}>
                  <Wallet className={cn("w-3.5 h-3.5", needsCreditWarning(budget.budget_remaining) ? "text-warning-foreground" : "text-primary")} />
                  <span className="tabular-nums">{formatBalance(budget.budget_remaining)}</span>
                </Button>
              )}
              <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-muted-foreground hover:text-foreground" onClick={() => navigate(HELP_URL)}>
                <HelpCircle className="w-4 h-4" />
                <span className="hidden sm:inline">{t("Help")}</span>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button aria-label={t("Account")} className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold hover:bg-primary/20 transition-colors">
                    {initials}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <div className="px-2 py-1.5">
                    <p className="text-sm font-medium truncate">{profile?.full_name || t("Account")}</p>
                    <p className="text-xs text-muted-foreground truncate">{profile?.email}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/dashboard/account")}>
                    <User className="w-4 h-4 mr-2" />
                    {t("Profile")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate("/dashboard/credits")}>
                    <CreditCard className="w-4 h-4 mr-2" />
                    {t("Billing & credits")}
                  </DropdownMenuItem>
                  
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild><a href={ACCOUNT_TERMS_URL} target="_blank" rel="noopener noreferrer">{t("Terms")}</a></DropdownMenuItem>
                  <DropdownMenuItem asChild><a href={ACCOUNT_PRIVACY_URL} target="_blank" rel="noopener noreferrer">{t("Privacy")}</a></DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={signOut}>
                    <LogOut className="w-4 h-4 mr-2" />
                    {t("Sign out")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>
          <AnnouncementBar />
          {!inlineTerms && <AccountTermsBanner />}<TermsAcceptDialog />
          <ShowKeyOnceDialog title={t("Your API key")} keyValue={inlineKey ? null : defaultKey.created?.key ?? null} onClose={defaultKey.dismiss} />
          <main className="flex-1 overflow-auto">
            {["/dashboard", "/dashboard/chat", "/dashboard/credits", "/connect", "/dashboard/connect", "/dashboard/offer"].includes(location.pathname) && (
              <div className="px-4 pt-4"><StarterCreditCard onClaimed={refreshBudget} /></div>
            )}
            <Outlet context={{ defaultKey }} />
          </main>
        </div>
      </div>
    </SidebarProvider>
    </SupportProvider>
  );
};
