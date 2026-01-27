"use client";

import { Fragment, useEffect, useState, useCallback } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Shield, Loader2, ChevronLeft, ChevronRight } from "lucide-react";

interface AuditLog {
  id: string;
  timestamp: string;
  userId: string | null;
  userEmail: string | null;
  source: string;
  action: string;
  entityType: string;
  entityId: string;
  patientId: string | null;
  dataBefore: unknown;
  dataAfter: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  requestPath: string | null;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const ENTITY_TYPES = [
  "Note",
  "MedicalRound",
  "Medication",
  "MedicationLog",
  "VitalSign",
  "Visitor",
  "Question",
  "Patient",
  "UserPatient",
  "WhatsAppMessage",
  "Notification",
  "FeatureFlag",
  "WhitelistEntry",
];

export default function AuditLogsPage() {
  const t = useTranslations("AuditLog");
  const tCommon = useTranslations("Common");
  const pathname = usePathname();

  const patientIdMatch = pathname.match(/\/p\/([^/]+)/);
  const patientId = patientIdMatch?.[1] ?? "";

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Filters
  const [entityType, setEntityType] = useState<string>("");
  const [action, setAction] = useState<string>("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);

  const fetchLogs = useCallback(async () => {
    if (!patientId) return;
    setIsLoading(true);

    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (entityType) params.set("entityType", entityType);
      if (action) params.set("action", action);
      if (startDate) params.set("startDate", new Date(startDate).toISOString());
      if (endDate) params.set("endDate", new Date(endDate).toISOString());

      const response = await fetch(
        `/api/patients/${patientId}/audit-logs?${params.toString()}`
      );
      if (response.ok) {
        const data = await response.json();
        setLogs(data.logs ?? []);
        setPagination(data.pagination);
      }
    } catch (error) {
      console.error("Failed to fetch audit logs:", error);
    } finally {
      setIsLoading(false);
    }
  }, [patientId, page, entityType, action, startDate, endDate]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleFilterChange = () => {
    setPage(1);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString("es-ES", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getActionBadgeClass = (act: string) => {
    switch (act) {
      case "CREATE":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "UPDATE":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      case "DELETE":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getActionLabel = (act: string) => {
    switch (act) {
      case "CREATE": return t("actionCreate");
      case "UPDATE": return t("actionUpdate");
      case "DELETE": return t("actionDelete");
      default: return act;
    }
  };

  const getSourceLabel = (src: string) => {
    switch (src) {
      case "COMMAND": return t("sourceCommand");
      case "MCP": return t("sourceMcp");
      case "WEBHOOK": return t("sourceWebhook");
      case "AUTH": return t("sourceAuth");
      case "SYSTEM": return t("sourceSystem");
      default: return src;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <Shield className="h-6 w-6" />
          <h1 className="text-2xl font-bold">{t("title")}</h1>
        </div>
        <p className="text-muted-foreground">{t("description")}</p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-sm font-medium">
                {t("filterByType")}
              </label>
              <Select
                value={entityType}
                onValueChange={(val) => {
                  setEntityType(val === "all" ? "" : val);
                  handleFilterChange();
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("allTypes")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("allTypes")}</SelectItem>
                  {ENTITY_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                {t("filterByAction")}
              </label>
              <Select
                value={action}
                onValueChange={(val) => {
                  setAction(val === "all" ? "" : val);
                  handleFilterChange();
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("allActions")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("allActions")}</SelectItem>
                  <SelectItem value="CREATE">{t("actionCreate")}</SelectItem>
                  <SelectItem value="UPDATE">{t("actionUpdate")}</SelectItem>
                  <SelectItem value="DELETE">{t("actionDelete")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                {t("startDate")}
              </label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  handleFilterChange();
                }}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                {t("endDate")}
              </label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  handleFilterChange();
                }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : logs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Shield className="h-12 w-12 text-muted-foreground/50" />
            <p className="mt-4 text-lg font-medium">{t("noLogs")}</p>
            <p className="text-sm text-muted-foreground">
              {t("noLogsDescription")}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("timestamp")}</TableHead>
                  <TableHead>{t("user")}</TableHead>
                  <TableHead>{t("action")}</TableHead>
                  <TableHead>{t("entityType")}</TableHead>
                  <TableHead>{t("entityId")}</TableHead>
                  <TableHead>{t("source")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <Fragment key={log.id}>
                    <TableRow
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() =>
                        setExpandedId(expandedId === log.id ? null : log.id)
                      }
                    >
                      <TableCell className="whitespace-nowrap text-sm">
                        {formatDate(log.timestamp)}
                      </TableCell>
                      <TableCell className="text-sm">
                        {log.userEmail ?? t("system")}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${getActionBadgeClass(log.action)}`}
                        >
                          {getActionLabel(log.action)}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">{log.entityType}</TableCell>
                      <TableCell className="max-w-[120px] truncate text-sm font-mono">
                        {log.entityId}
                      </TableCell>
                      <TableCell className="text-sm">
                        {getSourceLabel(log.source)}
                      </TableCell>
                    </TableRow>
                    {expandedId === log.id && (
                      <TableRow key={`${log.id}-detail`}>
                        <TableCell colSpan={6} className="bg-muted/30 p-4">
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            {log.dataBefore != null && (
                              <div>
                                <p className="mb-1 text-sm font-semibold">
                                  {t("before")}
                                </p>
                                <pre className="max-h-48 overflow-auto rounded bg-muted p-2 text-xs">
                                  {JSON.stringify(log.dataBefore, null, 2)}
                                </pre>
                              </div>
                            )}
                            {log.dataAfter != null && (
                              <div>
                                <p className="mb-1 text-sm font-semibold">
                                  {t("after")}
                                </p>
                                <pre className="max-h-48 overflow-auto rounded bg-muted p-2 text-xs">
                                  {JSON.stringify(log.dataAfter, null, 2)}
                                </pre>
                              </div>
                            )}
                          </div>
                          {log.requestPath && (
                            <p className="mt-2 text-xs text-muted-foreground">
                              Path: {log.requestPath}
                            </p>
                          )}
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          </Card>

          {/* Pagination */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {pagination.total} registros
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
                {tCommon("previous")}
              </Button>
              <span className="text-sm">
                {pagination.page} / {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                {tCommon("next")}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
