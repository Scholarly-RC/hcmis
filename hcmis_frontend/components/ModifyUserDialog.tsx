"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/lib/toast";

interface Department {
  id: number;
  name: string;
}

interface FullUser {
  id: number;
  first_name: string;
  middle_name?: string;
  last_name: string;
  email: string;
  address?: string;
  date_of_birth?: string;
  phone_number?: string;
  civil_status?: string;
  religion?: string;
  education?: string;
  degrees_earned?: string;
  date_of_hiring?: string;
  employee_number?: string;
  rank?: string;
  department?: Department;
  user_role?: string;
}

const userSchema = z.object({
  first_name: z.string().min(1, "First name is required"),
  middle_name: z.string().optional(),
  last_name: z.string().min(1, "Last name is required"),
  address: z.string().optional(),
  date_of_birth: z.string().optional(),
  phone_number: z.string().optional(),
  civil_status: z.string().optional(),
  religion: z.string().optional(),
  education: z.string().optional(),
  degrees_earned: z.string().optional(),
  date_of_hiring: z.string().optional(),
  employee_number: z.string().optional(),
  rank: z.string().optional(),
  department: z.number().optional(),
  user_role: z.string().optional(),
});

type FormData = z.infer<typeof userSchema>;

interface ModifyUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: number | null;
  onSuccess?: () => void;
}

const educationOptions = [
  { value: "HS", label: "High School" },
  { value: "VC", label: "Vocational" },
  { value: "BA", label: "Bachelor" },
  { value: "MA", label: "Master" },
  { value: "DR", label: "Doctorate" },
];

const civilStatusOptions = [
  { value: "SI", label: "Single" },
  { value: "MA", label: "Married" },
  { value: "DI", label: "Divorced" },
  { value: "WI", label: "Widowed" },
  { value: "SE", label: "Separated" },
];

const religionOptions = [
  { value: "RC", label: "Roman Catholic" },
  { value: "IS", label: "Islam" },
  { value: "EV", label: "Evangelical" },
  { value: "INC", label: "Iglesia ni Cristo" },
  { value: "AG", label: "Aglipayan" },
  { value: "JW", label: "Jehovah's Witnesses" },
  { value: "BAC", label: "Born Again Christian" },
  { value: "SDA", label: "Seventh-day Adventist" },
  { value: "UPC", label: "United Pentecostal Church" },
  { value: "BAP", label: "Baptist" },
  { value: "MET", label: "Methodist" },
  { value: "COC", label: "Church of Christ" },
];

const roleOptions = [
  { value: "HR", label: "Human Resource" },
  { value: "DH", label: "Department Head" },
  { value: "EMP", label: "Employee" },
];

