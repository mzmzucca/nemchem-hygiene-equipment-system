"use client"

import { useEffect, useRef, useState } from "react"
import { RefreshCw, Save, Loader2, BadgeCheck, Mail, Phone, ShieldCheck, CalendarDays, ClipboardCheck } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { SectionTitle, EmptyState } from "@/components/shared"
import { useApi } from "@/hooks/use-api"
import { useAppI18n } from "@/components/i18n/app-i18n"
import { ROLE_INFO } from "@/lib/permissions"
import type { ProfileData } from "@/lib/types"

/**
 * §17 My Profile — the inspector sees their own account and may update only
 * permitted personal fields (name, telephone, profile photo). Role, e-mail
 * and permissions are read-only by design (§20).
 */
export function ProfileModule() {
  const { data, isLoading, refetch, isFetching } = useApi<ProfileData>(["profile"], "/api/profile")
  const { t } = useAppI18n()
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [avatar, setAvatar] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const loaded = useRef(false)

  useEffect(() => {
    if (data && !loaded.current) {
      loaded.current = true
      setName(data.name)
      setPhone(data.phone ?? "")
      setAvatar(data.avatar ?? null)
    }
  }, [data])

  async function save() {
    setSaving(true)
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, ...(avatar ? { avatar } : {}) }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? t("Save failed")); return }
      toast.success(t("Profile updated"))
      loaded.current = false
      await refetch()
    } finally {
      setSaving(false)
    }
  }

  async function pickAvatar(file: File) {
    const reader = new FileReader()
    reader.onload = () => setAvatar(String(reader.result))
    reader.readAsDataURL(file)
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <SectionTitle title={t("My Profile")} />
        <Skeleton className="h-56" />
      </div>
    )
  }
  if (!data) {
    return <EmptyState title={t("Unable to load profile")} icon={ShieldCheck} />
  }

  const roleInfo = ROLE_INFO[data.role as keyof typeof ROLE_INFO]
  const initials = data.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()

  return (
    <div className="space-y-4 pb-16 lg:pb-0">
      <SectionTitle
        title={t("My Profile")}
        description={t("Personal information — role and permissions are managed by the Administrator")}
        action={
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className="h-4 w-4 mr-2" />{t("Refresh")}
          </Button>
        }
      />

      <Card>
        <CardContent className="p-6 space-y-5">
          <div className="flex items-center gap-4">
            <button
              className="relative h-16 w-16 rounded-full overflow-hidden border bg-muted flex items-center justify-center text-lg font-bold"
              onClick={() => fileRef.current?.click()}
              disabled={!data.active}
              title={t("Change photo")}
            >
              {avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatar} alt="avatar" className="h-full w-full object-cover" />
              ) : initials}
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) pickAvatar(f); e.target.value = "" }} />
            <div className="min-w-0">
              <p className="font-semibold text-lg leading-tight">{data.name}</p>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className="rounded-md px-2 py-0.5 text-xs font-semibold" style={{ background: roleInfo?.color, color: "white" }}>
                  {roleInfo?.label ?? data.role}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <BadgeCheck className={data.active ? "h-3.5 w-3.5 text-emerald-600" : "h-3.5 w-3.5 text-rose-600"} />
                  {data.active ? t("Active") : t("Inactive")}
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pf-name">{t("Full Name")}</Label>
              <Input id="pf-name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pf-phone">{t("Telephone")}</Label>
              <Input id="pf-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+258 …" />
            </div>
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-muted-foreground"><Mail className="h-3.5 w-3.5" />{t("Email")} <span className="opacity-60">({t("read-only")})</span></Label>
              <Input value={data.email} readOnly disabled />
            </div>
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1.5 text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5" />{t("Role")} <span className="opacity-60">({t("read-only")})</span></Label>
              <Input value={roleInfo?.label ?? data.role} readOnly disabled />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 border-t pt-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{t("Member since")}: {new Date(data.memberSince).toLocaleDateString()}</span>
            <span className="flex items-center gap-1.5"><ClipboardCheck className="h-3.5 w-3.5" />{t("Inspections assigned (all time)")}: <strong className="text-foreground">{data.inspectionsAssigned}</strong></span>
          </div>

          <Button onClick={save} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            {t("Save profile")}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
