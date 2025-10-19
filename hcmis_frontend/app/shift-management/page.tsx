"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { type SubmitHandler, useForm } from "react-hook-form";
import { z } from "zod";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import Loading from "@/components/shared/Loading";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authenticatedFetch } from "@/lib/api";
import { toast } from "@/lib/toast";
import type { Shift } from "@/lib/types";

const shiftSchema = z.object({
  description: z.string().min(1, "Description is required"),
  start_time: z.string().min(1, "Start time is required"),
  end_time: z.string().min(1, "End time is required"),
  multi_day: z.boolean().default(false),
  departments: z.array(z.number()).default([]),
});

type FormData = z.infer<typeof shiftSchema>;

const columnHelper = createColumnHelper<Shift>();

function ActionsCell({
  shift,
  setShifts,
  setSelectedShift,
  setModifyDialogOpen,
}: {
  shift: Shift;
  setShifts: React.Dispatch<React.SetStateAction<Shift[]>>;
  setSelectedShift: React.Dispatch<React.SetStateAction<Shift | null>>;
  setModifyDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const deleteShift = async () => {
    if (!session?.accessToken) return;
    setLoading(true);
    try {
      const res = await authenticatedFetch(`/api/shifts/${shift.id}/`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Shift deleted successfully");
        setShifts((prev) => prev.filter((s) => s.id !== shift.id));
      } else {
        toast.error("Failed to delete shift");
      }
    } catch (_error) {
      toast.error("An error occurred while deleting shift");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex space-x-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setSelectedShift(shift);
            setModifyDialogOpen(true);
          }}
        >
          Modify
        </Button>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => setDeleteConfirmOpen(true)}
          disabled={loading}
        >
          Delete
        </Button>
      </div>
      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Confirm Delete"
        message={`Are you sure you want to delete the shift "${shift.description}"? This action cannot be undone.`}
        onConfirm={deleteShift}
      />
    </>
  );
}

