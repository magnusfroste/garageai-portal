import { useState } from "react";
import { AdminUser } from "@/models/types/admin.types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Pencil } from "lucide-react";
import { format } from "date-fns";
import { t } from "@/i18n";

interface UserTableProps {
  users: AdminUser[];
  onEdit: (user: AdminUser) => void;
  onGrantStarterCredit: (userId: string) => void;
  grantingUserId: string | null;
  isUpdating: boolean;
}

export const UserTable = ({ users, onEdit, onGrantStarterCredit, grantingUserId, isUpdating }: UserTableProps) => {
  const [grantUser, setGrantUser] = useState<AdminUser | null>(null);
  return <>
    <div className="rounded-md border overflow-x-auto">
      <Table>
        <TableHeader><TableRow>
          <TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Budget</TableHead><TableHead>Spend</TableHead><TableHead>Remaining</TableHead><TableHead>Registered</TableHead><TableHead>{t("Terms version")}</TableHead><TableHead>{t("Keys")}</TableHead><TableHead className="text-right">Actions</TableHead>
        </TableRow></TableHeader>
        <TableBody>
          {users.map((user) => {
            const remaining = user.litellm_budget ? user.litellm_budget.max_budget - user.litellm_budget.spend : null;
            return <TableRow key={user.id}>
              <TableCell className="font-medium">{user.full_name || "—"}</TableCell>
              <TableCell>
                <div>{user.email}</div>
                {user.starter_credit_refusal && <Badge variant="warning" className="mt-1 text-[10px]">{t("Starter credit refused: {reason}", { reason: user.starter_credit_refusal.reason })}</Badge>}
              </TableCell>
              <TableCell>{user.litellm_budget ? <span className="font-medium">${user.litellm_budget.max_budget.toFixed(0)}</span> : <span className="text-muted-foreground text-xs">—</span>}</TableCell>
              <TableCell>{user.litellm_budget ? <span className="text-muted-foreground">${user.litellm_budget.spend.toFixed(2)}</span> : <span className="text-muted-foreground text-xs">—</span>}</TableCell>
              <TableCell>{remaining !== null ? <span className={remaining <= 0 ? "text-destructive font-medium" : "text-green-600 font-medium"}>${remaining.toFixed(2)}</span> : <span className="text-muted-foreground text-xs">—</span>}</TableCell>
              <TableCell className="text-muted-foreground text-sm">{format(new Date(user.created_at), "yyyy-MM-dd")}</TableCell>
              <TableCell className="text-xs">{user.terms_version || "—"}</TableCell>
              <TableCell className="text-xs tabular-nums">{user.api_key_count ?? 0}</TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-2">
                  {!user.starter_credit_claimed_at && <Button variant="outline" size="sm" onClick={() => setGrantUser(user)} disabled={!!grantingUserId}>{grantingUserId === user.id ? t("Granting…") : t("Grant starter credit")}</Button>}
                  {user.litellm_user_id && <span className="text-muted-foreground text-xs font-mono truncate max-w-[120px]" title={user.litellm_user_id}>{user.litellm_user_id.slice(0, 8)}…</span>}
                  <Button variant="ghost" size="sm" onClick={() => onEdit(user)} disabled={isUpdating || !!grantingUserId} aria-label={t("Edit user")}><Pencil className="w-4 h-4" /></Button>
                </div>
              </TableCell>
            </TableRow>;
          })}
          {users.length === 0 && <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">No users found</TableCell></TableRow>}
        </TableBody>
      </Table>
    </div>
    <AlertDialog open={!!grantUser} onOpenChange={(open) => { if (!open) setGrantUser(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("Grant starter credit?")}</AlertDialogTitle>
          <AlertDialogDescription>{t("Grant the configured starter credit to {email}. This can only succeed once and also updates the gateway balance.", { email: grantUser?.email ?? "" })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={() => { if (grantUser) onGrantStarterCredit(grantUser.id); setGrantUser(null); }}>{t("Grant starter credit")}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
};