export default function ModifyUserDialog({
  open,
  onOpenChange,
  userId,
  onSuccess,
}: ModifyUserDialogProps) {
  const { data: session } = useSession();
  const [user, setUser] = useState<FullUser | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isValid, isDirty },
    reset,
    watch,
    control,
  } = useForm<FormData>({
    resolver: zodResolver(userSchema),
    mode: "onChange",
  });

  const education = watch("education");

  const fetchUserDetails = useCallback(async () => {
    if (!session?.accessToken || !userId) return;
    setLoading(true);
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/${userId}/`,
        {
          headers: {
            Authorization: `Bearer ${session.accessToken}`,
          },
        },
      );
      if (res.ok) {
        const data = await res.json();
        setUser(data);
        reset({
          first_name: data.first_name || "",
          middle_name: data.middle_name || "",
          last_name: data.last_name || "",
          address: data.address || "",
          date_of_birth: data.date_of_birth || "",
          phone_number: data.phone_number || "",
          civil_status: data.civil_status || "",
          religion: data.religion || "",
          education: data.education || "",
          degrees_earned: data.degrees_earned || "",
          date_of_hiring: data.date_of_hiring || "",
          employee_number: data.employee_number || "",
          rank: data.rank || "",
          department: data.department || undefined,
          user_role: data.user_role || "",
        });
      } else {
        toast.error("Failed to fetch user details");
      }
    } catch (_error) {
      toast.error("An error occurred while fetching user details");
    } finally {
      setLoading(false);
    }
  }, [session?.accessToken, userId, reset]);

  const fetchDepartments = useCallback(async () => {
    if (!session?.accessToken) return;
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/departments/`,
        {
          headers: {
            Authorization: `Bearer ${session.accessToken}`,
          },
        },
      );
      if (res.ok) {
        const data = await res.json();
        setDepartments(data);
      }
    } catch (_error) {
      // Silently handle error
    }
  }, [session?.accessToken]);

  useEffect(() => {
    if (open && userId) {
      fetchUserDetails();
      fetchDepartments();
    }
  }, [open, userId, fetchUserDetails, fetchDepartments]);

  const onSubmit = async (data: FormData) => {
    if (!session?.accessToken || !userId) return;
    setSubmitting(true);
    try {
      const processedData = Object.fromEntries(
        Object.entries(data).map(([key, value]) => [
          key,
          (key === "date_of_birth" || key === "date_of_hiring") && value === ""
            ? null
            : value,
        ]),
      );
      const payload = {
        ...processedData,
        department: processedData.department || null,
      };
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/${userId}/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.accessToken}`,
          },
          body: JSON.stringify(payload),
        },
      );
      if (res.ok) {
        toast.success("User updated successfully");
        onSuccess?.();
        onOpenChange(false);
      } else {
        toast.error("Failed to update user");
      }
    } catch (_error) {
      toast.error("An error occurred while updating user");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Modify User</DialogTitle>
          <DialogDescription>
            Update user information. Email cannot be changed.
          </DialogDescription>
        </DialogHeader>
        {loading ? (
          <div>Loading...</div>
        ) : user ? (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="first_name" className="mb-2">
                  First Name
                </Label>
                <Input id="first_name" {...register("first_name")} />
                {errors.first_name && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.first_name.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="middle_name" className="mb-2">
                  Middle Name
                </Label>
                <Input id="middle_name" {...register("middle_name")} />
              </div>
              <div>
                <Label htmlFor="last_name" className="mb-2">
                  Last Name
                </Label>
                <Input id="last_name" {...register("last_name")} />
                {errors.last_name && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.last_name.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="email" className="mb-2">
                  Email
                </Label>
                <Input id="email" value={user.email} disabled />
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="address" className="mb-2">
                  Address
                </Label>
                <Textarea id="address" {...register("address")} />
              </div>
              <div>
                <Label htmlFor="date_of_birth" className="mb-2">
                  Date of Birth
                </Label>
                <Input
                  id="date_of_birth"
                  type="date"
                  {...register("date_of_birth")}
                />
              </div>
              <div>
                <Label htmlFor="phone_number" className="mb-2">
                  Phone Number
                </Label>
                <Input id="phone_number" {...register("phone_number")} />
              </div>
              <div>
                <Label htmlFor="civil_status" className="mb-2">
                  Civil Status
                </Label>
                <Controller
                  name="civil_status"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value || ""}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose Civil Status..." />
                      </SelectTrigger>
                      <SelectContent>
                        {civilStatusOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div>
                <Label htmlFor="religion" className="mb-2">
                  Religion
                </Label>
                <Controller
                  name="religion"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value || ""}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose Religion..." />
                      </SelectTrigger>
                      <SelectContent>
                        {religionOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div>
                <Label htmlFor="education" className="mb-2">
                  Education
                </Label>
                <Controller
                  name="education"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value || ""}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose Education..." />
                      </SelectTrigger>
                      <SelectContent>
                        {educationOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              {["VC", "BA", "MA", "DR"].includes(education || "") && (
                <div>
                  <Label htmlFor="degrees_earned" className="mb-2">
                    Degrees Earned
                  </Label>
                  <Textarea
                    id="degrees_earned"
                    {...register("degrees_earned")}
                  />
                </div>
              )}
              <div>
                <Label htmlFor="department" className="mb-2">
                  Department
                </Label>
                <Controller
                  name="department"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value?.toString() || ""}
                      onValueChange={(value) =>
                        field.onChange(value ? parseInt(value, 10) : undefined)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose Department..." />
                      </SelectTrigger>
                      <SelectContent>
                        {departments.map((dept) => (
                          <SelectItem key={dept.id} value={dept.id.toString()}>
                            {dept.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div>
                <Label htmlFor="rank" className="mb-2">
                  Rank
                </Label>
                <Input id="rank" {...register("rank")} />
              </div>
              <div>
                <Label htmlFor="user_role" className="mb-2">
                  Role
                </Label>
                <Controller
                  name="user_role"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value || ""}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose Role..." />
                      </SelectTrigger>
                      <SelectContent>
                        {roleOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div>
                <Label htmlFor="date_of_hiring" className="mb-2">
                  Date of Hiring
                </Label>
                <Input
                  id="date_of_hiring"
                  type="date"
                  {...register("date_of_hiring")}
                />
              </div>
              <div>
                <Label htmlFor="employee_number" className="mb-2">
                  Employee Number
                </Label>
                <Input id="employee_number" {...register("employee_number")} />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="submit"
                disabled={submitting || !isValid || !isDirty}
              >
                {submitting ? "Updating..." : "Update User"}
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <div>No user data available</div>
        )}
      </DialogContent>
    </Dialog>
  );
}
