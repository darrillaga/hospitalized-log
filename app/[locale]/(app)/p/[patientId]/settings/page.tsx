"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  User,
  Loader2,
  Save,
  Calendar,
  Building,
  MapPin,
  Phone,
  Plus,
  Trash2,
  Bell,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { format, differenceInDays } from "date-fns";
import { es } from "date-fns/locale";
import { useCurrentPatient } from "@/components/providers/patient-provider";
import { useMembers } from "@/lib/hooks/use-members";
import { MemberList } from "@/components/members/member-list";

interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relationship: string | null;
}

interface PatientDetails {
  id: string;
  name: string;
  roomNumber: string | null;
  floor: string | null;
  hospital: string;
  admissionDate: string;
  emergencyContacts: EmergencyContact[];
}

export default function PatientSettingsPage() {
  const t = useTranslations("Patient");
  const tCommon = useTranslations("Common");
  const pathname = usePathname();

  // Get patientId from URL
  const patientIdMatch = pathname.match(/\/p\/([^/]+)/);
  const patientId = patientIdMatch?.[1] ?? "";

  // Patient context is available if needed
  useCurrentPatient();

  const [patientDetails, setPatientDetails] = useState<PatientDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [floor, setFloor] = useState("");
  const [hospital, setHospital] = useState("");
  const [admissionDate, setAdmissionDate] = useState("");

  // New contact form
  const [newContactName, setNewContactName] = useState("");
  const [newContactPhone, setNewContactPhone] = useState("");
  const [newContactRelationship, setNewContactRelationship] = useState("");
  const [isAddingContact, setIsAddingContact] = useState(false);

  // Members
  const {
    members,
    isLoading: isMembersLoading,
    isOwner,
    canAdd: canAddMember,
    memberCount,
    maxMembers,
    addMember,
    updateRole,
    removeMember,
  } = useMembers(patientId);

  useEffect(() => {
    async function fetchPatientDetails() {
      if (!patientId) return;

      try {
        const response = await fetch(`/api/patients/${patientId}`);
        if (response.ok) {
          const data = await response.json();
          setPatientDetails(data);
          populateForm(data);
        }
      } catch (error) {
        console.error("Failed to fetch patient details:", error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchPatientDetails();
  }, [patientId]);

  const populateForm = (p: PatientDetails) => {
    setName(p.name);
    setRoomNumber(p.roomNumber ?? "");
    setFloor(p.floor ?? "");
    setHospital(p.hospital);
    setAdmissionDate(format(new Date(p.admissionDate), "yyyy-MM-dd"));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !name.trim() || !hospital.trim() || !admissionDate) return;

    setIsSaving(true);
    try {
      const response = await fetch(`/api/patients/${patientId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          roomNumber: roomNumber.trim() || undefined,
          floor: floor.trim() || undefined,
          hospital: hospital.trim(),
          admissionDate: new Date(admissionDate).toISOString(),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setPatientDetails((prev) => (prev ? { ...prev, ...data } : data));
        setIsEditing(false);
        toast.success("Paciente actualizado");
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al guardar");
      }
    } catch {
      toast.error("Error al guardar");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !newContactName.trim() || !newContactPhone.trim()) return;

    setIsAddingContact(true);
    try {
      const response = await fetch("/api/patient/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientId,
          name: newContactName.trim(),
          phone: newContactPhone.trim(),
          relationship: newContactRelationship.trim() || undefined,
        }),
      });

      if (response.ok) {
        const contact = await response.json();
        setPatientDetails((prev) =>
          prev ? { ...prev, emergencyContacts: [...prev.emergencyContacts, contact] } : prev
        );
        setNewContactName("");
        setNewContactPhone("");
        setNewContactRelationship("");
        toast.success("Contacto agregado");
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al agregar contacto");
      }
    } catch {
      toast.error("Error al agregar contacto");
    } finally {
      setIsAddingContact(false);
    }
  };

  const handleDeleteContact = async (contactId: string) => {
    try {
      const response = await fetch(`/api/patient/contacts/${contactId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setPatientDetails((prev) =>
          prev
            ? {
                ...prev,
                emergencyContacts: prev.emergencyContacts.filter((c) => c.id !== contactId),
              }
            : prev
        );
        toast.success("Contacto eliminado");
      } else {
        const error = await response.json();
        toast.error(error.error ?? "Error al eliminar contacto");
      }
    } catch {
      toast.error("Error al eliminar contacto");
    }
  };

  const daysHospitalized = patientDetails
    ? differenceInDays(new Date(), new Date(patientDetails.admissionDate))
    : 0;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <User className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{t("title")}</h1>
            {patientDetails && (
              <p className="text-muted-foreground">
                {t("daysHospitalized", { count: daysHospitalized })}
              </p>
            )}
          </div>
        </div>
        {patientDetails && !isEditing && (
          <Button variant="outline" onClick={() => setIsEditing(true)}>
            {tCommon("edit")}
          </Button>
        )}
      </div>

      {/* Patient Info Form/View */}
      <Card>
        <CardHeader>
          <CardTitle>{patientDetails ? patientDetails.name : "Informacion del Paciente"}</CardTitle>
          {patientDetails && (
            <CardDescription>
              <Badge variant="secondary" className="gap-1">
                <Calendar className="h-3 w-3" />
                Ingreso:{" "}
                {format(new Date(patientDetails.admissionDate), "d MMMM yyyy", { locale: es })}
              </Badge>
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">{t("name")} *</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nombre del paciente"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hospital">{t("hospitalName")} *</Label>
                  <Input
                    id="hospital"
                    value={hospital}
                    onChange={(e) => setHospital(e.target.value)}
                    placeholder="Hospital General"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="roomNumber">{t("roomNumber")}</Label>
                  <Input
                    id="roomNumber"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="101"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="floor">{t("floor")}</Label>
                  <Input
                    id="floor"
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                    placeholder="3"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="admissionDate">{t("admissionDate")} *</Label>
                  <Input
                    id="admissionDate"
                    type="date"
                    value={admissionDate}
                    onChange={(e) => setAdmissionDate(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                {patientDetails && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsEditing(false);
                      populateForm(patientDetails);
                    }}
                    disabled={isSaving}
                  >
                    {tCommon("cancel")}
                  </Button>
                )}
                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  <Save className="mr-2 h-4 w-4" />
                  {tCommon("save")}
                </Button>
              </div>
            </form>
          ) : patientDetails ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <Building className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">{t("hospitalName")}</p>
                  <p className="font-medium">{patientDetails.hospital}</p>
                </div>
              </div>
              {patientDetails.roomNumber && (
                <div className="flex items-center gap-3">
                  <MapPin className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Ubicacion</p>
                    <p className="font-medium">
                      Habitacion {patientDetails.roomNumber}
                      {patientDetails.floor && `, Piso ${patientDetails.floor}`}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="text-muted-foreground">No se encontro informacion del paciente.</p>
          )}
        </CardContent>
      </Card>

      {/* Notification Settings Link */}
      {patientDetails && (
        <Card>
          <CardContent className="p-0">
            <Link
              href={`/es/p/${patientId}/settings/notifications`}
              className="flex items-center justify-between p-4 transition-colors hover:bg-muted/50"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <Bell className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Notificaciones</p>
                  <p className="text-sm text-muted-foreground">
                    Configura recordatorios por WhatsApp
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Member Management */}
      {patientDetails && (
        <MemberList
          patientId={patientId}
          members={members}
          isLoading={isMembersLoading}
          isOwner={isOwner}
          canAdd={canAddMember}
          memberCount={memberCount}
          maxMembers={maxMembers}
          onAddMember={addMember}
          onUpdateRole={updateRole}
          onRemoveMember={removeMember}
        />
      )}

      {/* Emergency Contacts */}
      {patientDetails && (
        <Card>
          <CardHeader>
            <CardTitle>{t("emergencyContacts")}</CardTitle>
            <CardDescription>Contactos importantes para el cuidado del paciente</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {patientDetails.emergencyContacts.length > 0 && (
              <div className="space-y-3">
                {patientDetails.emergencyContacts.map((contact) => (
                  <div
                    key={contact.id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div className="flex items-center gap-3">
                      <Phone className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="font-medium">{contact.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {contact.phone}
                          {contact.relationship && ` - ${contact.relationship}`}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteContact(contact.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddContact} className="space-y-3 rounded-lg border p-4">
              <p className="text-sm font-medium">{t("addContact")}</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <Input
                  value={newContactName}
                  onChange={(e) => setNewContactName(e.target.value)}
                  placeholder="Nombre"
                  required
                />
                <Input
                  value={newContactPhone}
                  onChange={(e) => setNewContactPhone(e.target.value)}
                  placeholder="Telefono"
                  required
                />
                <Input
                  value={newContactRelationship}
                  onChange={(e) => setNewContactRelationship(e.target.value)}
                  placeholder="Relacion (opcional)"
                />
              </div>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                disabled={!newContactName.trim() || !newContactPhone.trim() || isAddingContact}
              >
                {isAddingContact ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="mr-2 h-4 w-4" />
                )}
                {t("addContact")}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
