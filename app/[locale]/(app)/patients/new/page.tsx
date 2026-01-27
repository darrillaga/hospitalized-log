"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { ArrowLeft, Loader2 } from "lucide-react";
import { usePatients } from "@/components/providers/patient-provider";
import Link from "next/link";

const formSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  hospital: z.string().min(1, "El hospital es requerido"),
  roomNumber: z.string().optional(),
  floor: z.string().optional(),
  admissionDate: z.string().min(1, "La fecha de ingreso es requerida"),
});

type FormValues = z.infer<typeof formSchema>;

export default function NewPatientPage() {
  const router = useRouter();
  const pathname = usePathname();
  const locale = pathname.split("/")[1] ?? "es";
  const t = useTranslations("Patients");
  const tPatient = useTranslations("Patient");
  const tCommon = useTranslations("Common");

  const { canCreate, refreshPatients } = usePatients();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      hospital: "",
      roomNumber: "",
      floor: "",
      admissionDate: new Date().toISOString().split("T")[0],
    },
  });

  const onSubmit = async (values: FormValues) => {
    if (!canCreate) {
      toast.error(t("limitReached"));
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          admissionDate: new Date(values.admissionDate).toISOString(),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to create patient");
      }

      const patient = await response.json();

      toast.success(t("patientCreated"));
      await refreshPatients();

      // Navigate to the new patient's dashboard
      router.push(`/${locale}/p/${patient.id}/dashboard`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("createError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!canCreate) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href={`/${locale}/patients`}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="text-2xl font-bold">{t("addPatient")}</h1>
        </div>

        <Card>
          <CardContent className="py-12 text-center">
            <h3 className="text-lg font-medium">{t("limitReached")}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{t("limitReachedHelp")}</p>
            <Button asChild className="mt-4">
              <Link href={`/${locale}/patients`}>{tCommon("back")}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/${locale}/patients`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{t("addPatient")}</h1>
          <p className="text-sm text-muted-foreground">{t("addPatientHelp")}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{tPatient("title")}</CardTitle>
          <CardDescription>{t("fillPatientInfo")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{tPatient("name")}</FormLabel>
                    <FormControl>
                      <Input placeholder="Juan Garcia" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="hospital"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{tPatient("hospitalName")}</FormLabel>
                    <FormControl>
                      <Input placeholder="Hospital General" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="floor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{tPatient("floor")}</FormLabel>
                      <FormControl>
                        <Input placeholder="3" {...field} />
                      </FormControl>
                      <FormDescription>Opcional</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="roomNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{tPatient("roomNumber")}</FormLabel>
                      <FormControl>
                        <Input placeholder="301" {...field} />
                      </FormControl>
                      <FormDescription>Opcional</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="admissionDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{tPatient("admissionDate")}</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-4">
                <Button type="button" variant="outline" asChild className="flex-1">
                  <Link href={`/${locale}/patients`}>{tCommon("cancel")}</Link>
                </Button>
                <Button type="submit" disabled={isSubmitting} className="flex-1">
                  {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {tCommon("save")}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
