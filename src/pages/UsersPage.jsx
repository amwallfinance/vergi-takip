import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useLang } from "@/lib/LanguageContext";
import { useAuth } from "@/lib/AuthContext";
import { useToast } from "@/components/ui/use-toast";
import { UserPlus, ShieldCheck, Pencil } from "lucide-react";
import UserEditDialog from "@/components/users/UserEditDialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const ROLES = ["admin", "accountant", "client"];

export default function UsersPage() {
  const { t } = useLang();
  const { user } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("accountant");
  const [inviting, setInviting] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const items = await base44.entities.User.list();
      setUsers(items || []);
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (user?.role !== "admin") {
    return (
      <Card className="p-10 text-center border-border">
        <ShieldCheck className="h-10 w-10 mx-auto text-muted-foreground/40" />
        <p className="mt-3 text-muted-foreground">{t("settings.only_admin")}</p>
      </Card>
    );
  }

  const invite = async () => {
    if (!inviteEmail) return;
    setInviting(true);
    try {
      await base44.users.inviteUser(inviteEmail, inviteRole);
      toast({ title: "✓" });
      setInviteEmail("");
      load();
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setInviting(false);
    }
  };

  const changeRole = async (u, role) => {
    try {
      await base44.entities.User.update(u.id, { role });
      toast({ title: "✓" });
      load();
    } catch (e) {
      toast({ title: e.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-foreground" style={{ fontSize: "clamp(1.5rem, 3vw, 2.25rem)" }}>
          {t("nav.users")}
        </h1>
      </div>

      <Card className="p-5 border-border">
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex-1 space-y-1.5">
            <Label>{t("nav.users")}</Label>
            <Input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="email@example.com" />
          </div>
          <div className="space-y-1.5 sm:w-48">
            <Label>{t("common.status")}</Label>
            <Select value={inviteRole} onValueChange={setInviteRole}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {ROLES.map((r) => (
                  <SelectItem key={r} value={r}>{t(`role.${r}`)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={invite} disabled={inviting}>
            <UserPlus className="h-4 w-4" />
            {t("common.add")}
          </Button>
        </div>
      </Card>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-secondary border-t-primary rounded-full animate-spin" />
        </div>
      ) : (
        <Card className="border-border overflow-hidden">
          <div className="divide-y divide-border">
            {users.map((u) => (
              <div key={u.id} className="p-4 flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-secondary flex items-center justify-center text-sm font-semibold text-muted-foreground">
                  {(u.full_name || u.email || "?").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-foreground truncate">{u.full_name || u.email}</div>
                  {u.full_name && <div className="text-xs text-muted-foreground truncate">{u.email}</div>}
                </div>
                <div className="flex items-center gap-2">
                  {u.id === user.id ? (
                    <Badge>{t(`role.${u.role}`)}</Badge>
                  ) : (
                    <Select value={u.role} onValueChange={(v) => changeRole(u, v)}>
                      <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {ROLES.map((r) => (
                          <SelectItem key={r} value={r}>{t(`role.${r}`)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  <Button variant="ghost" size="icon" onClick={() => setEditing(u)} title={t("common.edit")}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <UserEditDialog
        user={editing}
        open={!!editing}
        onOpenChange={(v) => !v && setEditing(null)}
        onSaved={load}
        lockRole={editing?.id === user.id}
      />
    </div>
  );
}