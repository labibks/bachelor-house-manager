
import { useEffect, useState } from "react";

const RegistrationRequests = () => {
  const [requests, setRequests] = useState([]);
  const [memberTypes, setMemberTypes] = useState({});
  const [loading, setLoading] = useState(true);
  const [approvingId, setApprovingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getToken = () =>
    localStorage.getItem("token") ||
    sessionStorage.getItem("token");

  // Load Pending Requests
  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        "https://bachelor-house-manager.onrender.com/api/admin/registration-requests",
        {
          headers: {
            Authorization: `Bearer ${getToken()}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load requests");
      }

      const requestList =
        data.requests ||
        data.registrations ||
        [];

      setRequests(requestList);

      const initialTypes = {};

      requestList.forEach((request) => {
        initialTypes[request._id] = "Resident";
      });

      setMemberTypes(initialTypes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  // Approve Registration
  const handleApprove = async (id) => {
    try {
      setApprovingId(id);
      setError("");
      setSuccess("");

      const response = await fetch(
        `https://bachelor-house-manager.onrender.com/api/admin/registration-requests/${id}/approve`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify({
            memberType: memberTypes[id],
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Approval failed");
      }

      setSuccess(
        `${data.member?.name || "Member"} approved successfully!`
      );

      await fetchRequests();
    } catch (err) {
      setError(err.message);
    } finally {
      setApprovingId(null);
    }
  };

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
            Member Management
          </p>

          <h1 className="mt-2 text-2xl font-bold text-slate-800 sm:text-3xl">
            Registration Requests
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Review and approve new member registration requests.
          </p>
        </div>

        <button
          onClick={fetchRequests}
          disabled={loading}
          className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Loading..." : "↻ Refresh"}
        </button>
      </div>

      {/* Summary */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-medium text-slate-500">
          Pending Applications
        </p>

        <h2 className="mt-2 text-3xl font-bold text-slate-800">
          {requests.length}
        </h2>
      </div>

      {/* Success Message */}
      {success && (
        <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700">
          {success}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Requests */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="font-bold text-slate-800">
            New Applications
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Select a membership type before approving.
          </p>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-500">
            Loading registration requests...
          </div>
        ) : requests.length === 0 ? (
          <div className="p-12 text-center">
            <div className="text-4xl">📭</div>

            <h3 className="mt-4 font-semibold text-slate-700">
              No Pending Requests
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              New registration applications will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4">Applicant</th>
                  <th className="px-6 py-4">Phone</th>
                  <th className="px-6 py-4">Member Type</th>
                  <th className="px-6 py-4">Monthly Bill</th>
                  <th className="px-6 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {requests.map((request) => {
                  const selectedType =
                    memberTypes[request._id] || "Resident";

                  const monthlyBill =
                    selectedType === "Resident" ? 2180 : 1711;

                  return (
                    <tr key={request._id}>
                      <td className="px-6 py-5">
                        <p className="font-semibold text-slate-800">
                          {request.name}
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                          {request.email}
                        </p>
                      </td>

                      <td className="px-6 py-5 text-sm text-slate-600">
                        {request.phone || "Not provided"}
                      </td>

                      <td className="px-6 py-5">
                        <select
                          value={selectedType}
                          onChange={(e) =>
                            setMemberTypes((previous) => ({
                              ...previous,
                              [request._id]: e.target.value,
                            }))
                          }
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                        >
                          <option value="Resident">
                            Resident
                          </option>

                          <option value="Outside Member">
                            Outside Member
                          </option>
                        </select>
                      </td>

                      <td className="px-6 py-5 font-semibold text-slate-700">
                        ৳{monthlyBill.toLocaleString("en-BD")}
                      </td>

                      <td className="px-6 py-5">
                        <button
                          onClick={() =>
                            handleApprove(request._id)
                          }
                          disabled={approvingId !== null}
                          className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {approvingId === request._id
                            ? "Approving..."
                            : "Approve"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default RegistrationRequests;