export default function ShiftManagement() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [search, setSearch] = useState("");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [modifyDialogOpen, setModifyDialogOpen] = useState(false);
  const [selectedShift, setSelectedShift] = useState<Shift | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    reset,
    setValue,
  } = useForm<FormData>({
    resolver: zodResolver(shiftSchema),
    mode: "onChange",
  });

  const columns = [
    columnHelper.accessor("description", {
      header: "Description",
      cell: (info) => info.getValue(),
    }),
    columnHelper.accessor("start_time", {
      header: "Start Time",
      cell: (info) => info.getValue(),
    }),
    columnHelper.accessor("end_time", {
      header: "End Time",
      cell: (info) => info.getValue(),
    }),
    columnHelper.accessor("multi_day", {
      header: "Multi Day",
      cell: (info) => (info.getValue() ? "Yes" : "No"),
    }),
    columnHelper.accessor("created", {
      header: "Created",
      cell: (info) => new Date(info.getValue()).toLocaleDateString(),
    }),
    columnHelper.display({
      id: "actions",
      header: "Actions",
      cell: (info) => (
        <ActionsCell
          shift={info.row.original}
          setShifts={setShifts}
          setSelectedShift={setSelectedShift}
          setModifyDialogOpen={setModifyDialogOpen}
        />
      ),
    }),
  ];

  const fetchShifts = useCallback(async () => {
    if (!session?.accessToken) return;
    try {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      const res = await authenticatedFetch(`/api/shifts/?${params}`);
      if (res.ok) {
        const data = await res.json();
        setShifts(data);
      }
    } catch (_error) {
      // Error handled silently
    }
  }, [search, session]);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  useEffect(() => {
    fetchShifts();
  }, [fetchShifts]);

  useEffect(() => {
    if (selectedShift) {
      setValue("description", selectedShift.description);
      setValue("start_time", selectedShift.start_time);
      setValue("end_time", selectedShift.end_time);
      setValue("multi_day", selectedShift.multi_day);
      setValue(
        "departments",
        selectedShift.departments.map((d) => d.id),
      );
    }
  }, [selectedShift, setValue]);

  const onSubmit: SubmitHandler<FormData> = async (data) => {
    if (!session?.accessToken) return;
    setSubmitting(true);
    try {
      const method = selectedShift ? "PUT" : "POST";
      const url = selectedShift
        ? `/api/shifts/${selectedShift.id}/`
        : `/api/shifts/`;
      const res = await authenticatedFetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        toast.success(
          `Shift ${selectedShift ? "updated" : "added"} successfully`,
        );
        setAddDialogOpen(false);
        setModifyDialogOpen(false);
        setSelectedShift(null);
        reset();
        fetchShifts();
      } else {
        toast.error(`Failed to ${selectedShift ? "update" : "add"} shift`);
      }
    } catch (_error) {
      toast.error(
        `An error occurred while ${selectedShift ? "updating" : "adding"} shift`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const table = useReactTable({
    data: shifts,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  if (status === "loading") return <Loading />;

  return (
    <div className="flex flex-col items-center px-4 2xl:px-0 pt-6 xl:gap-4 dark:bg-gray-900 relative">
      <div className="w-full px-2 lg:px-10">
        <h1 className="text-xl font-semibold text-gray-900 sm:text-2xl dark:text-white py-3 mt-10">
          Shift Management
        </h1>
        <div className="flex flex-col gap-6 p-4 mb-4 bg-white border border-gray-200 rounded-lg shadow-sm 2xl:col-span-2 dark:border-gray-700 sm:p-6 dark:bg-gray-800">
          <div className="sm:flex">
            <div className="items-center hidden mb-3 sm:flex sm:divide-x sm:divide-gray-100 sm:mb-0 dark:divide-gray-700">
              <form className="lg:pr-3">
                <div className="relative mt-1 lg:w-64 xl:w-96">
                  <Input
                    id="shifts_search"
                    type="text"
                    name="shifts_search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-primary-500 dark:focus:border-primary-500"
                    placeholder="Search for shifts"
                  />
                </div>
              </form>
            </div>
            <div className="flex grow-1 items-center justify-end space-x-2 sm:space-x-3">
              <Dialog
                open={addDialogOpen}
                onOpenChange={(open) => {
                  setAddDialogOpen(open);
                  if (!open) {
                    setSelectedShift(null);
                    reset();
                  }
                }}
              >
                <DialogTrigger asChild>
                  <Button className="inline-flex items-center justify-center w-1/2 px-3 py-2 text-sm font-medium text-center text-white rounded-lg bg-gray-800 hover:bg-gray-900 focus:ring-4 focus:ring-primary-300 sm:w-auto dark:bg-gray-700 dark:hover:bg-gray-800 dark:focus:ring-primary-800">
                    <svg
                      className="w-5 h-5 mr-2 -ml-1"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-label="Add shift"
                    >
                      <title>Add shift</title>
                      <path
                        fillRule="evenodd"
                        d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Add shift
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Add new shift</DialogTitle>
                    <DialogDescription>
                      Enter shift details to add a new shift.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmit(onSubmit)}>
                    <div className="grid grid-cols-1 gap-4 space-y-0 mb-3">
                      <div className="col-span-1">
                        <Label className="mb-2" htmlFor="description">
                          Description
                        </Label>
                        <Input
                          id="description"
                          {...register("description")}
                          placeholder="Enter shift description"
                          required
                        />
                        {errors.description && (
                          <p className="text-red-500 text-sm mt-1">
                            {errors.description.message as string}
                          </p>
                        )}
                      </div>
                      <div className="col-span-1">
                        <Label className="mb-2" htmlFor="start_time">
                          Start Time
                        </Label>
                        <Input
                          id="start_time"
                          type="time"
                          {...register("start_time")}
                          required
                        />
                        {errors.start_time && (
                          <p className="text-red-500 text-sm mt-1">
                            {errors.start_time.message as string}
                          </p>
                        )}
                      </div>
                      <div className="col-span-1">
                        <Label className="mb-2" htmlFor="end_time">
                          End Time
                        </Label>
                        <Input
                          id="end_time"
                          type="time"
                          {...register("end_time")}
                          required
                        />
                        {errors.end_time && (
                          <p className="text-red-500 text-sm mt-1">
                            {errors.end_time.message as string}
                          </p>
                        )}
                      </div>
                    </div>
                    <DialogFooter className="sm:justify-center">
                      <Button type="submit" disabled={!isValid || submitting}>
                        Add shift
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </div>
          <div className="overflow-x-auto overflow-y-auto h-[38rem]">
            <div className="inline-block min-w-full align-middle">
              <div className="overflow-hidden shadow">
                <table className="min-w-full divide-y divide-gray-200 table-fixed dark:divide-gray-600">
                  <thead className="bg-gray-100 dark:bg-gray-700">
                    {table.getHeaderGroups().map((headerGroup) => (
                      <tr key={headerGroup.id}>
                        {headerGroup.headers.map((header) => (
                          <th
                            key={header.id}
                            className="p-4 text-xs font-medium text-left text-gray-500 uppercase dark:text-gray-400"
                          >
                            {header.isPlaceholder
                              ? null
                              : flexRender(
                                  header.column.columnDef.header,
                                  header.getContext(),
                                )}
                          </th>
                        ))}
                      </tr>
                    ))}
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                    {table.getRowModel().rows.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-gray-100 dark:hover:bg-gray-700"
                      >
                        {row.getVisibleCells().map((cell) => (
                          <td key={cell.id} className="p-4 whitespace-nowrap">
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext(),
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div className="sticky bottom-0 right-0 items-center w-full p-4 bg-white border-t border-gray-200 sm:flex sm:justify-between dark:bg-gray-800 dark:border-gray-700">
            <div className="flex items-center mb-4 sm:mb-0">
              <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                Showing {shifts.length} results
              </span>
            </div>
          </div>
        </div>
      </div>
      <Dialog
        open={modifyDialogOpen}
        onOpenChange={(open) => {
          setModifyDialogOpen(open);
          if (!open) {
            setSelectedShift(null);
            reset();
          }
        }}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Modify shift</DialogTitle>
            <DialogDescription>Update shift details.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="grid grid-cols-1 gap-4 space-y-0 mb-3">
              <div className="col-span-1">
                <Label className="mb-2" htmlFor="modify-description">
                  Description
                </Label>
                <Input
                  id="modify-description"
                  {...register("description")}
                  placeholder="Enter shift description"
                  required
                />
                {errors.description && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.description.message as string}
                  </p>
                )}
              </div>
              <div className="col-span-1">
                <Label className="mb-2" htmlFor="modify-start_time">
                  Start Time
                </Label>
                <Input
                  id="modify-start_time"
                  type="time"
                  {...register("start_time")}
                  required
                />
                {errors.start_time && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.start_time.message as string}
                  </p>
                )}
              </div>
              <div className="col-span-1">
                <Label className="mb-2" htmlFor="modify-end_time">
                  End Time
                </Label>
                <Input
                  id="modify-end_time"
                  type="time"
                  {...register("end_time")}
                  required
                />
                {errors.end_time && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.end_time.message as string}
                  </p>
                )}
              </div>
            </div>
            <DialogFooter className="sm:justify-center">
              <Button type="submit" disabled={!isValid || submitting}>
                Update shift
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
