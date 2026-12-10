/**
 * Workspace dictionary registry — merges the common dictionary with the
 * per-module dictionaries. Keys are the exact English source strings;
 * English needs no entries (t() falls back to the key itself).
 */

import { commonDict } from "@/lib/i18n/dictionaries/common"
import { agendaDict } from "@/lib/i18n/dictionaries/agenda"
import { dashboardDict } from "@/lib/i18n/dictionaries/dashboard"
import { inspectionsDict } from "@/lib/i18n/dictionaries/inspections"
import { equipmentDict } from "@/lib/i18n/dictionaries/equipment"
import { locationsDict } from "@/lib/i18n/dictionaries/locations"
import { capaDict } from "@/lib/i18n/dictionaries/capa"
import { defectsDict } from "@/lib/i18n/dictionaries/defects"
import { alertsDict } from "@/lib/i18n/dictionaries/alerts"
import { mapDict } from "@/lib/i18n/dictionaries/map"
import { activityDict } from "@/lib/i18n/dictionaries/activity"
import { teamDict } from "@/lib/i18n/dictionaries/team"
import { reportsDict } from "@/lib/i18n/dictionaries/reports"
import { templatesDict } from "@/lib/i18n/dictionaries/templates"
import { usersDict } from "@/lib/i18n/dictionaries/users"
import { standardsDict } from "@/lib/i18n/dictionaries/standards"
import { auditDict } from "@/lib/i18n/dictionaries/audit"
import { settingsDict } from "@/lib/i18n/dictionaries/settings"
import { notificationsDict } from "@/lib/i18n/dictionaries/notifications"
import { messagesDict } from "@/lib/i18n/dictionaries/messages"
import { clientsDict } from "@/lib/i18n/dictionaries/clients"
import { contractsDict } from "@/lib/i18n/dictionaries/contracts"
import { inspectorDict } from "@/lib/i18n/dictionaries/inspector"

export const ptDictionary: Record<string, string> = {
  ...commonDict,
  ...agendaDict,
  ...dashboardDict,
  ...inspectionsDict,
  ...equipmentDict,
  ...locationsDict,
  ...capaDict,
  ...defectsDict,
  ...alertsDict,
  ...mapDict,
  ...activityDict,
  ...teamDict,
  ...reportsDict,
  ...templatesDict,
  ...usersDict,
  ...standardsDict,
  ...auditDict,
  ...settingsDict,
  ...notificationsDict,
  ...messagesDict,
  ...clientsDict,
  ...contractsDict,
  ...inspectorDict,
}
