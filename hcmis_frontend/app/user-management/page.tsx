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
import { useDropzone } from "react-dropzone";
import { type SubmitHandler, useForm } from "react-hook-form";
import { z } from "zod";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import Loading from "@/components/Loading";
import ModifyUserDialog from "@/components/ModifyUserDialog";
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

interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  department: { name: string | null } | null;
  user_role: string;
  is_active: boolean;
  last_login: string | null;
  employee_number: string;
}

const userSchema = z
  .object({
    first_name: z.string().min(1, "First name is required"),
    middle_name: z.string(),
    last_name: z.string().min(1, "Last name is required"),
    email: z.string().email("Invalid email format"),
    employee_id: z.string(),
    password: z.string().min(8, "Password must be at least 8 characters"),
    password_confirm: z.string().min(1, "Password confirmation is required"),
  })
  .refine((data) => data.password === data.password_confirm, {
    message: "Passwords do not match",
    path: ["password_confirm"],
  });

type FormData = z.infer<typeof userSchema>;

const columnHelper = createColumnHelper<User>();

function ActionsCell({
  user,
  setUsers,
  setSelectedUserId,
  setModifyDialogOpen,
}: {
  user: User;
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  setSelectedUserId: React.Dispatch<React.SetStateAction<number | null>>;
  setModifyDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

  const toggleStatus = async () => {
    if (!session?.accessToken) return;
    setLoading(true);
    try {
      const res = await authenticatedFetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/${user.id}/toggle_status/`,
        {
          method: "PATCH",
        },
      );
      if (res.ok) {
        toast.success(
          `User ${user.is_active ? "disabled" : "enabled"} successfully`,
        );
        setUsers((prevUsers) =>
          prevUsers.map((u) =>
            u.id === user.id ? { ...u, is_active: !u.is_active } : u,
          ),
        );
      } else {
        toast.error("Failed to update user status");
      }
    } catch (_error) {
      toast.error("An error occurred while updating user status");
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
            setSelectedUserId(user.id);
            setModifyDialogOpen(true);
          }}
        >
          Modify
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setConfirmDialogOpen(true)}
          disabled={loading}
          className="bg-orange-600 hover:bg-orange-700 text-white"
        >
          {user.is_active ? "Disable" : "Enable"}
        </Button>
      </div>
      <ConfirmDialog
        open={confirmDialogOpen}
        onOpenChange={setConfirmDialogOpen}
        title="Confirm Action"
        message={`Are you sure you want to ${user.is_active ? "disable" : "enable"} this user?`}
        onConfirm={toggleStatus}
      />
    </>
  );
}

export default function UserManagement() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [modifyDialogOpen, setModifyDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(userSchema),
    mode: "onChange",
  });

  const columns = [
    columnHelper.accessor((row) => `${row.first_name} ${row.last_name}`, {
      id: "name",
      header: "Name",
      cell: (info) => (
        <div>
          <div className="font-semibold">{info.getValue()}</div>
          <div className="text-sm text-gray-500">{info.row.original.email}</div>
        </div>
      ),
    }),
    columnHelper.accessor((row) => row.department?.name, {
      header: "Department",
      cell: (info) => info.getValue() || "N/A",
    }),
    columnHelper.accessor("user_role", {
      header: "Position",
      cell: (info) => info.getValue() || "Employee",
    }),
    columnHelper.accessor("last_login", {
      header: "Last Login",
      cell: (info) =>
        info.getValue()
          ? new Date(info.getValue() as string).toLocaleDateString()
          : "Never",
    }),
    columnHelper.accessor("is_active", {
      header: "Status",
      cell: (info) => (
        <div className="flex items-center">
          <div
            className={`w-2.5 h-2.5 rounded-full mr-2 ${info.getValue() ? "bg-green-400" : "bg-red-500"}`}
          ></div>
          {info.getValue() ? "Active" : "Inactive"}
        </div>
      ),
    }),
    columnHelper.display({
      id: "actions",
      header: "Actions",
      cell: (info) => (
        <ActionsCell
          user={info.row.original}
          setUsers={setUsers}
          setSelectedUserId={setSelectedUserId}
          setModifyDialogOpen={setModifyDialogOpen}
        />
      ),
    }),
  ];

  const fetchUsers = useCallback(async () => {
    if (!session?.accessToken) return;
    try {
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      const res = await authenticatedFetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/?${params}`,
      );
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (_error) {
      // Error handled silently
    }
  }, [search, session?.accessToken]);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  useEffect(() => {
    if (!session?.accessToken) return;
    const fetchData = async () => {
      try {
        const params = new URLSearchParams();
        if (search) params.append("search", search);
        const res = await authenticatedFetch(
          `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/?${params}`,
        );
        if (res.ok) {
          const data = await res.json();
          setUsers(data);
        }
      } catch (_error) {
        // Error handled silently
      }
    };
    fetchData();
  }, [search, session?.accessToken]);

  const onSubmit: SubmitHandler<FormData> = async (data) => {
    if (!session?.accessToken) return;
    setSubmitting(true);
    try {
      const { password_confirm: _, ...payload } = data;
      const res = await authenticatedFetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        },
      );
      if (res.ok) {
        toast.success("User added successfully");
        setAddDialogOpen(false);
        reset();
        fetchUsers();
      } else {
        toast.error("Failed to add user");
      }
    } catch (_error) {
      toast.error("An error occurred while adding user");
    } finally {
      setSubmitting(false);
    }
  };

  const handleImport = async () => {
    if (!session?.accessToken || !importFile) return;
    const formData = new FormData();
    formData.append("user_list", importFile);
    try {
      const res = await authenticatedFetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/users/bulk_import/`,
        {
          method: "POST",
          body: formData,
        },
      );
      if (res.ok) {
        toast.success("Users imported successfully");
        setImportDialogOpen(false);
        setImportFile(null);
        fetchUsers();
      } else {
        toast.error("Failed to import users");
      }
    } catch (_error) {
      toast.error("An error occurred while importing users");
    }
  };

  const {
    getRootProps,
    getInputProps,
    isDragActive: _isDragActive,
  } = useDropzone({
    onDrop: (acceptedFiles) => setImportFile(acceptedFiles[0]),
    accept: {
      "application/vnd.ms-excel": [".xls"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
        ".xlsx",
      ],
    },
  });

  const table = useReactTable({
    data: users,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  if (status === "loading") return <Loading />;

  return (
    <div className="flex flex-col items-center px-4 2xl:px-0 pt-6 xl:gap-4 dark:bg-gray-900 relative">
      <ModifyUserDialog
        open={modifyDialogOpen}
        onOpenChange={setModifyDialogOpen}
        userId={selectedUserId}
        onSuccess={fetchUsers}
      />
      <div className="w-full px-2 lg:px-10">
        <h1 className="text-xl font-semibold text-gray-900 sm:text-2xl dark:text-white py-3 mt-10">
          User Management
        </h1>
        <div className="flex flex-col gap-6 p-4 mb-4 bg-white border border-gray-200 rounded-lg shadow-sm 2xl:col-span-2 dark:border-gray-700 sm:p-6 dark:bg-gray-800">
          <div className="sm:flex">
            <div className="items-center hidden mb-3 sm:flex sm:divide-x sm:divide-gray-100 sm:mb-0 dark:divide-gray-700">
              <form className="lg:pr-3">
                <div className="relative mt-1 lg:w-64 xl:w-96">
                  <Input
                    id="users_search"
                    type="text"
                    name="users_search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="bg-gray-50 border border-gray-300 text-gray-900 sm:text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-primary-500 dark:focus:border-primary-500"
                    placeholder="Search for users"
                  />
                </div>
              </form>
            </div>
            <div className="flex grow-1 items-center justify-end space-x-2 sm:space-x-3">
              <Dialog
                open={addDialogOpen}
                onOpenChange={(open) => {
                  setAddDialogOpen(open);
                  if (!open) reset();
                }}
              >
                <DialogTrigger asChild>
                  <Button className="inline-flex items-center justify-center w-1/2 px-3 py-2 text-sm font-medium text-center text-white rounded-lg bg-gray-800 hover:bg-gray-900 focus:ring-4 focus:ring-primary-300 sm:w-auto dark:bg-gray-700 dark:hover:bg-gray-800 dark:focus:ring-primary-800">
                    <svg
                      className="w-5 h-5 mr-2 -ml-1"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-label="Add user"
                    >
                      <title>Add user</title>
                      <path
                        fillRule="evenodd"
                        d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Add user
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Add new user</DialogTitle>
                    <DialogDescription>
                      Enter user details to add a new user.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmit(onSubmit)}>
                    <div className="grid grid-cols-1 gap-4 space-y-0 mb-3">
                      <div className="col-span-1">
                        <Label className="mb-2" htmlFor="first-name">
                          First Name
                        </Label>
                        <Input
                          id="first-name"
                          {...register("first_name")}
                          placeholder="Enter your first name"
                          required
                        />
                        {errors.first_name && (
                          <p className="text-red-500 text-sm mt-1">
                            {errors.first_name.message as string}
                          </p>
                        )}
                      </div>
                      <div className="col-span-1">
                        <Label className="mb-2" htmlFor="middle-name">
                          Middle Name
                        </Label>
                        <Input
                          id="middle-name"
                          {...register("middle_name")}
                          placeholder="Enter your middle name (optional)"
                        />
                        {errors.middle_name && (
                          <p className="text-red-500 text-sm mt-1">
                            {errors.middle_name.message as string}
                          </p>
                        )}
                      </div>
                      <div className="col-span-1">
                        <Label className="mb-2" htmlFor="last-name">
                          Last Name
                        </Label>
                        <Input
                          id="last-name"
                          {...register("last_name")}
                          placeholder="Enter your last name"
                          required
                        />
                        {errors.last_name && (
                          <p className="text-red-500 text-sm mt-1">
                            {errors.last_name.message as string}
                          </p>
                        )}
                      </div>
                      <div className="col-span-1">
                        <Label className="mb-2" htmlFor="email">
                          Email
                        </Label>
                        <Input
                          id="email"
                          type="email"
                          {...register("email")}
                          placeholder="Enter your email"
                          required
                        />
                        {errors.email && (
                          <p className="text-red-500 text-sm mt-1">
                            {errors.email.message as string}
                          </p>
                        )}
                      </div>
                      <div className="col-span-1">
                        <Label className="mb-2" htmlFor="employee_id">
                          Employee ID
                        </Label>
                        <Input
                          id="employee_id"
                          {...register("employee_id")}
                          placeholder="Enter your employee ID (optional)"
                        />
                        {errors.employee_id && (
                          <p className="text-red-500 text-sm mt-1">
                            {errors.employee_id.message as string}
                          </p>
                        )}
                      </div>
                      <div className="col-span-1">
                        <Label className="mb-2" htmlFor="password">
                          Password
                        </Label>
                        <Input
                          id="password"
                          type="password"
                          {...register("password")}
                          placeholder="Enter password"
                          required
                        />
                        {errors.password && (
                          <p className="text-red-500 text-sm mt-1">
                            {errors.password.message as string}
                          </p>
                        )}
                      </div>
                      <div className="col-span-1">
                        <Label className="mb-2" htmlFor="password-confirm">
                          Confirm Password
                        </Label>
                        <Input
                          id="password-confirm"
                          type="password"
                          {...register("password_confirm")}
                          placeholder="Confirm password"
                          required
                        />
                        {errors.password_confirm && (
                          <p className="text-red-500 text-sm mt-1">
                            {errors.password_confirm.message as string}
                          </p>
                        )}
                      </div>
                    </div>
                    <DialogFooter className="sm:justify-center">
                      <Button type="submit" disabled={!isValid || submitting}>
                        Add user
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
              <Dialog
                open={importDialogOpen}
                onOpenChange={setImportDialogOpen}
              >
                <DialogTrigger asChild>
                  <Button
                    variant="secondary"
                    className="inline-flex items-center justify-center w-1/2 px-3 py-2 text-sm font-medium text-center text-gray-900 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 focus:ring-4 focus:ring-primary-300 sm:w-auto dark:bg-gray-800 dark:text-gray-400 dark:border-gray-600 dark:hover:text-white dark:hover:bg-gray-700 dark:focus:ring-gray-700"
                  >
                    <svg
                      className="w-5 h-5 mr-2 -ml-1"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-label="Import users"
                    >
                      <title>Import users</title>
                      <path
                        fillRule="evenodd"
                        d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7.414A2 2 0 0015.414 6L12 2.586A2 2 0 0010.586 2H6zm5 6a1 1 0 10-2 0v3.586l-1.293-1.293a1 1 0 10-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 11.586V8z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Import
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Import Users</DialogTitle>
                    <DialogDescription>
                      Upload an Excel file to import users.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid grid-cols-6">
                    <div className="col-span-1">
                      <Label className="mb-2" htmlFor="user_list">
                        Excel File
                      </Label>
                      <div {...getRootProps()} className="flex items-center">
                        <input {...getInputProps()} />
                        <div className="block w-full text-sm text-gray-900 border border-gray-300 rounded-lg cursor-pointer bg-gray-50 dark:text-gray-400 focus:outline-none dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400">
                          {importFile
                            ? importFile.name
                            : "Click to upload or drag and drop"}
                        </div>
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button onClick={handleImport} disabled={!importFile}>
                      Import Users
                    </Button>
                  </DialogFooter>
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
                Showing {users.length} results
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
