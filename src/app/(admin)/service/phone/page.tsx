"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/app/lib/api";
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
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Phone, RefreshCw, Trash2 } from "lucide-react";
import { authStorage } from "@/app/lib/auth";

type PhoneEntry = {
  _id: string;
  phone: string;
  status: "Har Ringt" | "Ska ringa upp" | "Ingen status";
  service: string;
  createdAt: string;
};

const STATUS_OPTIONS = [
  { value: "Ingen status", label: "Ingen status", color: "bg-gray-500" },
  { value: "Ska ringa upp", label: "Ska ringa upp", color: "bg-yellow-500" },
  { value: "Har Ringt", label: "Har Ringt", color: "bg-green-500" },
];

const SERVICE_OPTIONS = [
  { value: "all", label: "Alla tjänster" },
  { value: "Flyttstädning", label: "Flyttstädning" },
  { value: "Flytthjälp", label: "Flytthjälp" },
  { value: "Byggstädning", label: "Byggstädning" },
];

const PhoneTjänstPage = () => {
  const [phones, setPhones] = useState<PhoneEntry[]>([]);
  const [filteredPhones, setVisadePhones] = useState<PhoneEntry[]>([]);
  const [isLaddar, setIsLaddar] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetConfirm = () => {
    if (confirmTimer.current) clearTimeout(confirmTimer.current);
    confirmTimer.current = null;
    setConfirmDeleteId(null);
  };

  useEffect(() => () => {
    if (confirmTimer.current) clearTimeout(confirmTimer.current);
  }, []);
  const [serviceFilter, setTjänstFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Get token from localStorage

  const fetchPhones = async () => {
    setIsLaddar(true);
    setError(null);
    const token = authStorage.getToken();

    if (!token) {
      setError("No authentication token found. Please login.");
      setIsLaddar(false);
      return;
    }

    try {
      const response = await api.getPhone(token);

      if (!response.ok) {
        throw new Error("Failed to fetch phone numbers");
      }

      const data = await response.json();
      setPhones(data.data || data || []);
    } catch (err: any) {
      setError(err.message || "Failed to load phone numbers");
    } finally {
      setIsLaddar(false);
    }
  };

  const updateStatus = async (
    id: string,
    newStatus: "Har Ringt" | "Ska ringa upp" | "Ingen status"
  ) => {
    const token = authStorage.getToken();
    if (!token) {
      setError("No authentication token found. Please login.");
      return;
    }

    setUpdatingId(id);
    setError(null);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/phone/${id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to update status");
      }

      // Update local state
      setPhones((prev) =>
        prev.map((phone) =>
          phone._id === id ? { ...phone, status: newStatus } : phone
        )
      );
    } catch (err: any) {
      setError(err.message || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteClick = (id: string) => {
    if (confirmDeleteId !== id) {
      // Första klicket: visa "Bekräfta?" och återställ efter 4 sekunder
      // eller direkt om ett annat nummer klickas.
      if (confirmTimer.current) clearTimeout(confirmTimer.current);
      setConfirmDeleteId(id);
      confirmTimer.current = setTimeout(() => setConfirmDeleteId(null), 4000);
      return;
    }
    resetConfirm();
    void deletePhone(id);
  };

  const deletePhone = async (id: string) => {
    const token = authStorage.getToken();
    if (!token) {
      setError("No authentication token found. Please login.");
      return;
    }

    setDeletingId(id);
    setError(null);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/phone/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Kunde inte ta bort telefonnumret.");
      }

      // Remove from local state
      setPhones((prev) => prev.filter((phone) => phone._id !== id));
    } catch (err: any) {
      setError(err.message || "Kunde inte ta bort telefonnumret.");
    } finally {
      setDeletingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusOption = STATUS_OPTIONS.find((opt) => opt.value === status);
    const tone =
      status === "Har Ringt"
        ? "status-pill--confirmed"
        : status === "Ska ringa upp"
        ? "status-pill--pending"
        : "status-pill--neutral";
    return <span className={`status-pill ${tone}`}>{statusOption?.label || status}</span>;
  };

  const formatDatum = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("sv-SE", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  // Filter phones based on service and status
  useEffect(() => {
    let filtered = [...phones];

    if (serviceFilter !== "all") {
      filtered = filtered.filter((phone) => phone.service === serviceFilter);
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((phone) => phone.status === statusFilter);
    }

    setVisadePhones(filtered);
  }, [phones, serviceFilter, statusFilter]);

  useEffect(() => {
    fetchPhones();
  }, []);

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Phone className="w-8 h-8 text-primary" />
          <h1 className="text-3xl font-bold">Telefonnummer</h1>
        </div>
        <Button
          onClick={fetchPhones}
          disabled={isLaddar}
          variant="outline"
          size="sm"
        >
          {isLaddar ? (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          ) : (
            <RefreshCw className="w-4 h-4 mr-2" />
          )}
          Uppdatera
        </Button>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Filters */}
      <div className="flex gap-4 mb-6 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">Tjänst:</label>
          <Select value={serviceFilter} onValueChange={setTjänstFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SERVICE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">Status:</label>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Alla statusar</SelectItem>
              {STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-card border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Totalt antal</p>
          <p className="text-2xl font-bold">{phones.length}</p>
        </div>
        <div className="bg-card border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Visade</p>
          <p className="text-2xl font-bold">{filteredPhones.length}</p>
        </div>
        <div className="bg-card border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Ingen status</p>
          <p className="text-2xl font-bold">
            {phones.filter((p) => p.status === "Ingen status").length}
          </p>
        </div>
        <div className="bg-card border rounded-lg p-4">
          <p className="text-sm text-muted-foreground">Har Ringt</p>
          <p className="text-2xl font-bold text-green-600">
            {phones.filter((p) => p.status === "Har Ringt").length}
          </p>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#d9e6e5] bg-white">
        {isLaddar ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : filteredPhones.length === 0 ? (
          <div className="empty-state m-4">
            <p className="font-medium text-[#0b2239]">Inga telefonnummer hittades</p>
            <p className="text-sm">Nya uppringningsförfrågningar visas här.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Telefonnummer</TableHead>
                <TableHead>Tjänst</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Skapad</TableHead>
                <TableHead>Åtgärder</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPhones.map((phone) => (
                <TableRow key={phone._id}>
                  <TableCell className="font-medium">{phone.phone}</TableCell>
                  <TableCell>
                    <span className="status-pill status-pill--neutral capitalize">{phone.service}</span>
                  </TableCell>
                  <TableCell>{getStatusBadge(phone.status)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDatum(phone.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Select
                        value={phone.status}
                        onValueChange={(value) =>
                          updateStatus(
                            phone._id,
                            value as
                              | "Har Ringt"
                              | "Ska ringa upp"
                              | "Ingen status"
                          )
                        }
                        disabled={
                          updatingId === phone._id || deletingId === phone._id
                        }
                      >
                        <SelectTrigger className="w-[140px]">
                          {updatingId === phone._id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <SelectValue />
                          )}
                        </SelectTrigger>
                        <SelectContent>
                          {STATUS_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        variant="destructive"
                        size={confirmDeleteId === phone._id ? "sm" : "icon"}
                        onClick={() => handleDeleteClick(phone._id)}
                        onBlur={() => {
                          if (confirmDeleteId === phone._id) resetConfirm();
                        }}
                        disabled={
                          deletingId === phone._id || updatingId === phone._id
                        }
                        aria-label={
                          confirmDeleteId === phone._id
                            ? "Bekräfta borttagning"
                            : "Ta bort telefonnummer"
                        }
                        title={
                          confirmDeleteId === phone._id
                            ? "Klicka igen för att ta bort"
                            : "Ta bort"
                        }
                        className={
                          confirmDeleteId === phone._id
                            ? "bg-red-600 hover:bg-red-700 text-white whitespace-nowrap"
                            : undefined
                        }
                      >
                        {deletingId === phone._id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : confirmDeleteId === phone._id ? (
                          "Bekräfta?"
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
};

export default PhoneTjänstPage;
